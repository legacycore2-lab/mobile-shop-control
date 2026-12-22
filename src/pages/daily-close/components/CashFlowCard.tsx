// src/pages/daily-close/components/CashFlowCard.tsx
import { FitText } from '@/components/shared/FitText'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { CASH_METHOD_LABELS } from '@/constants/paymentMethods'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import type { DailyClose } from '@/types/dailyClose'

interface Props {
  cash: DailyClose['cash']
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-fg">{fmtCurrency(value)}</span>
    </div>
  )
}

export function CashFlowCard({ cash }: Props) {
  return (
    <Card>
      <CardHeader title="حركة النقدية" subtitle="الداخل والخارج حسب وسيلة الدفع" />

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-lg bg-success/10 p-3">
          <div className="flex items-center gap-1.5 text-xs text-success">
            <ArrowDownLeft size={14} /> داخل
          </div>
          <FitText maxRem={1.125} className="font-bold text-success mt-1">{fmtCurrency(cash.totalIn)}</FitText>
        </div>
        <div className="rounded-lg bg-danger/10 p-3">
          <div className="flex items-center gap-1.5 text-xs text-danger">
            <ArrowUpRight size={14} /> خارج
          </div>
          <FitText maxRem={1.125} className="font-bold text-danger mt-1">{fmtCurrency(cash.totalOut)}</FitText>
        </div>
      </div>

      {cash.byMethod.length > 0 ? (
        <div className="overflow-x-auto -mx-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted border-b border-line">
                <th className="text-right font-medium py-2 px-1">الوسيلة</th>
                <th className="text-right font-medium py-2 px-1">داخل</th>
                <th className="text-right font-medium py-2 px-1">خارج</th>
                <th className="text-right font-medium py-2 px-1">الصافي</th>
              </tr>
            </thead>
            <tbody>
              {cash.byMethod.map(r => (
                <tr key={r.method} className="border-b border-line last:border-0">
                  <td className="py-2 px-1 text-fg">{CASH_METHOD_LABELS[r.method]}</td>
                  <td className="py-2 px-1 text-fg">{fmtCurrency(r.cashIn)}</td>
                  <td className="py-2 px-1 text-fg">{fmtCurrency(r.cashOut)}</td>
                  <td className={cn('py-2 px-1 font-semibold', r.net >= 0 ? 'text-success' : 'text-danger')}>
                    {fmtCurrency(r.net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted text-center py-4">لا توجد حركة نقدية في هذا اليوم</p>
      )}

      <div className="mt-3 pt-3 border-t border-line divide-y divide-line">
        <Line label="محصّل من مبيعات اليوم"  value={cash.fromTodaySales} />
        <Line label="محصّل من فواتير سابقة"  value={cash.fromOlderInvoices} />
        <Line label="مدفوع للموردين"         value={cash.toSuppliers} />
        <Line label="مصروفات"                value={cash.expenses} />
      </div>
    </Card>
  )
}
