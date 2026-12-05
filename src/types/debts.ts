// src/types/debts.ts

export type DebtDirection = 'receivable' | 'payable'
export type DebtStatus = 'overdue' | 'soon' | 'pending' | 'settled'

export interface DebtPayment {
  id:         string
  amount:     number
  paid_on:    string
  created_at: string
}

export interface DebtInput {
  direction:  DebtDirection
  party_name: string
  amount:     number
  due_date:   string | null
  notes:      string | null
}

export interface DebtRecord extends DebtInput {
  id:         string
  created_at: string
  payments:   DebtPayment[]
}

export interface Debt extends DebtRecord {
  paid:      number
  remaining: number
  status:    DebtStatus
}

export interface DebtActivity {
  id:        string
  kind:      'added' | 'payment'
  direction: DebtDirection
  party:     string
  amount:    number
  at:        string
}

export interface DebtOverview {
  receivables: Debt[]
  payables:    Debt[]
  totalReceivable: number
  totalPayable:    number
  net:             number
  activities:  DebtActivity[]
}
