// src/pages/debts/statementText.ts
import { fmtCurrency } from '@/lib/fmt'
import type { StatementLine } from '@/types/debtStatement'

export function lineLabel({ kind, direction }: StatementLine): string {
  if (kind === 'debt') return direction === 'receivable' ? 'مستحق ليا' : 'التزام عليا'
  return direction === 'receivable' ? 'تحصيل' : 'سداد'
}

export function balanceText(value: number): string {
  if (value === 0) return 'خالص'
  return `${fmtCurrency(Math.abs(value))} ${value > 0 ? 'ليا' : 'عليا'}`
}
