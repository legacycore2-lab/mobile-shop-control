// src/pages/reports/tabs/CashierTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { Badge } from '@/components/ui/Badge'
import { KpiCard } from '../components/ReportWidgets'
import { Users, TrendingUp, DollarSign, Award, Smartphone, Package } from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function CashierTabContent(props: Record<string, any>) {
  const { cashierData = [], cashierLoad } = props

  const totalRevenue  = cashierData.reduce((s: number, c: any) => s + c.total_revenue,  0)
  const totalInvoices = cashierData.reduce((s: number, c: any) => s + c.invoice_count,  0)
  const totalDevices  = cashierData.reduce((s: number, c: any) => s + c.total_devices,  0)
  const topCashier    = cashierData[0]

  return (
    <div className="space-y-5">

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="عدد الكاشيرات"        value={cashierData.length}           icon={Users}      color="purple" />
        <KpiCard label="إجمالي الفواتير"       value={totalInvoices}                icon={TrendingUp} color="blue"   />
        <KpiCard label="إجمالي الإيرادات"      value={`${fmt(totalRevenue)} ج`}    icon={DollarSign} color="green"  />
        <KpiCard
          label="الأفضل أداءً"
          value={topCashier?.cashier_name ?? '—'}
          sub={topCashier ? `${fmt(topCashier.total_revenue)} ج` : undefined}
          icon={Award}
          color="amber"
        />
      </div>

      {/* جدول الأداء */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <h3 className="text-sm font-bold text-fg">أداء الكاشيرات التفصيلي</h3>
          <span className="text-xs text-muted">{cashierData.length} موظف</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-line">
                {['#', 'الموظف', 'فواتير', 'أجهزة', 'منتجات', 'إجمالي الإيرادات', 'متوسط الفاتورة', 'الحصة'].map(h => (
                  <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cashierLoad ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
              ) : cashierData.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted">لا توجد بيانات مبيعات</td></tr>
              ) : cashierData.map((c: any, i: number) => {
                const share = totalRevenue > 0 ? ((c.total_revenue / totalRevenue) * 100).toFixed(1) : '0'
                return (
                  <tr key={i} className={cn('hover:bg-surface-2', i === 0 && 'bg-accent-2/10')}>
                    <td className="px-3 py-2.5">
                      {i === 0
                        ? <span className="w-5 h-5 rounded-full bg-accent-2 text-on-accent-2 text-[10px] font-bold flex items-center justify-center">🥇</span>
                        : <span className="text-xs text-muted">{i + 1}</span>
                      }
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-accent/15 flex items-center justify-center">
                          <span className="text-xs font-bold text-accent">
                            {c.cashier_name.charAt(0)}
                          </span>
                        </div>
                        <span className="font-semibold text-fg">{c.cashier_name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-accent">{c.invoice_count}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="flex items-center gap-1 text-fg">
                        <Smartphone size={11} /> {c.total_devices}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="flex items-center gap-1 text-fg">
                        <Package size={11} /> {c.total_products}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(c.total_revenue)} ج</td>
                    <td className="px-3 py-2.5 text-muted">{fmt(c.avg_invoice)} ج</td>
                    <td className="px-3 py-2.5 min-w-[100px]">
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                          <div className="h-full bg-success rounded-full transition-all" style={{ width: `${share}%` }} />
                        </div>
                        <span className="text-xs text-muted w-8 text-left">{share}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            {cashierData.length > 0 && (
              <tfoot>
                <tr className="bg-accent/10 border-t-2 border-accent/30">
                  <td colSpan={2} className="px-3 py-2.5 text-xs font-bold text-accent">الإجمالي</td>
                  <td className="px-3 py-2.5 text-center font-bold text-fg">{totalInvoices}</td>
                  <td className="px-3 py-2.5 text-center font-bold text-fg">{totalDevices}</td>
                  <td className="px-3 py-2.5 text-center font-bold text-fg">
                    {cashierData.reduce((s: number, c: any) => s + c.total_products, 0)}
                  </td>
                  <td className="px-3 py-2.5 font-bold text-success">{fmt(totalRevenue)} ج</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Cards تفصيلية لكل موظف */}
      {cashierData.length > 0 && (
        <div>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">بطاقات الأداء</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cashierData.map((c: any, i: number) => {
              const share    = totalRevenue > 0 ? ((c.total_revenue / totalRevenue) * 100).toFixed(1) : '0'
              const isTop    = i === 0
              return (
                <div key={i} className={cn(
                  'bg-surface border rounded-xl p-4',
                  isTop ? 'border-accent-2/30' : 'border-line',
                )}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center',
                        isTop ? 'bg-accent-2/15' : 'bg-accent/15',
                      )}>
                        <span className={cn('text-sm font-bold', isTop ? 'text-accent-2-ink' : 'text-accent')}>
                          {c.cashier_name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-fg">{c.cashier_name}</p>
                        {isTop && <p className="text-[10px] text-accent-2-ink font-semibold">الأفضل أداءً ⭐</p>}
                      </div>
                    </div>
                    <Badge variant={isTop ? 'warning' : 'info'}>{share}%</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-surface-2 rounded-lg p-2">
                      <p className="text-lg font-bold text-accent">{c.invoice_count}</p>
                      <p className="text-[10px] text-muted">فاتورة</p>
                    </div>
                    <div className="bg-surface-2 rounded-lg p-2">
                      <p className="text-lg font-bold text-fg">{c.total_devices}</p>
                      <p className="text-[10px] text-muted">جهاز</p>
                    </div>
                    <div className="bg-surface-2 rounded-lg p-2">
                      <p className="text-lg font-bold text-fg">{c.total_products}</p>
                      <p className="text-[10px] text-muted">منتج</p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
                    <span className="text-xs text-muted">إجمالي الإيرادات</span>
                    <span className="text-sm font-bold text-success">{fmt(c.total_revenue)} ج</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-xs text-muted">متوسط الفاتورة</span>
                    <span className="text-xs font-semibold text-fg">{fmt(c.avg_invoice)} ج</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
