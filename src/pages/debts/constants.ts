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
  overdue: { label: 'متأخر',       cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  soon:    { label: 'مستحق قريباً', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  pending: { label: 'لسه',          cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' },
  settled: { label: 'خالص',         cls: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
}

export const INPUT_CLS =
  'h-10 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-emerald-600'
