// src/pages/catalog/CartPanel.tsx
import { useState } from 'react'
import { X, Minus, Plus, Trash2, Send } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { fmt } from '@/lib/fmt'
import { useSubmitCatalogOrder } from '@/hooks/useCatalog'
import { PaymentChips, activePaymentMethods } from './PaymentChips'
import type { CartLine } from '@/services/catalog.service'
import type { CatalogOrderResult, StoreInfo } from '@/types/database'

interface Props {
  lines:     CartLine[]
  total:     number
  store:     StoreInfo | null
  onChange:  (key: string, delta: number) => void
  onRemove:  (key: string) => void
  onClose:   () => void
  onSuccess: (result: CatalogOrderResult) => void
}

export function CartPanel({ lines, total, store, onChange, onRemove, onClose, onSuccess }: Props) {
  const [name,  setName]  = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const submit = useSubmitCatalogOrder()
  const payMethods = activePaymentMethods(store)

  async function handleSubmit() {
    setError('')
    try {
      const result = await submit.mutateAsync({ form: { name, phone, notes }, lines })
      onSuccess(result)
    } catch (e) {
      setError((e as { message?: string }).message ?? 'تعذّر إرسال الطلب')
    }
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-end sm:items-stretch sm:justify-start"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full sm:max-w-md bg-surface shadow-2xl flex flex-col max-h-[92vh] sm:max-h-none sm:h-full rounded-t-2xl sm:rounded-none">

        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h2 className="font-bold text-fg">سلة الطلب</h2>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:bg-surface-2">
            <X size={14} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="space-y-2">
            {lines.map(l => (
              <div key={l.key} className="flex items-center gap-3 bg-surface-2 border border-line rounded-xl p-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-fg truncate">{l.title}</p>
                  <p className="text-xs text-muted">{fmt(l.unitPrice)} ج</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => onChange(l.key, -1)}
                    className="w-7 h-7 rounded-lg border border-line flex items-center justify-center text-muted">
                    <Minus size={12} />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-fg">{l.quantity}</span>
                  <button onClick={() => onChange(l.key, 1)} disabled={l.quantity >= l.maxQty}
                    className="w-7 h-7 rounded-lg border border-line flex items-center justify-center text-muted disabled:opacity-40">
                    <Plus size={12} />
                  </button>
                </div>
                <button onClick={() => onRemove(l.key)} className="text-muted hover:text-danger">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <Input label="الاسم" required value={name} onChange={e => setName(e.target.value)} placeholder="اسمك" />
            <Input label="رقم الموبايل" required type="tel" inputMode="tel" dir="ltr"
              value={phone} onChange={e => setPhone(e.target.value)} placeholder="01xxxxxxxxx" />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-fg">ملاحظات (اختياري)</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} maxLength={500}
                className="w-full border rounded-lg text-sm px-3 py-2 bg-surface text-fg border-line focus:outline-none focus:ring-2 focus:ring-accent" />
            </div>
          </div>

          {payMethods.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-fg">هتدفع إزاي؟ (الطرق المتاحة)</p>
              <PaymentChips methods={payMethods} />
            </div>
          )}

          {error && (
            <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="px-5 py-4 border-t border-line space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">الإجمالي</span>
            <span className="text-lg font-bold text-fg">{fmt(total)} ج</span>
          </div>
          <Button variant="primary" size="lg" className="w-full" loading={submit.isPending}
            icon={<Send size={16} />} onClick={() => void handleSubmit()}>
            إرسال الطلب
          </Button>
          <p className="text-xs text-center text-muted">
            الأسعار والتوفر بتتأكد وقت الإرسال، وهنتواصل معاك لتأكيد الطلب
          </p>
        </div>
      </div>
    </div>
  )
}
