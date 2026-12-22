// src/pages/debts/constants.ts
import type { DebtDirection, DebtStatus } from '@/types/debts'

export const DIRECTION_TEXT: Record<DebtDirection, {
  title: string; party: string; add: string; pay: string; total: string
}> = {
  receivable: {
    title: 'فلوس ليا (مستحقات)', party: 'العميل / الشخص',
    add: 'إضافة مستحق جديد', pay: 'تحصيل', total: 'إجمالي المستحقات',
  },
  payable: {
    title: 'فلوس عليا (التزامات)', party: 'المورد / الشخص',
    add: 'إضافة التزام جديد', pay: 'سداد', total: 'إجمالي الالتزامات',
  },
}

export const STATUS_STYLE: Record<DebtStatus, { label: string; cls: string }> = {
  overdue: { label: 'متأخر',       cls: 'bg-danger/15 text-danger' },
  soon:    { label: 'مستحق قريباً', cls: 'bg-accent-2/15 text-accent-2-ink' },
  pending: { label: 'لسه',          cls: 'bg-surface-2 text-muted' },
  settled: { label: 'خالص',         cls: 'bg-success/15 text-success' },
}

export const INPUT_CLS =
  'h-10 w-full rounded-lg border border-line bg-surface-2 px-3 text-sm text-fg focus:outline-none focus:border-success'
