// src/pages/debts/DebtsPage.tsx
import { useState } from 'react'
import { Coins } from 'lucide-react'
import { PasswordConfirmModal } from '@/components/ui/PasswordConfirmModal'
import { useDebtOverview, useDeleteDebt } from '@/hooks/useDebts'
import { friendlyDbError } from '@/lib/errors'
import { fmtCurrency } from '@/lib/fmt'
import type { Debt, DebtDirection } from '@/types/debts'
import { DebtFormModal } from './DebtFormModal'
import { DebtSection } from './DebtSection'
import { PayDebtModal } from './PayDebtModal'
import { RecentActivity } from './RecentActivity'
import { SummaryCards } from './SummaryCards'
import { VoiceDebts } from './VoiceDebts'

type Dialog =
  | { type: 'form'; direction: DebtDirection; debt: Debt | null }
  | { type: 'pay' | 'delete'; debt: Debt }
  | null

export function DebtsPage() {
  const { data, isLoading, error } = useDebtOverview()
  const remove = useDeleteDebt()
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)

  if (isLoading) return <p className="py-12 text-center text-sm text-gray-400">جاري التحميل...</p>
  if (error || !data) return <p className="py-12 text-center text-sm text-red-600">{friendlyDbError(error)}</p>

  const sections = [
    { direction: 'receivable' as const, debts: data.receivables, total: data.totalReceivable },
    { direction: 'payable' as const, debts: data.payables, total: data.totalPayable },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Coins size={30} className="text-amber-500" />
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">ليا و عليا</h1>
          <p className="text-xs text-gray-500">متابعة مستحقاتك والتزاماتك — منفصلة عن حسابات المحل</p>
        </div>
      </div>

      {remove.error && <p role="alert" className="text-sm text-red-600">{friendlyDbError(remove.error)}</p>}

      <SummaryCards overview={data} />

      <VoiceDebts />

      {sections.map(s => (
        <DebtSection key={s.direction} {...s}
          onAdd={() => setDialog({ type: 'form', direction: s.direction, debt: null })}
          onEdit={debt => setDialog({ type: 'form', direction: s.direction, debt })}
          onPay={debt => setDialog({ type: 'pay', debt })}
          onDelete={debt => { remove.reset(); setDialog({ type: 'delete', debt }) }}
        />
      ))}

      <RecentActivity activities={data.activities} />

      {dialog?.type === 'form' && <DebtFormModal direction={dialog.direction} debt={dialog.debt} onClose={close} />}
      {dialog?.type === 'pay' && <PayDebtModal debt={dialog.debt} onClose={close} />}
      {dialog?.type === 'delete' && (
        <PasswordConfirmModal
          title="حذف نهائي"
          description={`"${dialog.debt.party_name}" — ${fmtCurrency(dialog.debt.amount)} وكل دفعاته، ومش هيرجع`}
          onConfirm={() => { remove.mutate(dialog.debt.id); close() }}
          onClose={close}
        />
      )}
    </div>
  )
}
