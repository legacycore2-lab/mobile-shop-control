// src/pages/payments/LedgerPage.tsx
import { KpiBody } from '@/components/shared/KpiBody'
import { useState, useMemo, useEffect } from 'react'
import { Search, TrendingDown, TrendingUp, Users, Truck, DollarSign, CreditCard, ExternalLink, Banknote } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useSupplierLedger, useCustomerLedger } from '@/hooks/usePayments'
import { AddPaymentModal } from './AddPaymentModal'
import { QuickPaySupplierModal } from './components/QuickPaySupplierModal'
import { useAuth } from '@/lib/auth'
import { useQueryClient } from '@tanstack/react-query'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import type { SupplierLedger, CustomerLedger } from '@/types/database'
import { NoAccess } from '@/components/shared/NoAccess'
import { useNumberVisibility } from '@/hooks/usePermissions'

const METHOD_LABELS: Record<string, string> = {
  cash: 'نقدي', bank_transfer: 'تحويل بنكي', check: 'شيك', other: 'أخرى',
}



function SupplierLedgerTable({ search }: { search: string }) {
  const { data: ledger = [], isLoading } = useSupplierLedger()
  const navigate = useNavigate()
  const [quickPay, setQuickPay] = useState<{ id: string; name: string; balance: number } | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return ledger.filter(s => !q || s.supplier_name.toLowerCase().includes(q))
  }, [ledger, search])

  if (isLoading) return (
    <div className="py-12 text-center text-muted text-sm">جاري التحميل...</div>
  )

  if (filtered.length === 0) return (
    <div className="py-12 text-center text-muted text-sm">لا توجد موردين</div>
  )

  const table = (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-2 border-b border-line">
            {['المورد', 'رصيد افتتاحي', 'إجمالي الفواتير', 'إجمالي المدفوع', 'الرصيد المتبقي', ''].map(h => (
              <th key={h} className="px-4 py-3 text-right text-xs font-bold text-muted uppercase tracking-wider whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {filtered.map(s => (
            <tr key={s.supplier_id}
              className="bg-surface hover:bg-surface-2 cursor-pointer transition-colors"
              onClick={() => navigate(`/ledger/supplier/${s.supplier_id}`)}>
              <td className="px-4 py-3">
                <div>
                  <p className="font-semibold text-fg">{s.supplier_name}</p>
                  {s.supplier_phone && <p className="text-xs text-muted">{s.supplier_phone}</p>}
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-muted">{fmt(s.opening_balance)} ج</td>
              <td className="px-4 py-3 text-sm font-medium text-danger">{fmt(s.total_invoiced)} ج</td>
              <td className="px-4 py-3 text-sm font-medium text-success">{fmt(s.total_paid)} ج</td>
              <td className="px-4 py-3">
                <span className={cn(
                  'inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-bold',
                  s.balance > 0
                    ? 'bg-danger/10 text-danger'
                    : s.balance < 0
                    ? 'bg-accent/10 text-accent'
                    : 'bg-success/10 text-success'
                )}>
                  {fmt(Math.abs(s.balance))} ج
                  {s.balance > 0 ? ' (مديونية)' : s.balance < 0 ? ' (رصيد دائن)' : ' (مسدد)'}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                  {s.balance > 0 && (
                    <button
                      onClick={() => setQuickPay({ id: s.supplier_id, name: s.supplier_name, balance: s.balance })}
                      className="flex items-center gap-1 h-7 px-2.5 rounded-lg bg-accent hover:bg-accent/90 text-on-accent text-xs font-semibold transition-colors"
                    >
                      <Banknote size={12} /> دفع
                    </button>
                  )}
                  <ExternalLink size={14} className="text-muted" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <>
      {table}
      {quickPay && (
        <QuickPaySupplierModal
          supplierId={quickPay.id}
          supplierName={quickPay.name}
          totalBalance={quickPay.balance}
          onClose={() => setQuickPay(null)}
        />
      )}
    </>
  )
}

// ── Customer Ledger Table ─────────────────────────────────────────────────────

function CustomerLedgerTable({ search }: { search: string }) {
  const { data: ledger = [], isLoading } = useCustomerLedger()
  const navigate = useNavigate()

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return ledger.filter(c => !q || c.customer_name.toLowerCase().includes(q))
  }, [ledger, search])

  if (isLoading) return (
    <div className="py-12 text-center text-muted text-sm">جاري التحميل...</div>
  )

  if (filtered.length === 0) return (
    <div className="py-12 text-center text-muted text-sm">لا توجد عملاء</div>
  )

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-2 border-b border-line">
            {['العميل', 'رصيد افتتاحي', 'إجمالي المبيعات', 'إجمالي المدفوع', 'الرصيد المتبقي', ''].map(h => (
              <th key={h} className="px-4 py-3 text-right text-xs font-bold text-muted uppercase tracking-wider whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {filtered.map(c => (
            <tr key={c.customer_id}
              className="bg-surface hover:bg-surface-2 cursor-pointer transition-colors"
              onClick={() => navigate(`/ledger/customer/${c.customer_id}`)}>
              <td className="px-4 py-3">
                <div>
                  <p className="font-semibold text-fg">{c.customer_name}</p>
                  {c.customer_phone && <p className="text-xs text-muted">{c.customer_phone}</p>}
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-muted">{fmt(c.opening_balance)} ج</td>
              <td className="px-4 py-3 text-sm font-medium text-accent">{fmt(c.total_invoiced)} ج</td>
              <td className="px-4 py-3 text-sm font-medium text-success">{fmt(c.total_paid)} ج</td>
              <td className="px-4 py-3">
                <span className={cn(
                  'inline-flex items-center px-2.5 py-1 rounded-lg text-sm font-bold',
                  c.balance > 0
                    ? 'bg-accent-2/10 text-accent-2-ink'
                    : c.balance < 0
                    ? 'bg-accent/10 text-accent'
                    : 'bg-success/10 text-success'
                )}>
                  {fmt(Math.abs(c.balance))} ج
                  {c.balance > 0 ? ' (مديونية)' : c.balance < 0 ? ' (رصيد دائن)' : ' (مسدد)'}
                </span>
              </td>
              <td className="px-4 py-3 text-muted">
                <ExternalLink size={14} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

function LedgerPageContent() {
  const [tab,    setTab]    = useState<'suppliers' | 'customers'>('suppliers')
  const [search, setSearch] = useState('')

  const { data: supplierLedger = [] } = useSupplierLedger()
  const { data: customerLedger = [] } = useCustomerLedger()

  const supplierDebt  = supplierLedger.filter(s => s.balance > 0).reduce((s, r) => s + Number(r.balance), 0)
  const customerDebt  = customerLedger.filter(c => c.balance > 0).reduce((s, r) => s + Number(r.balance), 0)
  const suppliersOwed = supplierLedger.filter(s => s.balance > 0).length
  const customersOwed = customerLedger.filter(c => c.balance > 0).length

  return (
    <div className="space-y-6" dir="rtl">

      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-fg">الحسابات والمديونيات</h1>
        <p className="text-sm text-muted mt-0.5">كشف حساب الموردين والعملاء</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'مديونية الموردين', value: supplierDebt, sub: `${suppliersOwed} مورد بمديونية`, icon: TrendingDown, color: 'red' },
          { label: 'مديونية العملاء',  value: customerDebt, sub: `${customersOwed} عميل بمديونية`,  icon: TrendingUp,   color: 'amber' },
          { label: 'إجمالي الموردين',  value: supplierLedger.length, sub: 'مورد مسجل', icon: Truck,   color: 'blue', isCount: true },
          { label: 'إجمالي العملاء',   value: customerLedger.length, sub: 'عميل مسجل',  icon: Users,  color: 'purple', isCount: true },
        ].map(({ label, value, sub, icon, color, isCount }) => {
          const C: Record<string, string> = {
            red:    'bg-danger/10 text-danger border-danger/30',
            amber:  'bg-accent-2/10 text-accent-2-ink border-accent-2/30',
            blue:   'bg-accent/10 text-accent border-accent/30',
            purple: 'bg-accent/10 text-accent border-accent/30',
          }
          return (
            <div key={label} className="bg-surface border border-line rounded-xl p-4">
              <KpiBody label={label} value={isCount ? value : `${fmt(value)} ج`} sub={sub} icon={icon} iconBox={cn('border', C[color])} />
            </div>
          )
        })}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex gap-1 bg-surface-2 rounded-lg p-1">
          {([
            ['suppliers', 'الموردين',  Truck ],
            ['customers', 'العملاء',   Users ],
          ] as const).map(([v, l, Icon]) => (
            <button key={v} onClick={() => { setTab(v); setSearch('') }}
              className={cn(
                'flex items-center gap-2 h-8 px-4 text-sm font-medium rounded-md transition-all',
                tab === v
                  ? 'bg-surface text-fg shadow-sm'
                  : 'text-muted hover:text-fg'
              )}>
              <Icon size={14} /> {l}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-0 sm:max-w-xs">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={tab === 'suppliers' ? 'بحث في الموردين...' : 'بحث في العملاء...'}
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
        </div>
      </div>

      {/* Ledger table */}
      {tab === 'suppliers'
        ? <SupplierLedgerTable search={search} />
        : <CustomerLedgerTable search={search} />
      }

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-muted pt-2 border-t border-line">
        <span>اضغط على أي صف لعرض سجل المدفوعات</span>
        <span className="flex items-center gap-1"><CreditCard size={12} /> المدفوعات المسجلة قابلة للحذف</span>
        <span className="flex items-center gap-1"><DollarSign size={12} /> لإضافة دفعة — افتح تفاصيل الفاتورة من المشتريات أو نقطة البيع</span>
      </div>
    </div>
  )
}

export function LedgerPage() {
  const vis = useNumberVisibility()
  return vis.balances ? <LedgerPageContent /> : <NoAccess />
}
