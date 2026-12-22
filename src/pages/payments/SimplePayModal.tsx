// src/pages/payments/SimplePayModal.tsx
// Simple 3-field payment modal: amount + method + date
import { DateInput } from '@/components/ui/DateInput'
import { useState } from 'react'
import { DollarSign } from 'lucide-react'
import { useCreatePayment } from '@/hooks/usePayments'
import { useAuth } from '@/lib/auth'
import { useQueryClient } from '@tanstack/react-query'
import { fmt } from '@/lib/fmt'
import type { PaymentType, PartyType } from '@/types/database'

interface Props {
  invoiceId:     string
  invoiceNumber: string
  partyId:       string
  partyName:     string
  partyType:     PartyType
  paymentType:   PaymentType
  remaining:     number
  onClose:       () => void
}

export function SimplePayModal({
  invoiceId, invoiceNumber, partyId, partyName,
  partyType, paymentType, remaining, onClose,
}: Props) {
  const { profile }   = useAuth()
  const createPayment = useCreatePayment()
  const qc            = useQueryClient()

  const [amount,  setAmount]  = useState(String(Math.abs(remaining) > 0 ? Math.abs(remaining) : ''))
  const [method,  setMethod]  = useState('cash')
  const [date,    setDate]    = useState(new Date().toISOString().split('T')[0])
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')

  const inp = 'h-11 border border-line rounded-xl px-3 text-sm bg-surface-2 text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all w-full'

  async function handlePay() {
    const amt = Number(amount)
    if (!amt || amt <= 0) return setError('أدخل مبلغ صحيح')
    setSaving(true)
    try {
      await createPayment.mutateAsync({
        payment_type:   paymentType,
        invoice_id:     invoiceId,
        invoice_number: invoiceNumber,
        party_type:     partyType,
        party_id:       partyId,
        amount:         amt,
        payment_method: method,
        payment_date:   date,
        notes:          '',
        created_by:     profile?.id ?? '',
      })
      // invalidate everything that shows paid_amount / remaining
      await qc.invalidateQueries({ queryKey: ['purchases'] })
      await qc.invalidateQueries({ queryKey: ['sales'] })
      await qc.invalidateQueries({ queryKey: ['payments'] })
      await qc.invalidateQueries({ queryKey: ['ledger'] })
      await qc.invalidateQueries({ queryKey: ['dashboard'] })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-[60] flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-xs shadow-2xl" dir="rtl">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <p className="text-sm font-bold text-fg">تسجيل دفعة</p>
            <p className="text-xs text-muted mt-0.5">
              {invoiceNumber} — المتبقي: <span className="font-bold text-danger">{fmt(Math.abs(remaining))} ج</span>
            </p>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted text-lg leading-none">
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3">
          {/* Amount */}
          <input
            type="number" min="0.01" step="0.01"
            value={amount} onChange={e => setAmount(e.target.value)}
            placeholder="المبلغ (ج)"
            className={inp + ' text-xl font-bold text-center'}
            autoFocus
          />

          {/* Method */}
          <select value={method} onChange={e => setMethod(e.target.value)} className={inp + ' cursor-pointer'}>
            <option value="cash">نقدي</option>
            <option value="bank_transfer">تحويل بنكي</option>
            <option value="check">شيك</option>
            <option value="other">أخرى</option>
          </select>

          {/* Date */}
          <DateInput value={date} onChange={setDate} className={inp} />

          {error && <p className="text-xs text-danger text-center">{error}</p>}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5">
          <button onClick={() => void handlePay()} disabled={saving}
            className="w-full h-11 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {saving
              ? <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />
              : <DollarSign size={15} />}
            تسجيل الدفعة
          </button>
        </div>
      </div>
    </div>
  )
}
