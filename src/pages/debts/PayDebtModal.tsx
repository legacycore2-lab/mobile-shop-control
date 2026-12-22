// src/pages/debts/PayDebtModal.tsx
import { DateInput } from '@/components/ui/DateInput'
import { useState } from 'react'
import { usePayDebt } from '@/hooks/useDebts'
import { friendlyDbError } from '@/lib/errors'
import { todayKey } from '@/lib/dateKey'
import { fmtCurrency } from '@/lib/fmt'
import type { Debt } from '@/types/debts'
import { DIRECTION_TEXT, INPUT_CLS } from './constants'
import { ModalShell } from './ModalShell'

export function PayDebtModal({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const pay = usePayDebt()
  const [amount, setAmount] = useState(String(debt.remaining))
  const [paidOn, setPaidOn] = useState(todayKey())
  const [error, setError] = useState('')

  function submit() {
    setError('')
    pay.mutate({ debt, amount, paidOn }, {
      onSuccess: onClose,
      onError:   err => setError(friendlyDbError(err)),
    })
  }

  const label = 'block space-y-1 text-sm font-semibold text-gray-700 dark:text-gray-300'

  return (
    <ModalShell title={`${DIRECTION_TEXT[debt.direction].pay} — ${debt.party_name}`}
      error={error} saving={pay.isPending} onSubmit={submit} onClose={onClose}>
      <p className="text-sm text-gray-500 dark:text-gray-400">المتبقي: {fmtCurrency(debt.remaining)}</p>
      <label className={label}>المبلغ
        <input className={INPUT_CLS} type="number" min="0.01" step="0.01" value={amount}
          onChange={e => setAmount(e.target.value)} autoFocus />
      </label>
      <label className={label}>التاريخ
        <DateInput className={INPUT_CLS} value={paidOn} onChange={setPaidOn} />
      </label>
    </ModalShell>
  )
}
