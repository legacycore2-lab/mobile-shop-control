// src/pages/reports/tabs/MovementTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { DateInput } from '@/components/ui/DateInput'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { Badge } from '@/components/ui/Badge'
import { KpiCard, BarChart } from '../components/ReportWidgets'
import {
  Smartphone, Package, DollarSign, TrendingUp, BarChart2,
  AlertTriangle, RefreshCw, Download, Calendar, Tag, Truck,
  Users, CheckCircle, Printer,
} from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function MovementTabContent(props: Record<string, any>) {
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
          {/* Controls */}
          <div className="bg-surface border border-line rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex gap-1 bg-surface-2 rounded-lg p-1">
              {([['products','منتجات',Tag],['devices','أجهزة',Smartphone]] as const).map(([v,l,Icon])=>(
                <button key={v} onClick={()=>setMovType(v)}
                  className={cn('flex items-center gap-1.5 h-7 px-3 text-xs font-medium rounded-md transition-all',
                    movType===v?'bg-surface text-fg shadow-sm':'text-muted')}>
                  <Icon size={12}/>{l}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar size={14} className="text-muted"/>
              <DateInput value={movFrom} onChange={setMovFrom}
                className="h-8 px-2 border border-line rounded-lg text-xs bg-surface-2 text-fg focus:outline-none focus:border-accent"/>
              <span className="text-muted text-xs">إلى</span>
              <DateInput value={movTo} onChange={setMovTo}
                className="h-8 px-2 border border-line rounded-lg text-xs bg-surface-2 text-fg focus:outline-none focus:border-accent"/>
            </div>
            <button onClick={()=>{void refetchProd();void refetchDev()}}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 transition-colors flex items-center gap-1.5">
              <RefreshCw size={12}/> تحديث
            </button>
            <button onClick={exportMovementCsv}
              className="h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 transition-colors flex items-center gap-1.5">
              <Download size={12}/> Excel
            </button>
          </div>

          {/* Products SOH */}
          {(
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                <h3 className="text-sm font-bold text-fg">حركة المنتجات — SOH</h3>
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span>القيمة الإجمالية: <strong className="text-accent-2-ink">{fmt(prodMovement.reduce((s: number, r: any) => s + Number(r.stock_value),0))} ج</strong></span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-surface-2 border-b border-line">
                      {['#','المنتج','الفئة','وحدة','رصيد أول الفترة','مشتريات','مبيعات','رصيد حالي','قيمة المخزون','الحالة'].map(h=>(
                        <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {prodMovLoad ? <tr><td colSpan={10} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                    : prodMovement.length===0 ? <tr><td colSpan={10} className="px-4 py-8 text-center text-sm text-muted">لا توجد بيانات</td></tr>
                    : prodMovement.map((r: any, i: number) =>(
                      <tr key={i} className={cn('hover:bg-surface-2',r.needs_reorder&&'bg-danger/10')}>
                        <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                        <td className="px-3 py-2.5 font-semibold text-fg">
                          {r.name}{r.sku&&<span className="text-xs text-muted mr-1">#{r.sku}</span>}
                        </td>
                        <td className="px-3 py-2.5"><Badge variant="info">{r.category_name}</Badge></td>
                        <td className="px-3 py-2.5 text-xs text-muted">{r.unit}</td>
                        <td className="px-3 py-2.5 text-center text-muted">{r.opening_stock}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">+{r.purchased}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-success">-{r.sold}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-fg">{r.current_stock}</td>
                        <td className="px-3 py-2.5 text-accent-2-ink">{fmt(r.stock_value)} ج</td>
                        <td className="px-3 py-2.5">
                          <Badge variant={r.needs_reorder?'danger':'success'}>{r.needs_reorder?'يحتاج طلب':'كافٍ'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {prodMovement.length>0&&<tfoot>
                    <tr className="bg-accent/10 border-t-2 border-accent/30">
                      <td className="px-3 py-2.5 text-xs font-bold text-accent" colSpan={4}>الإجمالي</td>
                      <td className="px-3 py-2.5 text-center font-bold text-fg">{prodMovement.reduce((s: number, r: any) => s + Number(r.opening_stock),0)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">+{prodMovement.reduce((s: number, r: any) => s + Number(r.purchased),0)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-success">-{prodMovement.reduce((s: number, r: any) => s + Number(r.sold),0)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-fg">{prodMovement.reduce((s: number, r: any) => s + Number(r.current_stock),0)}</td>
                      <td className="px-3 py-2.5 font-bold text-accent-2-ink">{fmt(prodMovement.reduce((s: number, r: any) => s + Number(r.stock_value),0))} ج</td>
                      <td/>
                    </tr>
                  </tfoot>}
                </table>
              </div>
            </div>
          )}

          {/* Devices SOH */}
          {(
            <div className="bg-surface border border-line rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-line">
                <h3 className="text-sm font-bold text-fg">حركة الأجهزة — SOH</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-surface-2 border-b border-line">
                      {['#','الماركة','الموديل','إجمالي','في المخزون','اشتريت','بيعت','الإيرادات','الربح'].map(h=>(
                        <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {devMovLoad ? <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                    : devMovement.length===0 ? <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-muted">لا توجد بيانات</td></tr>
                    : devMovement.map((r: any, i: number) =>(
                      <tr key={i} className="hover:bg-surface-2">
                        <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                        <td className="px-3 py-2.5 font-semibold text-fg">{r.brand_name}</td>
                        <td className="px-3 py-2.5 text-fg">{r.model_name}</td>
                        <td className="px-3 py-2.5 text-center text-muted">{r.total}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">{r.in_stock}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">+{r.purchased_in_period}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-success">-{r.sold_in_period}</td>
                        <td className="px-3 py-2.5 text-success font-semibold">{fmt(r.total_revenue)} ج</td>
                        <td className={cn('px-3 py-2.5 font-bold',r.total_profit>=0?'text-success':'text-danger')}>
                          {fmt(r.total_profit)} ج
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {devMovement.length>0&&<tfoot>
                    <tr className="bg-accent/10 border-t-2 border-accent/30">
                      <td className="px-3 py-2.5 text-xs font-bold text-accent" colSpan={3}>الإجمالي</td>
                      <td className="px-3 py-2.5 text-center font-bold text-fg">{devMovement.reduce((s: number, r: any) => s + Number(r.total),0)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">{devMovement.reduce((s: number, r: any) => s + Number(r.in_stock),0)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">+{devMovement.reduce((s: number, r: any) => s + Number(r.purchased_in_period),0)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-success">-{devMovement.reduce((s: number, r: any) => s + Number(r.sold_in_period),0)}</td>
                      <td className="px-3 py-2.5 font-bold text-success">{fmt(devMovement.reduce((s: number, r: any) => s + Number(r.total_revenue),0))} ج</td>
                      <td className="px-3 py-2.5 font-bold text-success">{fmt(devMovement.reduce((s: number, r: any) => s + Number(r.total_profit),0))} ج</td>
                    </tr>
                  </tfoot>}
                </table>
              </div>
            </div>
          )}
        </div>
    </>
  )
}
