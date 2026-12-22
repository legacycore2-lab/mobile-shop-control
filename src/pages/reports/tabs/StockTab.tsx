// src/pages/reports/tabs/StockTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { FitText } from '@/components/shared/FitText'
import { cn } from '@/lib/cn'
import { fmt, fmtWhole } from '@/lib/fmt'
import { Badge } from '@/components/ui/Badge'
import { KpiCard, BarChart } from '../components/ReportWidgets'
import {
  Smartphone, Package, DollarSign, TrendingUp, BarChart2,
  AlertTriangle, RefreshCw, Download, Calendar, Tag, Truck,
  Users, CheckCircle, Printer,
} from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function StockTabContent(props: Record<string, any>) {
  const {
    summary, sales, stock, suppliers, activity, lowStock, customers,
    supplierLedger, prodMovement, devMovement,
    saleLoad, stckLoad, supLoad, actLoad, lowLoad, custLoad, prodMovLoad, devMovLoad,
    movFrom, movTo, movType, setMovFrom, setMovTo, setMovType,
    selectedSupplierId, setSelectedSupplierId,
    refetchProd, refetchDev, exportMovementCsv,
    filterFrom, filterTo,
  } = props

  return (
    <>
<div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard label="موديلات في المخزون"      value={stock.length}                                                       icon={Package}    color="blue"  />
            <KpiCard label="إجمالي الوحدات"          value={stock.reduce((s: number, r: any) => s + Number(r.count),0)}                                  icon={Smartphone} color="teal"  />
            <KpiCard label="قيمة التكلفة"            value={`${fmtWhole(stock.reduce((s: number, r: any) => s + Number(r.total_cost),0))} ج`}                icon={DollarSign} color="amber" />
            <KpiCard label="قيمة البيع المتوقعة"     value={`${fmtWhole(stock.reduce((s: number, r: any) => s + Number(r.total_selling),0))} ج`}             icon={TrendingUp} color="green" />
          </div>
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <h3 className="text-sm font-bold text-fg">تفاصيل المخزون</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-2 border-b border-line">
                    {['#','الماركة','الموديل','الكمية','إجمالي التكلفة','إجمالي البيع المتوقع','الربح المتوقع'].map(h=>(
                      <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {stckLoad ? <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                  : stock.map((r: any, i: number) =>(
                    <tr key={i} className="hover:bg-surface-2">
                      <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                      <td className="px-3 py-2.5 font-semibold text-fg">{r.brand_name}</td>
                      <td className="px-3 py-2.5 text-fg">{r.model_name}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">{r.count}</td>
                      <td className="px-3 py-2.5 text-accent-2-ink">{fmt(r.total_cost)} ج</td>
                      <td className="px-3 py-2.5 text-success font-semibold">{fmt(r.total_selling)} ج</td>
                      <td className="px-3 py-2.5 font-bold text-success">{fmt(r.total_selling-r.total_cost)} ج</td>
                    </tr>
                  ))}
                </tbody>
                {stock.length>0&&<tfoot>
                  <tr className="bg-accent/10 border-t-2 border-accent/30">
                    <td className="px-3 py-2.5 text-xs font-bold text-accent" colSpan={3}>الإجمالي</td>
                    <td className="px-3 py-2.5 text-center font-bold text-fg">{stock.reduce((s: number, r: any) => s + Number(r.count),0)}</td>
                    <td className="px-3 py-2.5 font-bold text-accent-2-ink">{fmt(stock.reduce((s: number, r: any) => s + Number(r.total_cost),0))} ج</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(stock.reduce((s: number, r: any) => s + Number(r.total_selling),0))} ج</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(stock.reduce((s: number, r: any) => s + Number(r.total_selling)-r.total_cost,0))} ج</td>
                  </tr>
                </tfoot>}
              </table>
            </div>
          </div>

          {/* Products stock section */}
          {prodMovement.length > 0 && (
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-line flex items-center gap-2">
                <Tag size={14} className="text-accent" />
                <h3 className="text-sm font-bold text-fg">مخزون المنتجات (إكسسوارات وقطع غيار)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-surface-2 border-b border-line">
                      {['#','المنتج','الفئة','وحدة','الرصيد الحالي','سعر الشراء','قيمة المخزون','الحالة'].map(h=>(
                        <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {prodMovement.map((r: any, i: number) =>(
                      <tr key={i} className={cn('hover:bg-surface-2', r.needs_reorder && 'bg-danger/10')}>
                        <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                        <td className="px-3 py-2.5 font-semibold text-fg">{r.name}</td>
                        <td className="px-3 py-2.5"><Badge variant="info">{r.category_name}</Badge></td>
                        <td className="px-3 py-2.5 text-xs text-muted">{r.unit}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">{r.current_stock}</td>
                        <td className="px-3 py-2.5 text-accent-2-ink">{fmt(r.cost_price)} ج</td>
                        <td className="px-3 py-2.5 font-semibold text-accent">{fmt(r.stock_value)} ج</td>
                        <td className="px-3 py-2.5">
                          <Badge variant={r.needs_reorder ? 'danger' : 'success'}>
                            {r.needs_reorder ? 'يحتاج طلب' : 'كافٍ'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {prodMovement.length > 0 && (
                    <tfoot>
                      <tr className="bg-accent/10 border-t-2 border-accent/30">
                        <td className="px-3 py-2.5 text-xs font-bold text-accent" colSpan={4}>الإجمالي</td>
                        <td className="px-3 py-2.5 text-center font-bold text-fg">{prodMovement.reduce((s: number, r: any) => s + Number(r.current_stock),0)}</td>
                        <td/>
                        <td className="px-3 py-2.5 font-bold text-accent">{fmt(prodMovement.reduce((s: number, r: any) => s + Number(r.stock_value),0))} ج</td>
                        <td/>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* Combined KPI */}
          {prodMovement.length > 0 && (
            <div className="bg-gradient-to-l from-accent/10 to-accent/10 border border-accent/30 rounded-xl p-4">
              <p className="text-xs font-bold text-muted mb-3">إجمالي المخزون (أجهزة + منتجات)</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="text-center">
                  <p className="text-xs text-muted">أجهزة في المخزون</p>
                  <p className="text-xl font-bold text-accent">{stock.reduce((s: number, r: any) => s + Number(r.count),0)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted">منتجات (وحدات)</p>
                  <p className="text-xl font-bold text-accent">{prodMovement.reduce((s: number, r: any) => s + Number(r.current_stock),0)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted">قيمة الأجهزة</p>
                  <FitText maxRem={1.25} className="font-bold text-accent-2-ink">{`${fmtWhole(stock.reduce((s: number, r: any) => s + Number(r.total_cost),0))} ج`}</FitText>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted">قيمة المنتجات</p>
                  <FitText maxRem={1.25} className="font-bold text-accent">{`${fmtWhole(prodMovement.reduce((s: number, r: any) => s + Number(r.stock_value),0))} ج`}</FitText>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-accent/30 flex justify-between items-center">
                <span className="text-sm font-bold text-fg">إجمالي قيمة المخزون الكلي</span>
                <span className="text-lg font-bold text-success">
                  {fmtWhole(stock.reduce((s: number, r: any) => s + Number(r.total_cost),0) + prodMovement.reduce((s: number, r: any) => s + Number(r.stock_value),0))} ج
                </span>
              </div>
            </div>
          )}
        </div>
    </>
  )
}
