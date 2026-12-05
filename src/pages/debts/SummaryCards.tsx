// src/pages/debts/SummaryCards.tsx
import { HandCoins, Scale, Wallet } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import type { DebtOverview } from '@/types/debts'

export function SummaryCards({ overview }: { overview: DebtOverview }) {
  const { totalReceivable, totalPayable, net } = overview
  const cards = [
    { label: 'إجمالي ما لنا عند الغير', value: totalReceivable, icon: Wallet, hint: '',
      cls: 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300' },
    { label: 'إجمالي ما علينا للغير', value: totalPayable, icon: HandCoins, hint: '',
      cls: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300' },
    { label: 'صافي المركز المالي', value: Math.abs(net), icon: Scale,
      hint: net > 0 ? 'ليك' : net < 0 ? 'عليك' : 'متعادل',
      cls: 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300' },
  ]

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {cards.map(({ label, value, icon: Icon, hint, cls }) => (
        <div key={label} className={cn('flex items-center justify-between gap-3 rounded-xl border p-4', cls)}>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</p>
            <p className="mt-1 text-2xl font-bold">{fmtCurrency(value)}</p>
            {hint && <p className="text-xs">{hint}</p>}
          </div>
          <Icon size={34} className="flex-shrink-0" />
        </div>
      ))}
    </div>
  )
}
