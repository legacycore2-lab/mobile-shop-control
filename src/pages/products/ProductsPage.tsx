// src/pages/products/ProductsPage.tsx
import { ScrollArea } from '@/components/shared/ScrollArea'
import { useState, useMemo } from 'react'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import {
  Search, Download, Package, Tag,
  AlertTriangle, TrendingUp, Archive,
  Eye, Pencil, Trash2, ChevronLeft, ChevronRight, DollarSign,
  CheckCircle,
  ScanLine,
} from "lucide-react"
import {
  useProducts, useProductStats,
  useDeleteProduct,
} from '@/hooks/useProducts'
import { Badge } from '@/components/ui/Badge'
import { StatCard } from '@/components/shared/StatCard'
import { cn } from '@/lib/cn'
import { exportToExcel, visibleExportHeaders, PRODUCT_EXPORT_HEADERS } from '@/lib/exportUtils'
import { BarcodeScanner } from '@/components/shared/BarcodeScanner'
import { ProductModal } from './ProductModal'
import { ProductDrawer } from './ProductDrawer'
import { TYPE_MAP, PAGE_SIZE, type FilterType } from './constants'
import { fmt, fmtWhole } from '@/lib/fmt'
import type { ProductWithCategory } from '@/repositories/products.repository'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'

export function ProductsPage() {
  const vis = useNumberVisibility()
  const { data: products  = [], isLoading } = useProducts()
  const { data: stats }                     = useProductStats()
  const deleteMutation                      = useDeleteProduct()

  const [search,    setSearch]    = useState('')
  const [filter,    setFilter]    = useState<FilterType>('all')
  const [page,      setPage]      = useState(1)
  const [modal,     setModal]     = useState<'edit' | null>(null)
  const [selected,  setSelected]  = useState<ProductWithCategory | null>(null)
  const [scanner,   setScanner]   = useState(false)
  const [drawer,    setDrawer]    = useState<ProductWithCategory | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return products.filter(p => {
      const matchSearch = !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku ?? '').toLowerCase().includes(q) ||
        (p.barcode ?? '').toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q)
      const matchFilter =
        filter === 'all'       ? true :
        filter === 'low_stock' ? p.stock_qty <= p.reorder_level :
        filter === 'inactive'  ? !p.is_active :
        p.product_type === filter
      return matchSearch && matchFilter
    })
  }, [products, search, filter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openEdit(p: ProductWithCategory) { setSelected(p); setModal('edit') }
  function closeModal() { setModal(null); setSelected(null) }

  async function handleDelete(id: string) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return
    await deleteMutation.mutateAsync(id)
  }

  const STATS_CONFIG = [
    { label: 'إجمالي المنتجات', value: stats?.total       ?? 0, icon: Package,       colorClass: 'text-accent',   bgClass: 'bg-accent/10'   },
    { label: 'إكسسوارات',       value: stats?.accessories  ?? 0, icon: Tag,           colorClass: 'text-accent', bgClass: 'bg-accent/10' },
    { label: 'قطع غيار',        value: stats?.spareParts   ?? 0, icon: Archive,       colorClass: 'text-accent-2-ink',  bgClass: 'bg-accent-2/10'  },
    { label: 'مخزون منخفض',     value: stats?.lowStock     ?? 0, icon: AlertTriangle, colorClass: 'text-danger',      bgClass: 'bg-danger/10'      },
    {
      label: 'قيمة المخزون (شراء)',
      value: `${fmtWhole(stats?.totalCostValue ?? 0)} ج`,
      sub: `بيع: ${fmtWhole(stats?.totalSellingValue ?? 0)} ج`,
      icon: DollarSign,
      colorClass: 'text-success',
      bgClass: 'bg-success/10',
    },
    { label: 'منتجات نشطة', value: stats?.active ?? 0, icon: CheckCircle, colorClass: 'text-accent', bgClass: 'bg-accent/10' },
  ]

  const FILTER_TABS: { value: FilterType; label: string }[] = [
    { value: 'all',        label: 'الكل'          },
    { value: 'accessory',  label: 'إكسسوارات'    },
    { value: 'spare_part', label: 'قطع غيار'     },
    { value: 'low_stock',  label: 'مخزون منخفض'  },
    { value: 'inactive',   label: 'غير نشط'       },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">المنتجات</h1>
          <p className="text-sm text-muted mt-0.5">إكسسوارات وقطع الغيار — يُضاف المخزون عبر المشتريات</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportToExcel('products', visibleExportHeaders(PRODUCT_EXPORT_HEADERS, vis), filtered)} className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors flex items-center gap-2">
            <Download size={14} /> تصدير
          </button>
          <button onClick={() => setScanner(true)}
            className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors flex items-center gap-2">
            <ScanLine size={14} /> مسح
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {STATS_CONFIG.filter(s => vis.cost || (s.label !== 'قيمة المخزون (شراء)')).map(s => <StatCard key={s.label} {...s} />)}
      </div>

      {/* Toolbar */}
      <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث بالاسم، SKU، الباركود، التصنيف..."
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {FILTER_TABS.map(({ value, label }) => (
            <button key={value} onClick={() => { setFilter(value); setPage(1) }}
              className={cn(
                'h-8 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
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
                {['#', 'المنتج', 'التصنيف', 'النوع', 'SKU', 'سعر الشراء', 'سعر البيع', 'المخزون', 'الحالة', 'إجراءات'].map((h, i) => (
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
                    {Array.from({ length: 10 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-surface-2 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-16 text-center text-muted">
                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                    <p>لا توجد منتجات — يُضاف المخزون عبر فواتير المشتريات</p>
                  </td>
                </tr>
              ) : paginated.map((p, i) => {
                const isLow = p.stock_qty <= p.reorder_level
                return (
                  <tr key={p.id} className="border-b border-line hover:bg-surface-2 transition-colors">
                    <td className="px-4 py-3 text-xs text-muted font-mono">
                      {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-fg">{p.name}</p>
                      {p.supplier_name && <p className="text-xs text-muted mt-0.5">{p.supplier_name}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                      {p.category_name}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={TYPE_MAP[p.product_type].variant}>
                        {TYPE_MAP[p.product_type].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">
                      {p.sku ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-semibold text-fg whitespace-nowrap">
                      <Sensitive kind="cost">{fmt(p.cost_price)} ج</Sensitive>
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-semibold text-success whitespace-nowrap">
                      {fmt(p.selling_price)} ج
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn(
                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border',
                        isLow
                          ? 'bg-danger/10 text-danger border-danger/30'
                          : 'bg-surface-2 text-fg border-line',
                      )}>
                        {isLow && <AlertTriangle size={11} />}
                        {p.stock_qty} {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
                        p.is_active
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-surface-2 text-muted border-line')}>
                        <span className={cn('w-1.5 h-1.5 rounded-full', p.is_active ? 'bg-success' : 'bg-muted')} />
                        {p.is_active ? 'نشط' : 'موقوف'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 justify-center">
                        <button title="عرض التفاصيل" onClick={() => setDrawer(p)}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
                          <Eye size={13} />
                        </button>
                        <button title="تعديل بيانات المنتج" onClick={() => openEdit(p)}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent hover:border-accent/30 transition-colors">
                          <Pencil size={13} />
                        </button>
                        <button title="حذف" onClick={() => void handleDelete(p.id)}
                          disabled={deleteMutation.isPending}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors disabled:opacity-50">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-line">
          <p className="text-sm text-muted">
            عرض <span className="font-semibold text-fg">{filtered.length}</span> من{' '}
            <span className="font-semibold text-fg">{products.length}</span> منتج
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
      {modal === 'edit' && selected && <ProductModal product={selected} onClose={closeModal} />}
      {drawer && <ProductDrawer product={drawer} onClose={() => setDrawer(null)} />}
      {scanner && (
        <BarcodeScanner
          title="مسح باركود المنتج"
          placeholder="باركود أو SKU..."
          onScan={code => { setSearch(code); setScanner(false) }}
          onClose={() => setScanner(false)}
        />
      )}
      {confirmDel && (
        <ConfirmModal
          title="حذف المنتج"
          message="هل أنت متأكد من حذف هذا المنتج؟"
          confirmText="حذف"
          loading={deleteMutation.isPending}
          onConfirm={async () => { await deleteMutation.mutateAsync(confirmDel); setConfirmDel(null) }}
          onCancel={() => setConfirmDel(null)}
        />
      )}
    </div>
  )
}
