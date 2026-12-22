// src/pages/payments/EditPaymentModal.tsx
import { formatDate } from '@/lib/dateKey'
import { DateInput } from '@/components/ui/DateInput'
import { useState } from 'react'
import { X, DollarSign, AlertCircle, Pencil } from 'lucide-react'
import { useUpdatePayment } from '@/hooks/usePayments'
import { PasswordConfirmModal } from '@/components/ui/PasswordConfirmModal'
import { fmt } from '@/lib/fmt'

const METHODS = [
  { value: 'cash',          label: 'نقدي'       },
  { value: 'bank_transfer', label: 'تحويل بنكي' },
  { value: 'check',         label: 'شيك'         },
  { value: 'other',         label: 'أخرى'        },
]

interface EditPaymentModalProps {
  paymentId:     string
  invoiceNumber: string
  currentAmount: number
  currentMethod: string
  currentDate:   string
  currentNotes:  string | null
  onClose:       () => void
}

export function EditPaymentModal({
  paymentId,
  invoiceNumber,
  currentAmount,
  currentMethod,
  currentDate,
  currentNotes,
  onClose,
}: EditPaymentModalProps) {
  const updatePayment = useUpdatePayment()

  const [unlocked,      setUnlocked]      = useState(false)
  const [showPwdModal,  setShowPwdModal]  = useState(false)
  const [amount,        setAmount]        = useState(String(currentAmount))
  const [method,        setMethod]        = useState(currentMethod || 'cash')
  const [paymentDate,   setPaymentDate]   = useState(currentDate)
  const [notes,         setNotes]         = useState(currentNotes ?? '')
  const [error,         setError]         = useState('')

  const inp = 'h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all w-full'
  const inpLocked = 'h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-muted cursor-not-allowed select-none flex items-center w-full'

  async function handleSave() {
    setError('')
    const amt = Number(amount)
    if (!amt || amt <= 0) return setError('أدخل مبلغ صحيح أكبر من صفر')
    try {
      await updatePayment.mutateAsync({
        id: paymentId,
        form: {
          amount:         amt,
          payment_method: method,
          payment_date:   paymentDate,
          notes:          notes,
        },
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء الحفظ')
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 bg-scrim/50 z-[70] flex items-center justify-center p-4"
        onClick={e => { if (e.target === e.currentTarget) onClose() }}
      >
        <div className="bg-surface rounded-2xl w-full max-w-md shadow-2xl">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-line">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-accent-2/15 flex items-center justify-center">
                <Pencil size={15} className="text-accent-2-ink" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-fg">تعديل دفعة</h2>
                <p className="text-xs text-muted">{invoiceNumber}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">

            {/* Lock notice */}
            {!unlocked && (
              <div className="bg-accent-2/10 border border-accent-2/30 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-xs text-accent-2-ink font-medium">
                  تعديل الدفعة يتطلب صلاحية المدير
                </p>
                <button
                  onClick={() => setShowPwdModal(true)}
                  className="h-8 px-3 text-xs font-semibold rounded-lg bg-accent-2 hover:bg-accent-2/90 text-on-accent-2 transition-colors whitespace-nowrap flex-shrink-0"
                >
                  فتح القفل
                </button>
              </div>
            )}

            {/* Amount */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">
                المبلغ (ج.م) <span className="text-danger">*</span>
              </label>
              {unlocked ? (
                <input
                  type="number" min="0.01" step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className={inp + ' border-accent-2/30 focus:border-accent-2 focus:ring-accent-2/10'}
                  autoFocus
                />
              ) : (
                <div className={inpLocked}>
                  <span>{fmt(currentAmount)} ج</span>
                  <span className="text-xs mr-auto">مقفول</span>
                </div>
              )}
            </div>

            {/* Method + Date */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-fg">طريقة الدفع</label>
                {unlocked ? (
                  <select value={method} onChange={e => setMethod(e.target.value)} className={inp + ' cursor-pointer'}>
                    {METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                ) : (
                  <div className={inpLocked}>
                    <span>{METHODS.find(m => m.value === currentMethod)?.label ?? currentMethod}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-fg">تاريخ الدفع</label>
                {unlocked ? (
                  <DateInput value={paymentDate} onChange={setPaymentDate} className={inp} />
                ) : (
                  <div className={inpLocked}>
                    <span>{formatDate(currentDate)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">ملاحظات</label>
              {unlocked ? (
                <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="اختياري..." className={inp} />
              ) : (
                <div className={inpLocked}>
                  <span>{currentNotes ?? '—'}</span>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger flex items-center gap-2">
                <AlertCircle size={14} /> {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-3 px-6 pb-5">
            <button
              onClick={onClose}
              className="flex-1 h-10 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={() => void handleSave()}
              disabled={!unlocked || updatePayment.isPending}
              className="flex-1 h-10 text-sm font-semibold rounded-lg bg-accent-2 hover:bg-accent-2/90 text-on-accent-2 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {updatePayment.isPending && (
                <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />
              )}
              <DollarSign size={14} /> حفظ التعديل
            </button>
          </div>
        </div>
      </div>

      {showPwdModal && (
        <PasswordConfirmModal
          title="تعديل دفعة"
          description="هذه العملية تتطلب صلاحية المدير"
          onConfirm={() => { setUnlocked(true); setShowPwdModal(false) }}
          onClose={() => setShowPwdModal(false)}
        />
      )}
    </>
  )
}
