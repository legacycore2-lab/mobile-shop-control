// src/pages/debts/voiceDebt.ts
// Turns what was heard into form values. Anything not clearly said stays empty.
import type { HeardDebts, VoiceDebt } from '@/types/debts'

export function toVoiceDebts(heard: HeardDebts): VoiceDebt[] {
  return (heard.debts ?? []).map(d => {
    const direction = d.direction === 'receivable' || d.direction === 'payable' ? d.direction : ''
    const amount = Number(d.amount)
    const form = {
      party_name: d.party_name?.trim() ?? '',
      amount:     Number.isFinite(amount) && amount > 0 ? String(amount) : '',
      due_date:   /^\d{4}-\d{2}-\d{2}$/.test(d.due_date ?? '') ? d.due_date! : '',
      notes:      d.notes?.trim() ?? '',
    }
    const missing = [
      !direction && 'ليا ولا عليا',
      !form.party_name && 'الاسم',
      !form.amount && 'المبلغ',
      !form.notes && 'البيان',
    ].filter((m): m is string => Boolean(m))
    return { direction, form, missing }
  })
}
