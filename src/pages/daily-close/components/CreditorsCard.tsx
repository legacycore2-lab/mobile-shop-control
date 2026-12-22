// src/pages/daily-close/components/CreditorsCard.tsx
import { ChevronLeft } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui/Card'
import { fmtCurrency } from '@/lib/fmt'
import type { DailyClose } from '@/types/dailyClose'

interface Props {
  payables: DailyClose['payables']
  onOpenSupplier: (supplierId: string) => void
}

export function CreditorsCard({ payables, onOpenSupplier }: Props) {
  return (
    <Card>
      <CardHeader
        title="المستحق للموردين"
        subtitle={`${payables.creditorCount} مورد • الإجمالي ${fmtCurrency(payables.totalOutstanding)}`}
      />
      {payables.topCreditors.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">لا يوجد مستحق لأي مورد</p>
      ) : (
        <ul className="divide-y divide-line">
          {payables.topCreditors.map(c => (
            <li key={c.supplierId}>
              <button
                type="button"
                onClick={() => onOpenSupplier(c.supplierId)}
                className="w-full flex items-center justify-between gap-3 py-2.5 text-right hover:bg-surface-2 rounded-lg px-1 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg truncate">{c.name}</p>
                  {c.phone && <p className="text-xs text-muted mt-0.5" dir="ltr">{c.phone}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-sm font-semibold text-danger">{fmtCurrency(c.balance)}</span>
                  <ChevronLeft size={14} className="text-muted" />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
