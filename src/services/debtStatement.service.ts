// src/services/debtStatement.service.ts
// كشف حساب شخص واحد: كل مديونياته ودفعاتها بالترتيب
import { toDateKey } from '@/lib/dateKey'
import type { Debt, DebtOverview } from '@/types/debts'
import type { DebtStatement, StatementLine } from '@/types/debtStatement'

const round = (v: number) => Math.round(v * 100) / 100
const sameName = (a: string, b: string) => a.trim() === b.trim()

type Entry = Omit<StatementLine, 'balance'> & { at: string }

function entriesOf(debt: Debt): Entry[] {
  const base = { direction: debt.direction, notes: debt.notes ?? '' }
  return [
    { ...base, id: debt.id, kind: 'debt', amount: debt.amount, at: debt.created_at,
      date: toDateKey(new Date(debt.created_at)) },
    ...debt.payments.map((p): Entry => ({
      ...base, id: p.id, kind: 'payment', amount: p.amount, at: p.created_at, date: p.paid_on,
    })),
  ]
}

/** الشخص بيتحدد من أي مديونية ليه، عشان الاسم ما يظهرش في الرابط */
export function buildStatement(overview: DebtOverview, debtId: string): DebtStatement | null {
  const all = [...overview.receivables, ...overview.payables]
  const picked = all.find(d => d.id === debtId)
  if (!picked) return null

  const debts = all.filter(d => sameName(d.party_name, picked.party_name))
  const remaining = (direction: Debt['direction']) =>
    round(debts.filter(d => d.direction === direction).reduce((s, d) => s + d.remaining, 0))

  let balance = 0
  const lines = debts
    .flatMap(entriesOf)
    // المديونية قبل دفعاتها حتى لو الدفعة مكتوبة بتاريخ أقدم من التسجيل
    .sort((a, b) => a.at.localeCompare(b.at))
    .map(({ at: _at, ...entry }): StatementLine => {
      const sign = (entry.direction === 'receivable') === (entry.kind === 'debt') ? 1 : -1
      balance = round(balance + sign * entry.amount)
      return { ...entry, balance }
    })

  const receivable = remaining('receivable')
  const payable = remaining('payable')
  return { party: picked.party_name, lines, receivable, payable, net: round(receivable - payable) }
}
