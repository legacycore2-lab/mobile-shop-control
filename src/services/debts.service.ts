// src/services/debts.service.ts
import { debtsRepository } from '@/repositories/debts.repository'
import { shiftDateKey, todayKey } from '@/lib/dateKey'
import type {
  Debt, DebtActivity, DebtDirection, DebtInput, DebtOverview, DebtRecord, DebtStatus,
} from '@/types/debts'

const SOON_DAYS = 7
const ACTIVITY_LIMIT = 6

export interface DebtFormData {
  party_name: string
  amount:     string
  due_date:   string
  notes:      string
}

const round = (v: number) => Math.round(v * 100) / 100

function statusOf(remaining: number, due: string | null): DebtStatus {
  if (remaining <= 0) return 'settled'
  if (!due) return 'pending'
  const today = todayKey()
  if (due < today) return 'overdue'
  return due <= shiftDateKey(today, SOON_DAYS) ? 'soon' : 'pending'
}

function toDebt(record: DebtRecord): Debt {
  const paid = round(record.payments.reduce((s, p) => s + p.amount, 0))
  const remaining = round(record.amount - paid)
  return { ...record, paid, remaining, status: statusOf(remaining, record.due_date) }
}

function toActivities(debts: Debt[]): DebtActivity[] {
  return debts
    .flatMap(d => {
      const base = { direction: d.direction, party: d.party_name }
      return [
        { ...base, id: d.id, kind: 'added' as const, amount: d.amount, at: d.created_at },
        ...d.payments.map(p => ({
          ...base, id: p.id, kind: 'payment' as const, amount: p.amount, at: p.created_at,
        })),
      ]
    })
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, ACTIVITY_LIMIT)
}

function toInput(direction: DebtDirection, form: DebtFormData): DebtInput {
  const name = form.party_name.trim()
  const amount = round(Number(form.amount))
  if (!name) throw new Error('الاسم مطلوب')
  if (!amount || amount <= 0) throw new Error('أدخل مبلغ أكبر من صفر')
  return {
    direction,
    party_name: name,
    amount,
    due_date: form.due_date || null,
    notes:    form.notes.trim() || null,
  }
}

export const debtsService = {

  getOverview: async (): Promise<DebtOverview> => {
    const debts = (await debtsRepository.getAll()).map(toDebt)
    const receivables = debts.filter(d => d.direction === 'receivable')
    const payables = debts.filter(d => d.direction === 'payable')
    const total = (list: Debt[]) => round(list.reduce((s, d) => s + d.remaining, 0))
    const totalReceivable = total(receivables)
    const totalPayable = total(payables)
    return {
      receivables,
      payables,
      totalReceivable,
      totalPayable,
      net: round(totalReceivable - totalPayable),
      activities: toActivities(debts),
    }
  },

  create: async (direction: DebtDirection, form: DebtFormData): Promise<void> =>
    debtsRepository.create(toInput(direction, form)),

  update: async (debt: Debt, form: DebtFormData): Promise<void> => {
    const input = toInput(debt.direction, form)
    if (input.amount < debt.paid) throw new Error('المبلغ أقل من اللي اتسدد بالفعل')
    return debtsRepository.update(debt.id, input)
  },

  remove: (id: string): Promise<void> => debtsRepository.remove(id),

  pay: async (debt: Debt, amount: string, paidOn: string): Promise<void> => {
    const value = round(Number(amount))
    if (!value || value <= 0) throw new Error('أدخل مبلغ أكبر من صفر')
    if (value > debt.remaining) throw new Error('المبلغ أكبر من المتبقي')
    if (!paidOn) throw new Error('التاريخ مطلوب')
    return debtsRepository.addPayment(debt.id, value, paidOn)
  },
}
