// src/types/debtStatement.ts
import type { Debt, DebtDirection } from './debts'

export interface StatementLine {
  id:        string
  date:      string
  kind:      'debt' | 'payment'
  direction: DebtDirection
  notes:     string
  amount:    number
  /** بعد الحركة: موجب = ليا، سالب = عليا */
  balance:   number
}

export interface DebtStatement {
  party:      string
  lines:      StatementLine[]
  receivable: number
  payable:    number
  net:        number
}
