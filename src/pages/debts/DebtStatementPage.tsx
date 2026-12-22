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

  if (isLoading) return <p className="py-12 text-center text-sm text-muted">جاري التحميل...</p>
  if (error) return <p className="py-12 text-center text-sm text-danger">{friendlyDbError(error)}</p>
  if (!statement) return (
    <p className="py-12 text-center text-sm text-muted">
      الحساب غير موجود — <Link to="/debts" className="text-accent">رجوع</Link>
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
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted">
            <ArrowRight size={16} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-fg">{statement.party}</h1>
            <p className="text-xs text-muted">كشف حساب وتاريخ الدفعات</p>
          </div>
        </div>
        <button onClick={() => printStatement(statement)}
          className="flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent/90">
          <Printer size={15} /> طباعة
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map(c => (
          <div key={c.label} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-xs text-muted">{c.label}</p>
            <p className="mt-1 text-xl font-bold text-fg">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-xs text-muted">
            <tr>
              {['التاريخ', 'الحركة', 'البيان', 'المبلغ', 'الرصيد'].map(h => <th key={h} className={cell}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-fg">
            {statement.lines.map(l => (
              <tr key={l.id}>
                <td className={cn(cell, 'whitespace-nowrap')}>{l.date}</td>
                <td className={cn(cell, 'whitespace-nowrap font-semibold',
                  l.kind === 'payment' && 'text-success')}>{lineLabel(l)}</td>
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
