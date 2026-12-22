// src/pages/reports/tabs/OverviewTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cn } from '@/lib/cn'
import { formatDayMonth } from '@/lib/dateKey'
import { fmt, fmtWhole } from '@/lib/fmt'
import { KpiCard, BarChart } from '../components/ReportWidgets'
import { useProfitability } from '@/hooks/useProfitability'
import { profitabilityService } from '@/services/profitability.service'
import {
  Smartphone, Package, DollarSign, TrendingUp, BarChart2,
  AlertTriangle, Receipt, Layers,
} from 'lucide-react'

export function OverviewTabContent(props: Record<string, any>) {
  const {
    summary, sales, stock, activity, prodMovement = [],
    sumLoad, actLoad, filterFrom, filterTo,
  } = props

  const { data: soldRows = [] } = useProfitability(filterFrom || undefined, filterTo || undefined)
  const deviceTotals  = profitabilityService.totals(profitabilityService.select(soldRows, 'device'))
  const productRows   = profitabilityService.select(soldRows, 'product')
  const productTotals = profitabilityService.totals(productRows)
  const productStockUnits = (prodMovement as { current_stock: number }[]).reduce((t, r) => t + Number(r.current_stock), 0)
  const productStockValue = (prodMovement as { stock_value: number }[]).reduce((t, r) => t + Number(r.stock_value), 0)

  return (
    <>
      <div className="space-y-5">
        {sumLoad ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({length:10}).map((_,i)=><div key={i} className="h-24 bg-surface-2 rounded-xl animate-pulse"/>)}
          </div>
        ) : summary && (
          <>
            {/* Row 1 — Revenue & Cost */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiCard label="إجمالي الإيرادات"   value={`${fmt(summary.totalRevenue)} ج`}   icon={DollarSign}  color="green"  />
              <KpiCard label="تكلفة البضاعة المباعة"  value={`${fmt(summary.totalCostSold)} ج`}  icon={Package}     color="purple" />
              <KpiCard label="إجمالي المصروفات"   value={`${fmt(summary.totalExpenses ?? 0)} ج`} icon={Receipt}  color="red"    />
              <KpiCard
                label="صافي الربح"
                value={`${fmt(summary.netProfit ?? summary.totalProfit)} ج`}
                sub={`هامش صافي ${(summary.netMargin ?? 0).toFixed(1)}%`}
                icon={TrendingUp}
                color={(summary.netProfit ?? summary.totalProfit) >= 0 ? 'green' : 'red'}
              />
            </div>

            {/* Row 2 — Profit breakdown visual */}
            <div className="bg-surface border border-line rounded-xl p-5">
              <p className="text-xs font-bold text-muted uppercase tracking-widest mb-4">تفصيل الربحية</p>
              <div className="space-y-3">
                {/* Revenue bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-fg">الإيرادات</span>
                    <span className="text-success font-bold">{fmt(summary.totalRevenue)} ج</span>
                  </div>
                  <div className="h-3 bg-surface-2 rounded-full overflow-hidden">
                    <div className="h-full bg-success rounded-full w-full" />
                  </div>
                </div>
                {/* Cost bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-fg">التكلفة</span>
                    <span className="text-accent font-bold">− {fmt(summary.totalCostSold)} ج</span>
                  </div>
                  <div className="h-3 bg-surface-2 rounded-full overflow-hidden">
                    <div className="h-full bg-accent rounded-full" style={{ width: summary.totalRevenue > 0 ? `${(summary.totalCostSold / summary.totalRevenue) * 100}%` : '0%' }} />
                  </div>
                </div>
                {/* Expenses bar */}
                {(summary.totalExpenses ?? 0) > 0 && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-fg">المصروفات</span>
                      <span className="text-danger font-bold">− {fmt(summary.totalExpenses)} ج</span>
                    </div>
                    <div className="h-3 bg-surface-2 rounded-full overflow-hidden">
                      <div className="h-full bg-danger rounded-full" style={{ width: summary.totalRevenue > 0 ? `${(summary.totalExpenses / summary.totalRevenue) * 100}%` : '0%' }} />
                    </div>
                  </div>
                )}
                {/* Net profit result */}
                <div className={cn(
                  'rounded-xl border p-3 flex items-center justify-between mt-2',
                  (summary.netProfit ?? summary.totalProfit) >= 0
                    ? 'bg-success/10 border-success/30'
                    : 'bg-danger/10 border-danger/30',
                )}>
                  <span className={cn('text-sm font-bold', (summary.netProfit ?? summary.totalProfit) >= 0 ? 'text-success' : 'text-danger')}>
                    صافي الربح النهائي
                  </span>
                  <span className="text-lg font-bold text-fg">
                    {fmt(Math.abs(summary.netProfit ?? summary.totalProfit))} ج
                  </span>
                </div>
              </div>
            </div>

            {/* Row 3 — Devices & Stock */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiCard label="هامش الربح الإجمالي"   value={`${(summary.avgMargin ?? 0).toFixed(1)}%`} icon={BarChart2}  color="blue"  />
              <KpiCard label="أجهزة مباعة"            value={fmt(summary.totalSoldDevices)}              icon={Smartphone} color="teal"  />
              <KpiCard label="في المخزون"             value={fmt(summary.stockDevices)}                  icon={Package}    color="blue"  />
              <KpiCard label="تنبيهات مخزون"          value={summary.lowStockCount}                      icon={AlertTriangle} color={summary.lowStockCount > 0 ? 'red' : 'green'} />
            </div>

            {/* Row 4 — Products sales */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiCard label="أصناف منتجات مباعة"   value={fmt(productRows.length)}              icon={Layers}     color="purple" />
              <KpiCard label="وحدات منتجات مباعة"    value={fmt(productTotals.units)}             icon={Package}    color="blue"   />
              <KpiCard label="إيراد المنتجات"        value={`${fmt(productTotals.revenue)} ج`}   icon={DollarSign} color="green"  />
              <KpiCard label="ربح المنتجات"          value={`${fmt(productTotals.profit)} ج`}
                sub={`هامش ${productTotals.margin_pct.toFixed(1)}%`}
                icon={TrendingUp} color={productTotals.profit >= 0 ? 'green' : 'red'} />
            </div>

            {/* Row 5 — Total stock */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiCard label="وحدات المنتجات في المخزون" value={fmt(productStockUnits)}                         icon={Package}    color="purple" />
              <KpiCard label="قيمة مخزون المنتجات"        value={`${fmtWhole(productStockValue)} ج`}                  icon={DollarSign} color="amber"  />
              <KpiCard label="قيمة مخزون الأجهزة"         value={`${fmtWhole(summary.stockCostValue)} ج`}             icon={Smartphone} color="blue"   />
              <KpiCard label="إجمالي قيمة المخزون"        value={`${fmtWhole(summary.stockCostValue + productStockValue)} ج`} icon={Layers} color="green" />
            </div>

            {/* Devices vs products */}
            <div className="bg-surface border border-line rounded-xl p-5">
              <p className="text-xs font-bold text-muted uppercase tracking-widest mb-4">الأجهزة مقابل المنتجات</p>
              <div className="space-y-3">
                {[
                  { label: 'الأجهزة',  totals: deviceTotals,  bar: 'bg-accent'   },
                  { label: 'المنتجات', totals: productTotals, bar: 'bg-accent' },
                ].map(({ label, totals, bar }) => {
                  const all   = deviceTotals.revenue + productTotals.revenue
                  const share = all > 0 ? (totals.revenue / all) * 100 : 0
                  return (
                    <div key={label}>
                      <div className="flex flex-wrap justify-between gap-x-3 text-xs mb-1">
                        <span className="font-semibold text-fg">{label} · {fmt(totals.units)} وحدة</span>
                        <span className="text-muted">
                          إيراد {fmt(totals.revenue)} ج · ربح {fmt(totals.profit)} ج · هامش {totals.margin_pct.toFixed(1)}% · حصة {share.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-3 bg-surface-2 rounded-full overflow-hidden">
                        <div className={cn('h-full rounded-full', bar)} style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Activity chart */}
            <div className="bg-surface border border-line rounded-xl p-4">
              <h3 className="text-sm font-bold text-fg mb-4">نشاط الأجهزة — آخر 30 يوم</h3>
              {actLoad ? <div className="h-36 bg-surface-2 rounded animate-pulse"/> : (
                <BarChart data={activity as unknown as ({[key:string]:unknown})[]} valueKey="devices_sold" labelKey="date" formatLabel={formatDayMonth} color="green" height={140}/>
              )}
            </div>
          </>
        )}
      </div>
    </>
  )
}
