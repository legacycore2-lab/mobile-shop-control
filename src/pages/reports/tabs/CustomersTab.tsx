// src/pages/reports/tabs/CustomersTab.tsx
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
export function CustomersTabContent(props: Record<string, any>) {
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
            <KpiCard label="عدد العملاء"         value={customers.length}                                              icon={Users}      color="blue"  />
            <KpiCard label="إجمالي الأجهزة"      value={customers.reduce((s: number, r: any) => s + Number(r.device_count),0)}                 icon={Smartphone} color="teal"  />
            <KpiCard label="إجمالي المبيعات"     value={`${fmt(customers.reduce((s: number, r: any) => s + Number(r.total_spent),0))} ج`}     icon={DollarSign} color="green" />
            <KpiCard label="متوسط إنفاق العميل"  value={`${fmt(customers.length?customers.reduce((s: number, r: any) => s + Number(r.total_spent),0)/customers.length:0)} ج`} icon={TrendingUp} color="amber" />
          </div>
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <h3 className="text-sm font-bold text-fg">أفضل العملاء</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-2 border-b border-line">
                    {['#','العميل','أجهزة','إجمالي الإنفاق','متوسط الجهاز','النسبة'].map(h=>(
                      <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {custLoad ? <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                  : customers.map((r: any, i: number) =>{
                    const total = customers.reduce((s: number, x: any) =>s+x.total_spent,0)
                    return (
                      <tr key={i} className="hover:bg-surface-2">
                        <td className="px-3 py-2.5">
                          {i===0?<span className="text-accent-2-ink font-bold">🥇</span>
                          :i===1?<span className="text-muted font-bold">🥈</span>
                          :i===2?<span className="text-accent-2-ink font-bold">🥉</span>
                          :<span className="text-xs text-muted">{i+1}</span>}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-fg">{r.customer_name}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">{r.device_count}</td>
                        <td className="px-3 py-2.5 font-bold text-success">{fmt(r.total_spent)} ج</td>
                        <td className="px-3 py-2.5 text-fg">{fmt(r.device_count>0?r.total_spent/r.device_count:0)} ج</td>
                        <td className="px-3 py-2.5 text-center">
                          <Badge variant="success">{total>0?((r.total_spent/total)*100).toFixed(1):0}%</Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
    </>
  )
}
