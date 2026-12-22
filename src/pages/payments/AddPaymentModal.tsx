// src/pages/payments/AddPaymentModal.tsx
import { DateInput } from '@/components/ui/DateInput'
import { useState } from 'react'
import { X, DollarSign, AlertCircle, TrendingDown, Info } from 'lucide-react'
import { useCreatePayment } from '@/hooks/usePayments'
import { useSupplierLedgerById, useCustomerLedgerById } from '@/hooks/usePayments'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import type { PaymentType, PartyType } from '@/types/database'

const METHODS = [
  { value: 'cash',          label: 'نقدي'       },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'check',         label: 'شيك'         },
  { value: 'other',         label: 'أخرى'        },
]

interface AddPaymentModalProps {
  invoiceId:     string
  invoiceNumber: string
  partyId:       string
  partyName:     string
  partyType:     PartyType
  paymentType:   PaymentType
  remaining:     number
  onClose:       () => void
}

export function AddPaymentModal({
  invoiceId, invoiceNumber, partyId, partyName,
  partyType, paymentType, remaining, onClose,
}: AddPaymentModalProps) {
  const { profile }   = useAuth()
  const createPayment = useCreatePayment()

  // Load party ledger to show credit balance
  const { data: supplierLedger } = useSupplierLedgerById(partyType === 'supplier' ? partyId : '')
  const { data: customerLedger } = useCustomerLedgerById(partyType === 'customer' ? partyId : '')
  const partyBalance = partyType === 'supplier'
    ? (supplierLedger?.balance ?? null)
    : (customerLedger?.balance ?? null)
  const creditBalance = partyBalance !== null && partyBalance < 0 ? Math.abs(partyBalance) : 0

  const [amount,      setAmount]      = useState(String(remaining > 0 ? remaining : ''))
  const [method,      setMethod]      = useState('cash')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [notes,       setNotes]       = useState('')
  const [error,       setError]       = useState('')

  const inp = 'h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all w-full'

  const amtNum        = Number(amount) || 0
  const willExceed    = amtNum > remaining && remaining > 0
  const newCredit     = willExceed ? amtNum - remaining : 0

  async function handleSubmit() {
    setError('')
    const amt = Number(amount)
    if (!amt || amt <= 0) return setError('أدخل مبلغ صحيح أكبر من صفر')
    try {
      await createPayment.mutateAsync({
        payment_type:   paymentType,
        invoice_id:     invoiceId,
        invoice_number: invoiceNumber,
        party_type:     partyType,
        party_id:       partyId,
        amount:         amt,
        payment_method: method,
        payment_date:   paymentDate,
        notes,
        created_by:     profile?.id ?? '',
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ')
    }
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-[60] flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-md shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-success/15 flex items-center justify-center">
              <DollarSign size={16} className="text-success" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-fg">تسجيل دفعة جديدة</h2>
              <p className="text-xs text-muted">{invoiceNumber} — {partyName}</p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">

          {/* Credit balance banner */}
          {creditBalance > 0 && (
            <div className="bg-accent/10 border border-accent/30 rounded-lg px-4 py-3 flex items-start gap-2">
              <Info size={14} className="text-accent flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-accent">رصيد دائن متاح</p>
                <p className="text-xs text-accent mt-0.5">
                  لدى {partyName} رصيد دائن <span className="font-bold">{fmt(creditBalance)} ج</span> — يمكن خصمه من هذه الفاتورة
                </p>
              </div>
            </div>
          )}

          {/* Remaining banner */}
          {remaining > 0 && (
            <div className="bg-accent-2/10 border border-accent-2/30 rounded-lg px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs text-accent-2-ink">المتبقي على الفاتورة</span>
              <span className="text-sm font-bold text-accent-2-ink">{fmt(remaining)} ج</span>
            </div>
          )}

          {/* Amount */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-fg">
              المبلغ المدفوع (ج) <span className="text-danger">*</span>
            </label>
            <input type="number" min="0.01" step="0.01" value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00" className={inp} autoFocus />
          </div>

          {/* Overpayment warning */}
          {willExceed && (
            <div className="bg-accent/10 border border-accent/30 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <TrendingDown size={14} className="text-accent flex-shrink-0" />
                <p className="text-xs font-bold text-accent">دفعة زيادة — رصيد دائن</p>
              </div>
              <div className="space-y-1 text-xs text-accent pr-5">
                <div className="flex justify-between">
                  <span>المتبقي على الفاتورة</span>
                  <span className="font-semibold">{fmt(remaining)} ج</span>
                </div>
                <div className="flex justify-between">
                  <span>المبلغ المدفوع</span>
                  <span className="font-semibold">{fmt(amtNum)} ج</span>
                </div>
                <div className="flex justify-between border-t border-accent/30 pt-1 font-bold text-accent">
                  <span>رصيد دائن جديد للمورد</span>
                  <span>{fmt(newCredit)} ج</span>
                </div>
              </div>
              <p className="text-xs text-accent pr-5">
                سيظهر في كشف الحساب كـ "رصيد دائن" ويُخصم تلقائياً من الفواتير القادمة
              </p>
            </div>
          )}

          {/* Method + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">طريقة الدفع</label>
              <select value={method} onChange={e => setMethod(e.target.value)} className={inp + ' cursor-pointer'}>
                {METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">تاريخ الدفع</label>
              <DateInput value={paymentDate} onChange={setPaymentDate} className={inp} />
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-fg">ملاحظات</label>
            <input value={notes} onChange={e => setNotes(e.target.value)}
              placeholder={willExceed ? `دفعة زيادة ${fmt(newCredit)} ج رصيد دائن...` : 'اختياري...'}
              className={inp} />
          </div>

          {error && (
            <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger flex items-center gap-2">
              <AlertCircle size={14} /> {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 pb-5">
          <button onClick={onClose}
            className="flex-1 h-10 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors">
            إلغاء
          </button>
          <button onClick={() => void handleSubmit()} disabled={createPayment.isPending}
            className={cn(
              'flex-1 h-10 text-sm font-semibold rounded-lg text-on-accent transition-colors disabled:opacity-50 flex items-center justify-center gap-2',
              willExceed
                ? 'bg-accent hover:bg-accent/90'
                : 'bg-success hover:bg-success/90'
            )}>
            {createPayment.isPending && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
            <DollarSign size={14} />
            {willExceed ? `تسجيل مع رصيد دائن ${fmt(newCredit)} ج` : 'تسجيل الدفعة'}
          </button>
        </div>
      </div>
    </div>
  )
}
