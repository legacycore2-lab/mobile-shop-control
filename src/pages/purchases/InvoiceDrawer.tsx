// src/pages/purchases/InvoiceDrawer.tsx
import { formatDate } from '@/lib/dateKey'
import { useState } from 'react'
import { Smartphone, Tag, AlertCircle, CheckCircle, CreditCard, X, Printer, XCircle } from 'lucide-react'
import { usePurchase, useConfirmPurchase, useCancelPurchase } from '@/hooks/usePurchases'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { STATUS_MAP } from './constants'
import { fmt } from '@/lib/fmt'
import { SimplePayModal } from '@/pages/payments/SimplePayModal'
import { BulkLabelPrintModal } from './LabelPrintModal'
import { CancelReasonModal } from './CancelReasonModal'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'

export function PurchaseInvoiceDrawer({ invoiceId, onClose }: { invoiceId: string; onClose: () => void }) {
  const vis = useNumberVisibility()
  const { data: detail, isLoading } = usePurchase(invoiceId)
  const confirmMutation = useConfirmPurchase()
  const cancelMutation  = useCancelPurchase()

  const [showPay,       setShowPay]       = useState(false)
  const [showBulkLabel, setShowBulkLabel] = useState(false)
  const [showCancel,    setShowCancel]    = useState(false)
  const [error,         setError]         = useState('')

  async function handleConfirm() {
    setError('')
    try {
      await confirmMutation.mutateAsync(invoiceId)
      setShowBulkLabel(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ')
    }
  }

  async function handleCancel(reason: string) {
    setError('')
    try {
      await cancelMutation.mutateAsync({ id: invoiceId, reason })
      setShowCancel(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ')
      setShowCancel(false)
    }
  }

  const inv = detail?.invoice

  return (
    <div
      className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-end"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-surface h-full w-full max-w-md shadow-2xl flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line flex-shrink-0">
          <div>
            <p className="text-base font-bold text-fg font-mono">
              {inv?.invoice_number ?? '...'}
            </p>
            <p className="text-xs text-muted mt-0.5">{inv?.supplier_name ?? ''}</p>
          </div>
          <div className="flex items-center gap-2">
            {inv && <Badge variant={STATUS_MAP[inv.status].variant}>{STATUS_MAP[inv.status].label}</Badge>}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 bg-surface-2 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : inv ? (
            <>
              {/* Financial Summary */}
              <div className="bg-surface-2 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-muted uppercase tracking-widest">الملخص المالي</p>
                {[
                  ['تاريخ الفاتورة', formatDate(inv.invoice_date)],
                  ['إجمالي الفاتورة', `${fmt(inv.total_amount)} ج.م`],
                  ['الخصم',          `${fmt(inv.discount)} ج.م`],
                  ['إجمالي المدفوع', `${fmt(inv.paid_amount)} ج.م`],
                  ['المتبقي',        `${fmt(inv.remaining)} ج.م`],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs text-muted">{label}</span>
                    <span className={cn(
                      'text-sm font-bold',
                      label === 'المتبقي' && inv.remaining > 0
                        ? 'text-danger'
                        : label === 'إجمالي المدفوع'
                          ? 'text-success'
                          : 'text-fg'
                    )}>
                      {label === 'تاريخ الفاتورة' || vis.cost ? value : '•••'}
                    </span>
                  </div>
                ))}

                {inv.remaining > 0 && inv.status === 'confirmed' && (
                  <button
                    onClick={() => setShowPay(true)}
                    className="w-full mt-1 h-9 rounded-lg bg-accent hover:bg-accent/90 text-on-accent text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    <CreditCard size={13} />
                    تسجيل دفعة{vis.cost ? ` — المتبقي ${fmt(inv.remaining)} ج` : ''}
                  </button>
                )}

                {inv.remaining === 0 && inv.status === 'confirmed' && (
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-success mt-1">
                    <CheckCircle size={13} />
                    تم السداد بالكامل
                  </div>
                )}
              </div>

              {/* Cancellation Reason */}
              {inv.status === 'cancelled' && inv.cancellation_reason && (
                <div className="bg-danger/10 border border-danger/30 rounded-xl p-4">
                  <p className="text-xs font-bold text-danger uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <XCircle size={12} /> سبب الإلغاء
                  </p>
                  <p className="text-sm text-danger">{inv.cancellation_reason}</p>
                </div>
              )}

              {/* Devices */}
              {detail.devices.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Smartphone size={12} /> الأجهزة ({detail.devices.length})
                  </p>
                  <div className="space-y-2">
                    {detail.devices.map(d => (
                      <div key={d.id} className="flex items-center justify-between bg-surface-2 rounded-lg px-3 py-2">
                        <div>
                          <p className="text-sm font-semibold text-fg">{d.brand_name} {d.model_name}</p>
                          <p className="text-xs text-muted font-mono">{d.imei1}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold text-fg whitespace-nowrap"><Sensitive kind="cost">{fmt(d.cost_price)} ج</Sensitive></span>
                          {inv.status === 'cancelled' && (
                            <p className="text-xs text-danger mt-0.5">ملغي</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Products */}
              {detail.products.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Tag size={12} /> المنتجات ({detail.products.length})
                  </p>
                  <div className="space-y-2">
                    {detail.products.map(p => (
                      <div key={p.id} className="flex items-center justify-between bg-surface-2 rounded-lg px-3 py-2">
                        <div>
                          <p className="text-sm font-semibold text-fg">{p.product_name}</p>
                          <p className="text-xs text-muted">{p.quantity} {p.unit} × {fmt(p.unit_price)} ج</p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold text-fg whitespace-nowrap">{fmt(p.subtotal)} ج</span>
                          {inv.status === 'cancelled' && (
                            <p className="text-xs text-danger mt-0.5">عُكس المخزون</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {inv.notes && (
                <div className="bg-accent/10 border border-accent/30 rounded-xl p-3">
                  <p className="text-xs text-accent">{inv.notes}</p>
                </div>
              )}

              {error && (
                <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger flex items-center gap-2">
                  <AlertCircle size={14} />
                  {error}
                </div>
              )}
            </>
          ) : (
            <p className="text-center text-muted py-10">لا توجد بيانات</p>
          )}
        </div>

        {/* Actions footer */}
        {inv && (
          <div className="flex-shrink-0 border-t border-line p-4 flex flex-wrap gap-2">
            {inv.status === 'draft' && (
              <>
                <button
                  onClick={handleConfirm}
                  disabled={confirmMutation.isPending}
                  className="flex-1 h-9 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {confirmMutation.isPending
                    ? <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />
                    : <CheckCircle size={14} />}
                  تأكيد وطباعة الليبلات
                </button>
                <button
                  onClick={() => setShowCancel(true)}
                  disabled={cancelMutation.isPending}
                  className="h-9 px-3 text-sm font-medium rounded-lg border border-danger/30 text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
                >
                  إلغاء
                </button>
              </>
            )}
            {inv.status === 'confirmed' && (
              <div className="flex gap-2 w-full">
                {inv.remaining > 0 && (
                  <button
                    onClick={() => setShowPay(true)}
                    className="flex-1 h-9 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center justify-center gap-2"
                  >
                    <CreditCard size={14} /> تسجيل دفعة
                  </button>
                )}
                <button
                  onClick={() => setShowBulkLabel(true)}
                  className="h-9 px-3 text-sm font-medium rounded-lg border border-accent/30 text-accent hover:bg-accent/10 transition-colors flex items-center gap-2"
                >
                  <Printer size={14} /> ليبلات
                </button>
                <button
                  onClick={() => setShowCancel(true)}
                  disabled={cancelMutation.isPending}
                  className="h-9 px-3 text-sm font-medium rounded-lg border border-danger/30 text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
                >
                  <XCircle size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pay Modal */}
      {showPay && inv && (
        <SimplePayModal
          invoiceId={invoiceId}
          invoiceNumber={inv.invoice_number}
          partyId={inv.supplier_id ?? ''}
          partyName={inv.supplier_name ?? ''}
          partyType="supplier"
          paymentType="purchase"
          remaining={inv.remaining}
          onClose={() => setShowPay(false)}
        />
      )}

      {/* Bulk Label Print Modal */}
      {showBulkLabel && detail && inv && (
        <BulkLabelPrintModal
          devices={detail.devices}
          products={detail.products}
          invoiceNumber={inv.invoice_number}
          supplierName={inv.supplier_name ?? ''}
          onClose={() => setShowBulkLabel(false)}
        />
      )}

      {/* Cancel Reason Modal */}
      {showCancel && inv && (
        <CancelReasonModal
          invoiceNumber={inv.invoice_number}
          loading={cancelMutation.isPending}
          onConfirm={reason => void handleCancel(reason)}
          onCancel={() => setShowCancel(false)}
        />
      )}
    </div>
  )
}
