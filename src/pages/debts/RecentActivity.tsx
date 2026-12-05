// src/pages/debts/RecentActivity.tsx
import { ArrowDown, ArrowUp, History } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import type { DebtActivity } from '@/types/debts'

function titleOf({ kind, direction }: DebtActivity): string {
  if (kind === 'added') return direction === 'receivable' ? 'إضافة مستحق جديد' : 'إضافة التزام جديد'
  return direction === 'receivable' ? 'تسجيل تحصيل' : 'تسجيل سداد'
}

export function RecentActivity({ activities }: { activities: DebtActivity[] }) {
  if (activities.length === 0) return null

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
        <History size={16} /> أحدث الأنشطة
      </h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {activities.map(a => {
          const incoming = a.kind === 'payment' && a.direction === 'receivable'
          const Icon = incoming ? ArrowDown : ArrowUp
          return (
            <li key={`${a.kind}-${a.id}`} className="flex items-center gap-3">
              <span className={cn('flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white',
                a.direction === 'payable' ? 'bg-red-500' : 'bg-green-600')}>
                <Icon size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {titleOf(a)} بمبلغ {fmtCurrency(a.amount)}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {a.party} · {new Date(a.at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
