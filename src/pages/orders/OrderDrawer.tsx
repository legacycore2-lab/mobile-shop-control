// src/pages/orders/OrderDrawer.tsx
import { useState } from 'react'
import { X, Phone, MessageCircle } from 'lucide-react'
import { DeliveryForm } from './DeliveryForm'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { fmt } from '@/lib/fmt'
import { whatsappUrl } from '@/lib/whatsapp'
import { buildOrderMessage } from '@/services/catalogOrders.service'
import { ORDER_STATUS_MAP, fmtOrderDate } from './constants'
import type { CatalogOrderWithItems, DeliveryInput } from '@/services/catalogOrders.service'
import type { CatalogOrderStatus } from '@/types/database'

interface Props {
  order:        CatalogOrderWithItems
  canEdit:      boolean
  saving:       boolean
  onChangeStatus: (status: CatalogOrderStatus) => void
  onDeliver:    (input: Omit<DeliveryInput, 'userId'>) => Promise<void>
  delivering:   boolean
  onClose:      () => void
}

const NEXT_ACTIONS: Record<CatalogOrderStatus, { status: CatalogOrderStatus; label: string; variant: 'primary' | 'danger' | 'secondary' }[]> = {
  new:       [
    { status: 'confirmed', label: 'تأكيد الطلب', variant: 'primary' },
    { status: 'cancelled', label: 'إلغاء',       variant: 'danger'  },
  ],
  confirmed: [
    { status: 'completed', label: 'تم التسليم', variant: 'primary' },
    { status: 'cancelled', label: 'إلغاء',      variant: 'danger'  },
  ],
  completed: [],
  cancelled: [
    { status: 'new', label: 'إعادة فتح', variant: 'secondary' },
  ],
}

export function OrderDrawer({ order, canEdit, saving, onChangeStatus, onDeliver, delivering, onClose }: Props) {
  const st = ORDER_STATUS_MAP[order.status]
  const [showDelivery,   setShowDelivery]   = useState(false)
  const [deliveryError,  setDeliveryError]  = useState('')

  async function handleDeliver(input: Omit<DeliveryInput, 'userId'>) {
    setDeliveryError('')
    try {
      await onDeliver(input)
      setShowDelivery(false)
    } catch (e) {
      setDeliveryError((e as { message?: string }).message ?? 'تعذّر التسليم')
    }
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-end"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md h-full bg-surface shadow-2xl flex flex-col overflow-hidden" dir="rtl">

        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <p className="font-bold text-fg text-sm" dir="ltr">{order.order_number}</p>
            <p className="text-xs text-muted">{fmtOrderDate(order.created_at)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={st.variant}>{st.label}</Badge>
            <button onClick={onClose}
              className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:bg-surface-2">
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">

          <div className="bg-surface-2 rounded-xl border border-line p-4 space-y-3">
            <div>
              <p className="text-xs text-muted">العميل</p>
              <p className="text-sm font-bold text-fg">{order.customer_name}</p>
            </div>
            <p className="text-sm text-fg" dir="ltr" style={{ textAlign: 'right' }}>{order.customer_phone}</p>
            <div className="flex gap-2">
              <a href={`tel:${order.customer_phone}`}
                className="flex-1 h-9 rounded-lg border border-line text-sm font-medium text-fg flex items-center justify-center gap-2 hover:bg-surface-2">
                <Phone size={14} /> اتصال
              </a>
              <a href={whatsappUrl(order.customer_phone, buildOrderMessage(order))} target="_blank" rel="noreferrer"
                className="flex-1 h-9 rounded-lg bg-accent hover:bg-accent/90 text-on-accent text-sm font-medium flex items-center justify-center gap-2">
                <MessageCircle size={14} /> رسالة واتساب للعميل
              </a>
            </div>
          </div>

          <div className="bg-surface-2 rounded-xl border border-line overflow-hidden">
            {order.items.map((it, i) => (
              <div key={it.id} className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${i > 0 ? 'border-t border-line' : ''}`}>
                <div className="min-w-0">
                  <p className="font-semibold text-fg truncate">{it.name}</p>
                  <p className="text-xs text-muted">{it.quantity} × {fmt(it.unit_price)} ج</p>
                </div>
                <span className="font-bold text-fg flex-shrink-0">{fmt(it.quantity * it.unit_price)} ج</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3 border-t border-line bg-surface-2/60">
              <span className="text-sm font-semibold text-fg">الإجمالي</span>
              <span className="text-base font-bold text-fg">{fmt(order.total)} ج</span>
            </div>
          </div>

          {order.status === 'completed' && order.sale_invoice_id && (
            <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm space-y-1">
              <p className="font-semibold text-success">اتسلّم وتم إنشاء فاتورة بيع</p>
              <p className="text-fg">المبلغ المستلم: <span className="font-bold">{fmt(order.paid_amount)} ج</span></p>
              {order.paid_amount < order.total && (
                <p className="text-fg">المتبقي على العميل: <span className="font-bold text-danger">{fmt(order.total - order.paid_amount)} ج</span></p>
              )}
            </div>
          )}

          {canEdit && order.status === 'completed' && !order.sale_invoice_id && !showDelivery && (
            <div className="rounded-xl border border-accent-2/30 bg-accent-2/10 p-4 space-y-3">
              <p className="text-sm text-accent-2-ink">الطلب ده اتسلّم من غير فاتورة بيع.</p>
              <Button className="w-full" variant="primary" onClick={() => setShowDelivery(true)}>إنشاء فاتورة بيع</Button>
            </div>
          )}

          {showDelivery && (
            <DeliveryForm
              total={order.total}
              loading={delivering}
              error={deliveryError}
              onSubmit={input => void handleDeliver(input)}
              onCancel={() => setShowDelivery(false)}
            />
          )}

          {order.notes && (
            <div className="bg-surface-2 rounded-xl border border-line p-4">
              <p className="text-xs font-semibold text-muted mb-2">ملاحظات العميل</p>
              <p className="text-sm text-fg leading-relaxed">{order.notes}</p>
            </div>
          )}
        </div>

        {canEdit && !showDelivery && NEXT_ACTIONS[order.status].length > 0 && (
          <div className="px-5 py-4 border-t border-line flex gap-2">
            {NEXT_ACTIONS[order.status].map(a => (
              <Button key={a.status} variant={a.variant} className="flex-1" loading={saving}
                onClick={() => a.status === 'completed' ? setShowDelivery(true) : onChangeStatus(a.status)}>
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
