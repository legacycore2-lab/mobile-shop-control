// src/repositories/debts.repository.ts
import { supabase } from '@/lib/supabase'
import type { DebtInput, DebtRecord } from '@/types/debts'

export const debtsRepository = {

  getAll: async (): Promise<DebtRecord[]> => {
    const { data, error } = await supabase
      .from('debts')
      .select('*, payments:debt_payments ( id, amount, paid_on, created_at )')
      .order('due_date', { ascending: true, nullsFirst: false })
    if (error) throw error
    // أعمدة numeric ممكن ترجع كنص
    return ((data ?? []) as unknown as DebtRecord[]).map(d => ({
      ...d,
      amount:   Number(d.amount),
      payments: d.payments.map(p => ({ ...p, amount: Number(p.amount) })),
    }))
  },

  create: async (input: DebtInput): Promise<void> => {
    const { error } = await supabase.from('debts').insert(input as never)
    if (error) throw error
  },

  update: async (id: string, input: DebtInput): Promise<void> => {
    const { error } = await supabase.from('debts').update(input as never).eq('id', id)
    if (error) throw error
  },

  remove: async (id: string): Promise<void> => {
    const { error } = await supabase.from('debts').delete().eq('id', id)
    if (error) throw error
  },

  addPayment: async (debtId: string, amount: number, paidOn: string): Promise<void> => {
    const { error } = await supabase
      .from('debt_payments')
      .insert({ debt_id: debtId, amount, paid_on: paidOn } as never)
    if (error) throw error
  },
}
