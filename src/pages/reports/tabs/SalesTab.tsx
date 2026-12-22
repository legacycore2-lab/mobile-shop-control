// src/pages/reports/tabs/SalesTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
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
export function SalesTabContent(props: Record<string, any>) {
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
            <KpiCard label="موديلات مباعة"     value={sales.length}                                                       icon={Smartphone} color="blue"   />
            <KpiCard label="إجمالي الوحدات"   value={sales.reduce((s: number, r: any) => s + Number(r.total_units),0)}                             icon={Package}    color="teal"   />
            <KpiCard label="إجمالي الإيرادات" value={`${fmt(sales.reduce((s: number, r: any) => s + Number(r.total_revenue),0))} ج`}              icon={DollarSign} color="green"  />
            <KpiCard label="صافي الربح"       value={`${fmt(sales.reduce((s: number, r: any) => s + Number(r.profit),0))} ج`}                     icon={TrendingUp} color="green"  />
          </div>
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-line flex items-center justify-between">
              <h3 className="text-sm font-bold text-fg">مبيعات الأجهزة حسب الموديل</h3>
              <span className="text-xs text-muted">{sales.length} موديل</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-2 border-b border-line">
                    {['#','الماركة','الموديل','وحدات','إجمالي التكلفة','إجمالي الإيرادات','صافي الربح','هامش %'].map(h=>(
                      <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {saleLoad ? <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                  : sales.map((r: any, i: number) =>(
                    <tr key={i} className="hover:bg-surface-2">
                      <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                      <td className="px-3 py-2.5 font-semibold text-fg">{r.brand_name}</td>
                      <td className="px-3 py-2.5 text-fg">{r.model_name}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-accent">{r.total_units}</td>
                      <td className="px-3 py-2.5 text-danger">{fmt(r.total_cost)} ج</td>
                      <td className="px-3 py-2.5 text-success font-semibold">{fmt(r.total_revenue)} ج</td>
                      <td className={cn('px-3 py-2.5 font-bold', r.profit>=0?'text-success':'text-danger')}>
                        {fmt(r.profit)} ج
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <Badge variant={r.margin_pct>=20?'success':r.margin_pct>=10?'warning':'danger'}>{r.margin_pct}%</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {sales.length>0&&<tfoot>
                  <tr className="bg-accent/10 border-t-2 border-accent/30">
                    <td className="px-3 py-2.5 text-xs font-bold text-accent" colSpan={3}>الإجمالي</td>
                    <td className="px-3 py-2.5 text-center font-bold text-fg">{sales.reduce((s: number, r: any) => s + Number(r.total_units),0)}</td>
                    <td className="px-3 py-2.5 font-bold text-danger">{fmt(sales.reduce((s: number, r: any) => s + Number(r.total_cost),0))} ج</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(sales.reduce((s: number, r: any) => s + Number(r.total_revenue),0))} ج</td>
                    <td className="px-3 py-2.5 font-bold text-success">{fmt(sales.reduce((s: number, r: any) => s + Number(r.profit),0))} ج</td>
                    <td/>
                  </tr>
                </tfoot>}
              </table>
            </div>
          </div>
        </div>
    </>
  )
}
