// src/pages/debts/DebtStatementPage.tsx
import { ArrowRight, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useDebtStatement } from '@/hooks/useDebts'
import { cn } from '@/lib/cn'
import { fmtCurrency } from '@/lib/fmt'
import { friendlyDbError } from '@/lib/errors'
import { printStatement } from './printStatement'
import { balanceText, lineLabel } from './statementText'

export function DebtStatementPage() {
  const { id = '' } = useParams()
  const { data: statement, isLoading, error } = useDebtStatement(id)

  if (isLoading) return <p className="py-12 text-center text-sm text-gray-400">جاري التحميل...</p>
  if (error) return <p className="py-12 text-center text-sm text-red-600">{friendlyDbError(error)}</p>
  if (!statement) return (
    <p className="py-12 text-center text-sm text-gray-400">
      الحساب غير موجود — <Link to="/debts" className="text-blue-600">رجوع</Link>
    </p>
  )

  const cards = [
    { label: 'المتبقي ليا',  value: fmtCurrency(statement.receivable) },
    { label: 'المتبقي عليا', value: fmtCurrency(statement.payable) },
    { label: 'الصافي',       value: balanceText(statement.net) },
  ]
  const cell = 'px-3 py-2.5 text-right'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/debts" aria-label="رجوع"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 dark:border-gray-700">
            <ArrowRight size={16} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{statement.party}</h1>
            <p className="text-xs text-gray-500">كشف حساب وتاريخ الدفعات</p>
          </div>
        </div>
        <button onClick={() => printStatement(statement)}
          className="flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800">
          <Printer size={15} /> طباعة
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map(c => (
          <div key={c.label} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
            <tr>
              {['التاريخ', 'الحركة', 'البيان', 'المبلغ', 'الرصيد'].map(h => <th key={h} className={cell}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-800 dark:text-gray-300">
            {statement.lines.map(l => (
              <tr key={l.id}>
                <td className={cn(cell, 'whitespace-nowrap')}>{l.date}</td>
                <td className={cn(cell, 'whitespace-nowrap font-semibold',
                  l.kind === 'payment' && 'text-green-700 dark:text-green-400')}>{lineLabel(l)}</td>
                <td className={cell}>{l.notes || '—'}</td>
                <td className={cn(cell, 'whitespace-nowrap')}>{fmtCurrency(l.amount)}</td>
                <td className={cn(cell, 'whitespace-nowrap font-bold')}>{balanceText(l.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
