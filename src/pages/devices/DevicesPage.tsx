// src/pages/devices/DevicesPage.tsx
import { fmtWhole } from '@/lib/fmt'
import { ScrollArea } from '@/components/shared/ScrollArea'
import { useState, useMemo } from 'react'
import {
  Search, Download, Smartphone,
  Package, CheckCircle, Wrench, AlertTriangle,
  Eye, Pencil, ChevronLeft, ChevronRight,
  TrendingUp, DollarSign, ScanLine, Printer,
} from 'lucide-react'
import { useDevices, useDeviceStats } from '@/hooks/useDevices'
import { Badge } from '@/components/ui/Badge'
import { StatCard } from '@/components/shared/StatCard'
import { cn } from '@/lib/cn'
import { ImeiLookup }   from './ImeiLookup'
import { BarcodeScanner } from '@/components/shared/BarcodeScanner'
import { BarcodeLabelModal } from '@/components/shared/BarcodeLabelModal'
import type { BarcodeLabel } from '@/components/shared/BarcodeLabelModal'
import { DeviceDrawer } from './DeviceDrawer'
import { DeviceModal }  from './DeviceModal'
import { STATUS_MAP, CONDITION_MAP, PAGE_SIZE, type FilterStatus } from './constants'
import type { MobileDeviceView } from '@/types/database'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'
import { exportToExcel, visibleExportHeaders, DEVICE_EXPORT_HEADERS } from '@/lib/exportUtils'

export function DevicesPage() {
  const vis = useNumberVisibility()
  const { data: devices = [], isLoading } = useDevices()
  const { data: stats }                   = useDeviceStats()

  const [search,   setSearch]   = useState('')
  const [filter,   setFilter]   = useState<FilterStatus>('all')
  const [page,     setPage]     = useState(1)
  const [selected, setSelected] = useState<MobileDeviceView | null>(null)
  const [modal,    setModal]    = useState<'edit' | null>(null)
  const [drawer,   setDrawer]   = useState<MobileDeviceView | null>(null)
  const [scanner,  setScanner]  = useState(false)
  const [printLabel, setPrintLabel] = useState<BarcodeLabel | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return devices.filter(d => {
      const matchSearch = !q ||
        d.imei1.toLowerCase().includes(q) ||
        (d.imei2 ?? '').toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.model_name.toLowerCase().includes(q) ||
        (d.color ?? '').toLowerCase().includes(q) ||
        (d.serial_number ?? '').toLowerCase().includes(q)
      const matchFilter = filter === 'all' || d.status === filter
      return matchSearch && matchFilter
    })
  }, [devices, search, filter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function exportDevices() {
    if (filtered.length === 0) return
    exportToExcel('devices', visibleExportHeaders(DEVICE_EXPORT_HEADERS, vis), filtered.map(d => ({
      ...d,
      condition: CONDITION_MAP[d.condition] ?? d.condition,
      status:    STATUS_MAP[d.status]?.label ?? d.status,
    })), 'الأجهزة')
  }

  function openEdit(d: MobileDeviceView) { setSelected(d); setModal('edit') }
  function closeModal() { setModal(null); setSelected(null) }

  const STATS_CONFIG = [
    { label: 'في المخزون',  value: stats?.inStock  ?? 0, icon: Package,       colorClass: 'text-accent',   bgClass: 'bg-accent/10'   },
    { label: 'مباع',        value: stats?.sold     ?? 0, icon: CheckCircle,   colorClass: 'text-success', bgClass: 'bg-success/10' },
    { label: 'في الصيانة', value: stats?.repair   ?? 0, icon: Wrench,        colorClass: 'text-accent-2-ink', bgClass: 'bg-accent-2/10' },
    { label: 'تالف / مُعاد', value: (stats?.defective ?? 0) + (stats?.returned ?? 0), icon: AlertTriangle, colorClass: 'text-danger', bgClass: 'bg-danger/10' },
    {
      label: 'قيمة المخزون (شراء)',
      value: `${fmtWhole(stats?.totalCostValue)} ج`,
      sub: `بيع: ${fmtWhole(stats?.totalSellingValue)} ج`,
      icon: DollarSign,
      colorClass: 'text-accent',
      bgClass: 'bg-accent/10',
    },
    { label: 'إجمالي الأجهزة', value: stats?.total ?? 0, icon: TrendingUp, colorClass: 'text-muted', bgClass: 'bg-surface-2' },
  ]

  const FILTER_TABS: { value: FilterStatus; label: string }[] = [
    { value: 'all',           label: 'الكل'         },
    { value: 'in_stock',      label: 'المخزون'      },
    { value: 'sold',          label: 'مباع'         },
    { value: 'sent_to_repair',label: 'الصيانة'      },
    { value: 'defective',     label: 'تالف'         },
    { value: 'returned',      label: 'مُعاد'        },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">الأجهزة</h1>
          <p className="text-sm text-muted mt-0.5">إدارة مخزون الأجهزة وتتبع IMEI</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportDevices} disabled={filtered.length === 0}
            className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2">
            <Download size={14} /> تصدير Excel
          </button>
          <button onClick={() => setScanner(true)}
            className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors flex items-center gap-2">
            <ScanLine size={14} /> مسح IMEI
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {STATS_CONFIG.filter(s => vis.cost || (s.label !== 'قيمة المخزون (شراء)')).map(s => <StatCard key={s.label} {...s} />)}
      </div>

      {/* IMEI Lookup */}
      <ImeiLookup />

      {/* Toolbar */}
      <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث بـ IMEI، الماركة، الموديل..."
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto sm:flex sm:flex-wrap">
          {FILTER_TABS.map(({ value, label }) => (
            <button key={value} onClick={() => { setFilter(value); setPage(1) }}
              className={cn(
                'h-8 px-1 sm:px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
                filter === value
                  ? 'bg-accent/10 border-accent/30 text-accent'
                  : 'bg-surface-2 border-line text-muted hover:bg-surface-2',
              )}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <ScrollArea>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                {['#', 'الجهاز', 'IMEI', 'المواصفات', 'المورد', 'سعر الشراء', 'سعر البيع', 'الحالة', 'إجراءات'].map((h, i) => (
                  <th key={h} className={cn(
                    'px-4 py-3 text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap text-right',
                    i >= 5 && 'text-center',
                  )}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-line">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-surface-2 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-16 text-center text-muted">
                    <Smartphone size={32} className="mx-auto mb-2 opacity-30" />
                    <p>لا توجد أجهزة — تُضاف الأجهزة من خلال فواتير المشتريات</p>
                  </td>
                </tr>
              ) : paginated.map((d, i) => (
                <tr key={d.id} className="border-b border-line hover:bg-surface-2 transition-colors">
                  <td className="px-4 py-3 text-xs text-muted font-mono">
                    {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-fg whitespace-nowrap">
                      {d.brand_name} {d.model_name}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {CONDITION_MAP[d.condition] ?? d.condition}
                      {d.location && ` · ${d.location}`}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs text-fg">{d.imei1}</p>
                    {d.imei2 && <p className="font-mono text-xs text-muted mt-0.5">{d.imei2}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      {d.storage && <span className="text-xs text-muted">{d.storage}</span>}
                      {d.color   && <span className="text-xs text-muted">{d.color}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                    {d.supplier_name}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-sm font-semibold text-fg whitespace-nowrap">
                      <Sensitive kind="cost">{d.cost_price.toLocaleString('en-US')} ج</Sensitive>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {d.selling_price ? (
                      <span className="text-sm font-semibold text-success whitespace-nowrap">
                        {d.selling_price.toLocaleString('en-US')} ج
                      </span>
                    ) : <span className="text-xs text-muted">—</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS_MAP[d.status].variant} dot>
                      {STATUS_MAP[d.status].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 justify-center">
                      <button title="عرض التفاصيل" onClick={() => setDrawer(d)}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
                        <Eye size={13} />
                      </button>
                      <button title="طباعة باركود" onClick={() => setPrintLabel({
                          type: 'device',
                          code: d.imei1,
                          name: `${d.brand_name} ${d.model_name}`,
                          subName: [d.storage, d.color].filter(Boolean).join(' · ') || undefined,
                          extra: `IMEI: ${d.imei1}`,
                          price: d.selling_price ?? undefined,
                          battery: d.battery_health,
                        })}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent hover:border-accent/30 transition-colors">
                        <Printer size={13} />
                      </button>
                      <button title="تعديل" onClick={() => openEdit(d)}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent hover:border-accent/30 transition-colors">
                        <Pencil size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-line">
          <p className="text-sm text-muted">
            عرض <span className="font-semibold text-fg">{filtered.length}</span> من{' '}
            <span className="font-semibold text-fg">{devices.length}</span> جهاز
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:bg-surface-2 disabled:opacity-40 transition-colors">
                <ChevronRight size={14} />
              </button>
              <span className="text-sm text-fg px-2">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:bg-surface-2 disabled:opacity-40 transition-colors">
                <ChevronLeft size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {modal === 'edit' && selected && (
        <DeviceModal
          device={selected}
          initImei=""
          onClose={closeModal}
        />
      )}
      {drawer && (
        <DeviceDrawer device={drawer} onClose={() => setDrawer(null)} />
      )}
      {printLabel && (
        <BarcodeLabelModal
          label={printLabel}
          onClose={() => setPrintLabel(null)}
        />
      )}

      {scanner && (
        <BarcodeScanner
          title="مسح IMEI الجهاز"
          placeholder="IMEI (15 رقم)..."
          onScan={code => {
            setScanner(false)
            setSearch(code)
          }}
          onClose={() => setScanner(false)}
        />
      )}
    </div>
  )
}
