// src/pages/debts/VoiceDebtCard.tsx
import { DateInput } from '@/components/ui/DateInput'
import type { DebtDirection, VoiceDebt } from '@/types/debts'
import { INPUT_CLS } from './constants'

interface VoiceDebtCardProps {
  draft:    VoiceDebt
  disabled: boolean
  onChange: (next: Partial<VoiceDebt>) => void
  onSave:   () => void
  onRemove: () => void
}

export function VoiceDebtCard({ draft, disabled, onChange, onSave, onRemove }: VoiceDebtCardProps) {
  const { form, direction } = draft
  const set = (key: keyof VoiceDebt['form']) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ form: { ...form, [key]: e.target.value } })
  const ready = Boolean(direction && form.party_name.trim() && Number(form.amount) > 0)

  return (
    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/10">
      <p className="text-xs font-bold text-amber-700 dark:text-amber-400">راجع قبل الحفظ</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <select aria-label="النوع" className={INPUT_CLS} value={direction}
          onChange={e => onChange({ direction: e.target.value as DebtDirection | '' })}>
          <option value="">ليا ولا عليا؟</option>
          <option value="receivable">ليا</option>
          <option value="payable">عليا</option>
        </select>
        <input className={INPUT_CLS} placeholder="الاسم" value={form.party_name} onChange={set('party_name')} />
        <input className={INPUT_CLS} placeholder="البيان" value={form.notes} onChange={set('notes')} />
        <input className={INPUT_CLS} placeholder="المبلغ" type="number" min="0.01" step="0.01"
          value={form.amount} onChange={set('amount')} />
        <DateInput className={INPUT_CLS} aria-label="تاريخ الاستحقاق" value={form.due_date} onChange={v => onChange({ form: { ...form, due_date: v } })} />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onSave} disabled={disabled || !ready}
          className="h-9 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50">
          حفظ
        </button>
        <button type="button" onClick={onRemove} disabled={disabled}
          className="h-9 rounded-lg border border-gray-300 px-4 text-sm text-gray-600 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300">
          إلغاء
        </button>
      </div>
    </div>
  )
}
