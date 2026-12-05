// src/pages/debts/DebtSection.tsx
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import type { Debt, DebtDirection } from '@/types/debts'
import { DIRECTION_TEXT, STATUS_STYLE } from './constants'

interface DebtSectionProps {
  direction: DebtDirection
  debts:     Debt[]
  total:     number
  onAdd:     () => void
  onPay:     (debt: Debt) => void
  onEdit:    (debt: Debt) => void
  onDelete:  (debt: Debt) => void
}

type RowActionsProps = Pick<DebtSectionProps, 'onPay' | 'onEdit' | 'onDelete'> & { debt: Debt }

function RowActions({ debt, onPay, onEdit, onDelete }: RowActionsProps) {
  const btn = 'flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold'
  return (
    <div className="flex flex-wrap gap-2">
      {debt.remaining > 0 && (
        <button onClick={() => onPay(debt)} className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-700')}>
          <Check size={13} /> {DIRECTION_TEXT[debt.direction].pay}
        </button>
      )}
      <button onClick={() => onEdit(debt)} className={cn(btn, 'bg-blue-600 text-white hover:bg-blue-700')}>
        <Pencil size={13} /> تعديل
      </button>
      <button onClick={() => onDelete(debt)} aria-label="حذف"
        className={cn(btn, 'bg-gray-100 text-gray-600 hover:text-red-600 dark:bg-gray-800 dark:text-gray-300')}>
        <Trash2 size={13} />
      </button>
    </div>
  )
}

function StatusPill({ debt }: { debt: Debt }) {
  const { label, cls } = STATUS_STYLE[debt.status]
  return <span className={cn('inline-block rounded-full px-3 py-1 text-xs font-semibold', cls)}>{label}</span>
}

function PartyLink({ debt }: { debt: Debt }) {
  return (
    <Link to={`/debts/${debt.id}`} title="كشف الحساب"
      className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
      {debt.party_name}
    </Link>
  )
}

function Amount({ debt }: { debt: Debt }) {
  return (
    <div>
      <p className="font-bold text-gray-900 dark:text-white">{fmtCurrency(debt.remaining)}</p>
      {debt.paid > 0 && (
        <p className="text-xs text-gray-400">من {fmtCurrency(debt.amount)}</p>
      )}
    </div>
  )
}

export function DebtSection({ direction, debts, total, onAdd, ...actions }: DebtSectionProps) {
  const text = DIRECTION_TEXT[direction]
  const cell = 'px-3 py-2.5 text-right'

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-emerald-900 px-4 py-3">
        <h2 className="text-base font-bold text-white">{text.title}</h2>
        <button onClick={onAdd}
          className="flex h-9 items-center gap-1 rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-white hover:bg-emerald-600">
          <Plus size={15} /> {text.add}
        </button>
      </header>

      {debts.length === 0 && <p className="py-8 text-center text-sm text-gray-400">لا توجد بيانات</p>}

      {debts.length > 0 && (
        <>
          {/* Desktop / Tablet */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  {['#', text.party, 'البيان', 'المبلغ', 'تاريخ الاستحقاق', 'الحالة', 'إجراءات'].map(h => (
                    <th key={h} className={cell}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-800 dark:text-gray-300">
                {debts.map((d, i) => (
                  <tr key={d.id}>
                    <td className={cell}>{i + 1}</td>
                    <td className={cell}><PartyLink debt={d} /></td>
                    <td className={cell}>{d.notes ?? '—'}</td>
                    <td className={cell}><Amount debt={d} /></td>
                    <td className={cell}>{d.due_date ?? '—'}</td>
                    <td className={cell}><StatusPill debt={d} /></td>
                    <td className={cell}><RowActions debt={d} {...actions} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile */}
          <ul className="divide-y divide-gray-100 dark:divide-gray-800 md:hidden">
            {debts.map(d => (
              <li key={d.id} className="space-y-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <PartyLink debt={d} />
                  <StatusPill debt={d} />
                </div>
                {d.notes && <p className="text-sm text-gray-600 dark:text-gray-400">{d.notes}</p>}
                <Amount debt={d} />
                <p className="text-xs text-gray-500">
                  {d.due_date ?? 'بدون تاريخ'}
                </p>
                <RowActions debt={d} {...actions} />
              </li>
            ))}
          </ul>
        </>
      )}

      <footer className={cn('px-4 py-3 text-sm font-bold', direction === 'receivable'
        ? 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300'
        : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300')}>
        {text.total}: {fmtCurrency(total)}
      </footer>
    </section>
  )
}
