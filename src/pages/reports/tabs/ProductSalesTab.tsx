// src/pages/reports/tabs/ProductSalesTab.tsx
// مبيعات المنتجات (إكسسوارات وقطع غيار) حسب الصنف
import { useMemo } from 'react'
import { DollarSign, Package, TrendingUp, Layers } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { KpiCard } from '../components/ReportWidgets'
import { useProfitability } from '@/hooks/useProfitability'
import { profitabilityService } from '@/services/profitability.service'

interface Props {
  from?: string
  to?:   string
}

export function ProductSalesTabContent({ from, to }: Props) {
  const { data: allRows = [], isLoading, isError } = useProfitability(from, to)

  const rows = useMemo(
    () => profitabilityService.select(allRows, 'product').sort((a, b) => b.units - a.units),
    [allRows],
  )
  const totals = useMemo(() => profitabilityService.totals(rows), [rows])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="أصناف مباعة"          value={fmt(rows.length)}           icon={Layers}     color="blue"  />
        <KpiCard label="إجمالي الوحدات"        value={fmt(totals.units)}          icon={Package}    color="teal"  />
        <KpiCard label="إجمالي الإيرادات"      value={`${fmt(totals.revenue)} ج`} icon={DollarSign} color="green" />
        <KpiCard label="صافي الربح"            value={`${fmt(totals.profit)} ج`}  icon={TrendingUp} color={totals.profit >= 0 ? 'green' : 'red'} />
      </div>

      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <h3 className="text-sm font-bold text-fg">مبيعات المنتجات حسب الصنف</h3>
          <span className="text-xs text-muted">{rows.length} صنف</span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <p className="text-center text-sm text-danger py-10">تعذّر تحميل التقرير، حاول تاني</p>
        ) : rows.length === 0 ? (
          <p className="text-center text-sm text-muted py-10">مفيش مبيعات منتجات مؤكدة في الفترة دي</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-2 border-b border-line">
                  {['#', 'الصنف', 'التصنيف', 'وحدات', 'سعر البيع للوحدة', 'إجمالي التكلفة', 'إجمالي الإيرادات', 'صافي الربح', 'هامش %'].map(h => (
                    <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r, i) => (
                  <tr key={r.key} className="hover:bg-surface-2">
                    <td className="px-3 py-2.5 text-xs text-muted">{i + 1}</td>
                    <td dir="auto" className="px-3 py-2.5 font-semibold text-fg">{r.name}</td>
                    <td dir="auto" className="px-3 py-2.5 text-muted">{r.subtitle}</td>
                    <td className="px-3 py-2.5 font-bold text-accent">{fmt(r.units)}</td>
                    <td className="px-3 py-2.5 text-fg">{fmt(r.units > 0 ? r.revenue / r.units : 0)} ج</td>
                    <td className="px-3 py-2.5 text-danger">{fmt(r.cost)} ج</td>
                    <td className="px-3 py-2.5 text-success">{fmt(r.revenue)} ج</td>
                    <td className={cn('px-3 py-2.5 font-bold', r.profit >= 0 ? 'text-success' : 'text-danger')}>
                      {fmt(r.profit)} ج
                    </td>
                    <td className="px-3 py-2.5 text-fg">{r.margin_pct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-accent/10 border-t-2 border-accent/30 font-bold">
                  <td colSpan={3} className="px-3 py-2.5 text-xs text-accent">الإجمالي</td>
                  <td className="px-3 py-2.5 text-fg">{fmt(totals.units)}</td>
                  <td className="px-3 py-2.5 text-fg">{fmt(totals.units > 0 ? totals.revenue / totals.units : 0)} ج</td>
                  <td className="px-3 py-2.5 text-danger">{fmt(totals.cost)} ج</td>
                  <td className="px-3 py-2.5 text-success">{fmt(totals.revenue)} ج</td>
                  <td className="px-3 py-2.5 text-success">{fmt(totals.profit)} ج</td>
                  <td className="px-3 py-2.5">{totals.margin_pct.toFixed(1)}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-muted leading-relaxed">
        الإيراد بعد الخصم ومتوزع على بنود الفاتورة بنسبة سعر كل بند. الفواتير المؤكدة بس هي اللي بتتحسب.
      </p>
    </div>
  )
}
