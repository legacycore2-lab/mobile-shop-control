// src/pages/reports/tabs/SuppliersTab.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { printSuppliers } from '../print/printEngine'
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
export function SuppliersTabContent(props: Record<string, any>) {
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
          {/* Supplier selector */}
          <div className="bg-surface border border-line rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1">
              <Truck size={14} className="text-muted flex-shrink-0" />
              <select
                value={selectedSupplierId}
                onChange={e => setSelectedSupplierId(e.target.value)}
                className="flex-1 h-9 px-3 border border-line rounded-lg text-sm bg-surface-2 text-fg focus:outline-none focus:border-accent transition-all cursor-pointer">
                <option value="all">كل الموردين</option>
                {supplierLedger.map((s: any) => (
                  <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const ledger = selectedSupplierId === 'all' ? supplierLedger : supplierLedger.filter((s: any) => s.supplier_id === selectedSupplierId)
                  const supps  = selectedSupplierId === 'all' ? suppliers : suppliers.filter((s: {supplier_name:string}) => ledger.some((l: any) => l.supplier_name === s.supplier_name))
                  void printSuppliers(supps, ledger)
                }}
                className="h-9 px-4 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center gap-2 whitespace-nowrap">
                <Printer size={13} />
                {selectedSupplierId === 'all' ? 'طباعة الكل' : `طباعة ${supplierLedger.find((s: any) =>s.supplier_id===selectedSupplierId)?.supplier_name ?? ''}`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard label="عدد الموردين"       value={suppliers.length}                                          icon={Truck}      color="blue"  />
            <KpiCard label="إجمالي الأجهزة"     value={suppliers.reduce((s: number, r: any) => s + Number(r.total_devices),0)}            icon={Smartphone} color="teal"  />
            <KpiCard label="وحدات المنتجات"     value={suppliers.reduce((s: number, r: any) => s + Number(r.total_products),0)}           icon={Package}    color="purple" />
            <KpiCard label="إجمالي المشتريات"   value={`${fmt(suppliers.reduce((s: number, r: any) => s + Number(r.total_cost),0))} ج`}  icon={DollarSign} color="red"   />
          </div>
          <div className="bg-surface border border-line rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <h3 className="text-sm font-bold text-fg">إجمالي المشتريات حسب المورد</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-2 border-b border-line">
                    {['#','المورد','عدد الأجهزة','تكلفة الأجهزة','وحدات المنتجات','تكلفة المنتجات','الإجمالي','النسبة'].map(h=>(
                      <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {supLoad ? <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted">جاري التحميل...</td></tr>
                  : suppliers.map((r: any, i: number) =>{
                    const total = suppliers.reduce((s: number, x: any) =>s+x.total_cost,0)
                    return (
                      <tr key={i} className="hover:bg-surface-2">
                        <td className="px-3 py-2.5 text-xs text-muted">{i+1}</td>
                        <td className="px-3 py-2.5 font-semibold text-fg">{r.supplier_name}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">{r.total_devices}</td>
                        <td className="px-3 py-2.5 text-fg">{fmt(r.devices_cost)} ج</td>
                        <td className="px-3 py-2.5 text-center font-bold text-accent">{r.total_products}</td>
                        <td className="px-3 py-2.5 text-fg">{fmt(r.products_cost)} ج</td>
                        <td className="px-3 py-2.5 font-semibold text-danger">{fmt(r.total_cost)} ج</td>
                        <td className="px-3 py-2.5 text-center">
                          <Badge variant="info">{total>0?((r.total_cost/total)*100).toFixed(1):0}%</Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {/* Bar chart */}
          <div className="bg-surface border border-line rounded-xl p-4">
            <h3 className="text-sm font-bold text-fg mb-4">مقارنة الموردين</h3>
            <BarChart data={suppliers as unknown as ({[key:string]:unknown})[]} valueKey="total_cost" labelKey="supplier_name" color="red" height={140}/>
          </div>
        </div>
    </>
  )
}
