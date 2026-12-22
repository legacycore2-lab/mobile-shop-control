// src/pages/reports/tabs/ProfitTab.tsx
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { Badge } from '@/components/ui/Badge'
import { KpiCard } from '../components/ReportWidgets'
import { TrendingUp, DollarSign, Package, Award, Receipt } from 'lucide-react'
import type { DeviceSalesSummary, ReportSummary } from '@/services/reports.service'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProfitTabContent(props: Record<string, any>) {
  const { sales = [], summary, saleLoad, sumLoad } = props as {
    sales:    DeviceSalesSummary[]
    summary?: ReportSummary
    saleLoad: boolean
    sumLoad:  boolean
  }

  // حساب إجماليات من بيانات المبيعات
  const totalUnits  = sales.reduce((s, r) => s + r.total_units,   0)
  const totalCost   = sales.reduce((s, r) => s + r.total_cost,    0)
  const totalRev    = sales.reduce((s, r) => s + r.total_revenue, 0)
  const grossProfit = sales.reduce((s, r) => s + r.profit,        0)
  const grossMargin = totalCost > 0 ? (grossProfit / totalCost) * 100 : 0

  // من السمري
  const totalExpenses = summary?.totalExpenses ?? 0
  const netProfit     = summary?.netProfit     ?? (grossProfit - totalExpenses)
  const netMargin     = summary?.netMargin     ?? (totalRev > 0 ? (netProfit / totalRev) * 100 : 0)

  const top3   = [...sales].sort((a, b) => b.profit - a.profit).slice(0, 3)
  const worst3 = [...sales].sort((a, b) => a.profit - b.profit).slice(0, 3)

  return (
    <div className="space-y-5">

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="إجمالي الوحدات المباعة" value={totalUnits}            icon={Package}    color="blue"  />
        <KpiCard label="إجمالي التكلفة"          value={`${fmt(totalCost)} ج`}   icon={DollarSign} color="purple" />
        <KpiCard label="إجمالي المصروفات"       value={`${fmt(totalExpenses)} ج`} icon={Receipt}    color="red"   />
        <KpiCard
          label="صافي الربح"
          value={`${fmt(netProfit)} ج`}
          sub={`هامش صافي ${netMargin.toFixed(1)}%`}
          icon={Award}
          color={netProfit >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* مربحية تفصيلية */}
      {!saleLoad && !sumLoad && (
        <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-xs font-bold text-muted uppercase tracking-widest mb-4">تحليل الربحية</p>
          <div className="space-y-3">
            {/* إيرادات */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-fg">إجمالي الإيرادات</span>
                <span className="text-success font-bold">{fmt(totalRev)} ج</span>
              </div>
              <div className="h-3 bg-surface-2 rounded-full"><div className="h-full bg-success rounded-full w-full" /></div>
            </div>
            {/* تكلفة */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-fg">تكلفة البضاعة المباعة</span>
                <span className="text-accent font-bold">− {fmt(totalCost)} ج</span>
              </div>
              <div className="h-3 bg-surface-2 rounded-full overflow-hidden">
                <div className="h-full bg-accent rounded-full" style={{ width: totalRev > 0 ? `${(totalCost / totalRev) * 100}%` : '0%' }} />
              </div>
            </div>
            {/* ربح إجمالي */}
            <div className="flex justify-between text-xs text-muted pr-1">
              <span>الربح الإجمالي</span>
              <span className={grossProfit >= 0 ? 'text-success font-semibold' : 'text-danger font-semibold'}>
                {fmt(grossProfit)} ج ({grossMargin.toFixed(1)}%)
              </span>
            </div>
            {/* مصروفات */}
            {totalExpenses > 0 && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-fg">إجمالي المصروفات</span>
                  <span className="text-danger font-bold">− {fmt(totalExpenses)} ج</span>
                </div>
                <div className="h-3 bg-surface-2 rounded-full overflow-hidden">
                  <div className="h-full bg-danger rounded-full" style={{ width: totalRev > 0 ? `${(totalExpenses / totalRev) * 100}%` : '0%' }} />
                </div>
              </div>
            )}
            {/* صافي الربح */}
            <div className={cn(
              'rounded-xl border p-3 flex items-center justify-between mt-1',
              netProfit >= 0
                ? 'bg-success/10 border-success/30'
                : 'bg-danger/10 border-danger/30',
            )}>
              <span className={cn('text-sm font-bold', netProfit >= 0 ? 'text-success' : 'text-danger')}>
                {netProfit >= 0 ? 'صافي الربح النهائي' : 'صافي الخسارة'}
              </span>
              <span className="text-lg font-bold text-fg">{fmt(Math.abs(netProfit))} ج</span>
            </div>
          </div>
        </div>
      )}

      {/* Highlights */}
      {sales.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface border border-line rounded-xl p-5">
            <p className="text-sm font-bold text-success mb-3 flex items-center gap-2">
              <Award size={14} /> الأعلى ربحاً
            </p>
            <div className="space-y-2">
              {top3.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      'w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-on-accent',
                      i === 0 ? 'bg-accent-2 text-on-accent-2' : i === 1 ? 'bg-muted' : 'bg-accent-2/60 text-on-accent-2',
                    )}>{i + 1}</span>
                    <div>
                      <p className="text-sm font-semibold text-fg">{r.brand_name} {r.model_name}</p>
                      <p className="text-xs text-muted">{r.total_units} وحدة</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-success">{fmt(r.profit)} ج</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-5">
            <p className="text-sm font-bold text-danger mb-3 flex items-center gap-2">
              <TrendingUp size={14} className="rotate-180" /> الأقل ربحاً
            </p>
            <div className="space-y-2">
              {worst3.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0">
                  <div>
                    <p className="text-sm font-semibold text-fg">{r.brand_name} {r.model_name}</p>
                    <p className="text-xs text-muted">{r.total_units} وحدة</p>
                  </div>
                  <p className={cn('text-sm font-bold', r.profit >= 0 ? 'text-accent-2-ink' : 'text-danger')}>
                    {fmt(r.profit)} ج
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* جدول تفصيلي */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <h3 className="text-sm font-bold text-fg">تفاصيل الربحية حسب الموديل</h3>
          <span className="text-xs text-muted">{sales.length} موديل</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-line">
                {['#', 'الماركة', 'الموديل', 'وحدات', 'تكلفة الوحدة', 'سعر البيع', 'ربح الوحدة', 'إجمالي الربح', 'هامش %'].map(h => (
                  <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {saleLoad ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
              ) : sales.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-muted">لا توجد مبيعات في هذه الفترة</td></tr>
              ) : sales.map((r, i) => {
                  const unitCost = r.total_units > 0 ? r.total_cost    / r.total_units : 0
                  const unitRev  = r.total_units > 0 ? r.total_revenue / r.total_units : 0
                  const unitPft  = unitRev - unitCost
                  return (
                    <tr key={i} className="hover:bg-surface-2">
                      <td className="px-3 py-2.5 text-xs text-muted">{i + 1}</td>
                      <td className="px-3 py-2.5 font-semibold text-fg">{r.brand_name}</td>
                      <td className="px-3 py-2.5 text-fg">{r.model_name}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">{r.total_units}</td>
                      <td className="px-3 py-2.5 text-danger">{fmt(unitCost)} ج</td>
                      <td className="px-3 py-2.5 text-success">{fmt(unitRev)} ج</td>
                      <td className={cn('px-3 py-2.5 font-semibold', unitPft >= 0 ? 'text-success' : 'text-danger')}>
                        {fmt(unitPft)} ج
                      </td>
                      <td className={cn('px-3 py-2.5 font-bold', r.profit >= 0 ? 'text-success' : 'text-danger')}>
                        {fmt(r.profit)} ج
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <Badge variant={r.margin_pct >= 20 ? 'success' : r.margin_pct >= 10 ? 'warning' : 'danger'}>
                          {r.margin_pct}%
                        </Badge>
                      </td>
                    </tr>
                  )
                })
              }
            </tbody>
            {sales.length > 0 && (
              <tfoot>
                <tr className="bg-accent/10 border-t-2 border-accent/30">
                  <td colSpan={3} className="px-3 py-2.5 text-xs font-bold text-accent">الربح الإجمالي</td>
                  <td className="px-3 py-2.5 text-center font-bold text-fg">{totalUnits}</td>
                  <td colSpan={3} />
                  <td className={cn('px-3 py-2.5 font-bold', grossProfit >= 0 ? 'text-success' : 'text-danger')}>
                    {fmt(grossProfit)} ج
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Badge variant={grossMargin >= 20 ? 'success' : grossMargin >= 10 ? 'warning' : 'danger'}>
                      {grossMargin.toFixed(1)}%
                    </Badge>
                  </td>
                </tr>
                {totalExpenses > 0 && (
                  <tr className="bg-danger/10 border-t border-danger/30">
                    <td colSpan={7} className="px-3 py-2 text-xs font-semibold text-danger">مطروحاً: إجمالي المصروفات</td>
                    <td className="px-3 py-2 font-bold text-danger">− {fmt(totalExpenses)} ج</td>
                    <td />
                  </tr>
                )}
                <tr className={cn(
                  'border-t-2',
                  netProfit >= 0 ? 'bg-success/10 border-success/30' : 'bg-danger/10 border-danger/30',
                )}>
                  <td colSpan={7} className={cn('px-3 py-2.5 text-sm font-bold', netProfit >= 0 ? 'text-success' : 'text-danger')}>
                    صافي الربح النهائي
                  </td>
                  <td className={cn('px-3 py-2.5 text-base font-bold', netProfit >= 0 ? 'text-success' : 'text-danger')}>
                    {fmt(netProfit)} ج
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Badge variant={netMargin >= 15 ? 'success' : netMargin >= 5 ? 'warning' : 'danger'}>
                      {netMargin.toFixed(1)}%
                    </Badge>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  )
}
