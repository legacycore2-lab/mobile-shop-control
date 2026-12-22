// src/pages/catalog/InstallmentCalculator.tsx
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { INSTALLMENT_MONTHS, installmentPlan } from '@/services/catalog.service'
import type { StoreInfo } from '@/types/database'

export function InstallmentCalculator({ price, store }: { price: number; store: StoreInfo }) {
  const [months, setMonths] = useState<number>(12)
  const plan = installmentPlan(price, months, store)

  return (
    <div className="rounded-2xl border border-line p-4 space-y-3">
      <p className="text-sm font-semibold text-fg">التقسيط</p>
      <div className="flex gap-2">
        {INSTALLMENT_MONTHS.map(m => (
          <button key={m} onClick={() => setMonths(m)}
            className={cn(
              'flex-1 h-9 rounded-lg text-sm border transition-colors',
              months === m
                ? 'bg-accent text-on-accent border-accent font-semibold'
                : 'border-line text-fg',
            )}>
            {m} شهر
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-surface-2 py-3">
          <p className="text-xs text-muted">المقدم</p>
          <p className="font-bold text-fg">{fmt(plan.down)} ج</p>
        </div>
        <div className="rounded-xl bg-accent/10 py-3">
          <p className="text-xs text-muted">القسط الشهري</p>
          <p className="font-bold text-accent">{fmt(plan.monthly)} ج</p>
        </div>
      </div>
      <p className="text-xs text-muted">حساب تقديري — الشروط النهائية بتتأكد معاك عند الاستلام.</p>
    </div>
  )
}
