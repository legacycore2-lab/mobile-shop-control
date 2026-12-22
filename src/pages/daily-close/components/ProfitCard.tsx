// src/pages/daily-close/components/ProfitCard.tsx
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import type { DailyClose } from '@/types/dailyClose'

interface Props {
  sales:     DailyClose['sales']
  expenses:  number
  netProfit: number
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'good' | 'bad' }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className={cn('text-muted', strong && 'font-semibold text-fg')}>{label}</span>
      <span className={cn(
        'font-medium text-fg',
        strong && 'font-bold text-base',
        tone === 'good' && 'text-success',
        tone === 'bad'  && 'text-danger',
      )}>{value}</span>
    </div>
  )
}

export function ProfitCard({ sales, expenses, netProfit }: Props) {
  return (
    <Card>
      <CardHeader title="المبيعات والأرباح" subtitle={`${sales.invoiceCount} فاتورة بيع`} />
      <div className="divide-y divide-line">
        <Row label="إجمالي المبيعات (بعد الخصم)" value={fmtCurrency(sales.revenue)} />
        <Row label="الخصومات"                    value={fmtCurrency(sales.discount)} />
        <Row label="تكلفة البضاعة المباعة"       value={fmtCurrency(sales.costOfGoods)} />
        <Row label={`مجمل الربح (${sales.marginPct}%)`} value={fmtCurrency(sales.grossProfit)} />
        <Row label="المصروفات"                   value={fmtCurrency(expenses)} />
        <Row label="صافي الربح" value={fmtCurrency(netProfit)} strong tone={netProfit >= 0 ? 'good' : 'bad'} />
      </div>
    </Card>
  )
}
