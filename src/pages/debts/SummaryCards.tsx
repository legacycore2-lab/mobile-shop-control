// src/pages/debts/SummaryCards.tsx
import { HandCoins, Scale, Wallet } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import type { DebtOverview } from '@/types/debts'

export function SummaryCards({ overview }: { overview: DebtOverview }) {
  const { totalReceivable, totalPayable, net } = overview
  const cards = [
    { label: 'إجمالي ما لنا عند الغير', value: totalReceivable, icon: Wallet, hint: '',
      cls: 'bg-accent/10 border-accent/30 text-accent' },
    { label: 'إجمالي ما علينا للغير', value: totalPayable, icon: HandCoins, hint: '',
      cls: 'bg-danger/10 border-danger/30 text-danger' },
    { label: 'صافي المركز المالي', value: Math.abs(net), icon: Scale,
      hint: net > 0 ? 'ليك' : net < 0 ? 'عليك' : 'متعادل',
      cls: 'bg-success/10 border-success/30 text-success' },
  ]

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {cards.map(({ label, value, icon: Icon, hint, cls }) => (
        <div key={label} className={cn('flex items-center justify-between gap-3 rounded-xl border p-4', cls)}>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-fg">{label}</p>
            <p className="mt-1 text-2xl font-bold">{fmtCurrency(value)}</p>
            {hint && <p className="text-xs">{hint}</p>}
          </div>
          <Icon size={34} className="flex-shrink-0" />
        </div>
      ))}
    </div>
  )
}
