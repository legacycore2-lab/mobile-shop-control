// src/pages/debts/DebtFormModal.tsx
import { DateInput } from '@/components/ui/DateInput'
import { useState } from 'react'
import { useSaveDebt } from '@/hooks/useDebts'
import { friendlyDbError } from '@/lib/errors'
import type { DebtFormData } from '@/services/debts.service'
import type { Debt, DebtDirection } from '@/types/debts'
import { DIRECTION_TEXT, INPUT_CLS } from './constants'
import { ModalShell } from './ModalShell'

interface DebtFormModalProps {
  direction: DebtDirection
  debt:      Debt | null
  onClose:   () => void
}

export function DebtFormModal({ direction, debt, onClose }: DebtFormModalProps) {
  const save = useSaveDebt()
  const [error, setError] = useState('')
  const [form, setForm] = useState<DebtFormData>({
    party_name: debt?.party_name ?? '',
    amount:     debt ? String(debt.amount) : '',
    due_date:   debt?.due_date ?? '',
    notes:      debt?.notes ?? '',
  })
  const text = DIRECTION_TEXT[direction]
  const set = (key: keyof DebtFormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  function submit() {
    setError('')
    save.mutate({ direction, debt, form }, {
      onSuccess: onClose,
      onError:   err => setError(friendlyDbError(err)),
    })
  }

  const label = 'block space-y-1 text-sm font-semibold text-gray-700 dark:text-gray-300'

  return (
    <ModalShell title={debt ? 'تعديل' : text.add} error={error} saving={save.isPending}
      onSubmit={submit} onClose={onClose}>
      <label className={label}>{text.party}
        <input className={INPUT_CLS} value={form.party_name} onChange={set('party_name')} autoFocus />
      </label>
      <label className={label}>البيان (سبب المديونية)
        <input className={INPUT_CLS} value={form.notes} onChange={set('notes')} />
      </label>
      <label className={label}>المبلغ
        <input className={INPUT_CLS} type="number" min="0.01" step="0.01" value={form.amount} onChange={set('amount')} />
      </label>
      <label className={label}>تاريخ الاستحقاق
        <DateInput className={INPUT_CLS} value={form.due_date} onChange={v => setForm(f => ({ ...f, due_date: v }))} />
      </label>
    </ModalShell>
  )
}
