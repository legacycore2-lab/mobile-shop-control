// src/pages/daily-close/components/ExpensesCard.tsx
import { Card, CardHeader } from '@/components/ui/Card'
import { fmtCurrency } from '@/lib/fmt'
import type { DailyClose } from '@/types/dailyClose'

interface Props {
  expenses: DailyClose['expenses']
}

export function ExpensesCard({ expenses }: Props) {
  return (
    <Card>
      <CardHeader title="المصروفات" subtitle={`الإجمالي ${fmtCurrency(expenses.total)}`} />
      {expenses.byCategory.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">لا توجد مصروفات في هذا اليوم</p>
      ) : (
        <ul className="divide-y divide-line">
          {expenses.byCategory.map(c => (
            <li key={c.name} className="flex items-center justify-between py-2 text-sm">
              <span className="text-fg">{c.name}</span>
              <span className="font-medium text-fg">{fmtCurrency(c.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
