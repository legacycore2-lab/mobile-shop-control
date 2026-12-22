// src/pages/reports/tabs/BrandsTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo } from 'react'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { Badge } from '@/components/ui/Badge'
import { KpiCard, BarChart } from '../components/ReportWidgets'
import { reportAggregates } from '@/services/reports.service'
import { Smartphone, TrendingUp, DollarSign, Award, Package } from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function BrandsTabContent(props: Record<string, any>) {
  const { sales = [], stock = [], saleLoad, stckLoad } = props

  const brandSales = useMemo(() => reportAggregates.salesByBrand(sales), [sales])
  const brandStock = useMemo(() => reportAggregates.stockByBrand(stock), [stock])

  const totalUnitsSold  = brandSales.reduce((s: number, r: any) => s + Number(r.units),   0)
  const totalRevenue    = brandSales.reduce((s: number, r: any) => s + Number(r.revenue),  0)
  const totalProfit     = brandSales.reduce((s: number, r: any) => s + Number(r.profit),   0)
  const totalStockUnits = brandStock.reduce((s: number, r: any) => s + Number(r.count),    0)

  const loading = saleLoad || stckLoad

  return (
    <div className="space-y-5">

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="عدد البراندات (مبيعات)" value={brandSales.length}          icon={Award}      color="purple" />
        <KpiCard label="إجمالي الوحدات المباعة"  value={totalUnitsSold}             icon={Smartphone} color="blue"   />
        <KpiCard label="إجمالي الإيرادات"        value={`${fmt(totalRevenue)} ج`}  icon={DollarSign} color="green"  />
        <KpiCard label="صافي الربح الكلي"        value={`${fmt(totalProfit)} ج`}   icon={TrendingUp} color="green"  />
      </div>

      {/* Bar Chart مبيعات */}
      {brandSales.length > 0 && (
        <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-sm font-bold text-fg mb-4 flex items-center gap-2">
            <Smartphone size={14} className="text-accent" /> الوحدات المباعة حسب البراند
          </p>
          <BarChart
            data={brandSales.map(b => ({ label: b.brand, value: b.units }))}
            valueKey="value"
            labelKey="label"
            color="blue"
            height={160}
          />
        </div>
      )}

      {/* جداول جنب بعض */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* مبيعات البراندات */}
        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h3 className="text-sm font-bold text-fg">أداء البراندات — المبيعات</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-2 border-b border-line">
                  {['#', 'البراند', 'وحدات', 'إيرادات', 'ربح', 'حصة %'].map(h => (
                    <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                ) : brandSales.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">لا توجد بيانات</td></tr>
                ) : brandSales.map((b, i) => {
                  const share = totalUnitsSold > 0 ? ((b.units / totalUnitsSold) * 100).toFixed(1) : '0'
                  const margin = b.cost > 0 ? ((b.profit / b.cost) * 100).toFixed(1) : '0'
                  return (
                    <tr key={i} className="hover:bg-surface-2">
                      <td className="px-3 py-2.5 text-xs text-muted">{i + 1}</td>
                      <td className="px-3 py-2.5 font-bold text-fg">{b.brand}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">{b.units}</td>
                      <td className="px-3 py-2.5 text-success font-semibold">{fmt(b.revenue)} ج</td>
                      <td className={cn('px-3 py-2.5 font-bold', b.profit >= 0 ? 'text-success' : 'text-danger')}>
                        {fmt(b.profit)} ج
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-xs text-muted w-8 text-left">{share}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              {brandSales.length > 0 && (
                <tfoot>
                  <tr className="bg-accent/10 border-t-2 border-accent/30">
                    <td colSpan={2} className="px-3 py-2.5 text-xs font-bold text-accent">الإجمالي</td>
                    <td className="px-3 py-2.5 text-center font-bold text-fg">{totalUnitsSold}</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(totalRevenue)} ج</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(totalProfit)} ج</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* مخزون البراندات */}
        <div className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h3 className="text-sm font-bold text-fg">البراندات — المخزون الحالي</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-2 border-b border-line">
                  {['#', 'البراند', 'وحدات', 'قيمة التكلفة', 'قيمة البيع', 'حصة %'].map(h => (
                    <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                ) : brandStock.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">المخزون فارغ</td></tr>
                ) : brandStock.map((b, i) => {
                  const share = totalStockUnits > 0 ? ((b.count / totalStockUnits) * 100).toFixed(1) : '0'
                  return (
                    <tr key={i} className="hover:bg-surface-2">
                      <td className="px-3 py-2.5 text-xs text-muted">{i + 1}</td>
                      <td className="px-3 py-2.5 font-bold text-fg">{b.brand}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">{b.count}</td>
                      <td className="px-3 py-2.5 text-danger">{fmt(b.cost_value)} ج</td>
                      <td className="px-3 py-2.5 text-success font-semibold">{fmt(b.sell_value)} ج</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                            <div className="h-full bg-accent rounded-full" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-xs text-muted w-8 text-left">{share}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              {brandStock.length > 0 && (
                <tfoot>
                  <tr className="bg-accent/10 border-t-2 border-accent/30">
                    <td colSpan={2} className="px-3 py-2.5 text-xs font-bold text-accent">الإجمالي</td>
                    <td className="px-3 py-2.5 text-center font-bold text-fg">{totalStockUnits}</td>
                    <td className="px-3 py-2.5 font-bold text-danger">{fmt(brandStock.reduce((s, b) => s + b.cost_value, 0))} ج</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(brandStock.reduce((s, b) => s + b.sell_value, 0))} ج</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
