// src/pages/reports/tabs/AlertsTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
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
export function AlertsTabContent(props: Record<string, any>) {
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
            <KpiCard label="منتجات تحت الحد"    value={lowStock.length}                                                  icon={AlertTriangle} color="red"   />
            <KpiCard label="نفذ من المخزون"     value={lowStock.filter((r: any) => r.stock_qty===0).length}                      icon={Package}       color="red"   />
            <KpiCard label="تحت الحد الأدنى"   value={lowStock.filter((r: any) => r.stock_qty>0).length}                        icon={AlertTriangle} color="amber" />
            <KpiCard label="قيمة المخزون المنخفض" value={`${fmtWhole(lowStock.reduce((s: number, r: any) => s + Number(r.stock_value),0))} ج`}       icon={DollarSign}    color="amber" />
          </div>
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <h3 className="text-sm font-bold text-fg">منتجات تحتاج إعادة طلب</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-2 border-b border-line">
                    {['#','المنتج','الفئة','الرصيد الحالي','الحد الأدنى','العجز','سعر التكلفة','قيمة المخزون'].map(h=>(
                      <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {lowLoad ? <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                  : lowStock.map((r: any, i: number) =>(
                    <tr key={i} className="bg-accent-2/10 hover:bg-accent-2/10">
                      <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                      <td className="px-3 py-2.5 font-semibold text-fg">{r.product_name}</td>
                      <td className="px-3 py-2.5"><Badge variant="info">{r.category_name}</Badge></td>
                      <td className="px-3 py-2.5 text-center">
                        <Badge variant={r.stock_qty===0?'danger':'warning'}>{r.stock_qty}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-center text-muted">{r.reorder_level}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-danger">
                        -{Math.max(0,r.reorder_level-r.stock_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-fg">{fmt(r.cost_price)} ج</td>
                      <td className="px-3 py-2.5 text-accent-2-ink">{fmt(r.stock_value)} ج</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
    </>
  )
}
