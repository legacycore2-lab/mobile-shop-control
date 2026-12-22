// src/pages/pos/PosPage.tsx
import { ScrollArea } from '@/components/shared/ScrollArea'
import { formatDate } from '@/lib/dateKey'
import { useState, useMemo, useEffect } from 'react'
import {
  Search, Plus, ShoppingCart, DollarSign,
  CheckCircle, Clock, XCircle, TrendingUp, Users,
  ChevronLeft, ChevronRight, Trash2, Eye, CreditCard, Smartphone, Tag, Banknote, UserCheck,
} from 'lucide-react'
import {
  useSaleInvoices, useSaleStats,
  useConfirmSale, useCancelSale, useDeleteSale,
} from '@/hooks/usePos'
import { Badge }          from '@/components/ui/Badge'
import { StatCard }       from '@/components/shared/StatCard'
import { ConfirmModal }   from '@/components/ui/ConfirmModal'
import { cn }             from '@/lib/cn'
import { useLocation }    from 'react-router-dom'
import { SaleDrawer }     from './SaleDrawer'
import { CreateSaleModal } from './CreateSaleModal'
import { STATUS_MAP, PAGE_SIZE, type FilterStatus } from './constants'
import { fmt }            from '@/lib/fmt'
import type { SaleInvoiceView } from '@/types/database'
import { AddPaymentModal } from '@/pages/payments/AddPaymentModal'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'

/** مسددة = مؤكدة ومفيش عليها باقي — الملغاة والمسودة مش مسددين حتى لو الباقي صفر */
const isPaid = (inv: SaleInvoiceView) => inv.status === 'confirmed' && inv.remaining <= 0

export function PosPage() {
  const vis = useNumberVisibility()
  const { data: invoices = [], isLoading } = useSaleInvoices()
  const { data: stats }                    = useSaleStats()
  const cancelMutation                     = useCancelSale()
  const deleteMutation                     = useDeleteSale()

  const [search,       setSearch]      = useState('')
  const [filter,       setFilter]      = useState<FilterStatus>('all')
  const [page,         setPage]        = useState(1)
  const [showCreate,   setShowCreate]  = useState(false)
  const [autoDeviceId, setAutoDeviceId] = useState<string | null>(null)
  const [autoProductId, setAutoProductId] = useState<string | null>(null)
  const [detailId,     setDetailId]    = useState<string | null>(null)
  const location = useLocation()

  // لو جاي من ScanFlashCard بعد مسح IMEI أو باركود منتج — افتح الفاتورة مباشرة بيه
  useEffect(() => {
    const state = location.state as { autoDeviceId?: string; autoProductId?: string; openSaleId?: string } | null
    if (state?.autoDeviceId) {
      setAutoDeviceId(state.autoDeviceId)
      setShowCreate(true)
      // امسح الـ state علشان لو رجع للصفحة متفتحش تاني
      window.history.replaceState({}, '')
    }
    if (state?.autoProductId) {
      setAutoProductId(state.autoProductId)
      setShowCreate(true)
      window.history.replaceState({}, '')
    }
    // جاي من ScanFlashCard لجهاز مباع — افتح فاتورة البيع بتاعته
    if (state?.openSaleId) {
      setDetailId(state.openSaleId)
      window.history.replaceState({}, '')
    }
  }, [location.state])
  const [payInvoice,   setPayInvoice]  = useState<SaleInvoiceView | null>(null)
  const [confirmCancel, setConfirmCancel] = useState<SaleInvoiceView | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<SaleInvoiceView | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return invoices.filter(inv => {
      const matchSearch = !q ||
        inv.invoice_number.toLowerCase().includes(q) ||
        (inv.customer_name ?? '').toLowerCase().includes(q) ||
        inv.created_by_name.toLowerCase().includes(q)
      const matchFilter = filter === 'all' ||
        (filter === 'paid' ? isPaid(inv) : inv.status === filter)
      return matchSearch && matchFilter
    })
  }, [invoices, search, filter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  async function handleCancel(inv: SaleInvoiceView) {
    await cancelMutation.mutateAsync(inv.id)
    setConfirmCancel(null)
  }

  async function handleDelete(inv: SaleInvoiceView) {
    await deleteMutation.mutateAsync(inv.id)
    setConfirmDelete(null)
  }

  const STATS = [
    { label: 'فواتير البيع',    value: stats?.total       ?? 0, sub: `${stats?.confirmed ?? 0} مؤكدة`, icon: ShoppingCart, color: 'blue'   as const },
    { label: 'مسودات',          value: stats?.draft       ?? 0, icon: Clock,       color: 'amber'  as const },
    { label: 'إجمالي المبيعات', value: `${fmt(stats?.totalRevenue ?? 0)} ج`, sub: 'من الفواتير المؤكدة', icon: TrendingUp,  color: 'green'  as const },
    { label: 'المتبقي للتحصيل', value: `${fmt(stats?.totalDue ?? 0)} ج`, sub: `مدفوع: ${fmt(stats?.totalPaid ?? 0)} ج`, icon: CreditCard, color: (stats?.totalDue ?? 0) > 0 ? 'red' as const : 'teal' as const },
  ]

  const FILTER_TABS: { value: FilterStatus; label: string }[] = [
    { value: 'all',       label: 'الكل'   },
    { value: 'draft',     label: 'مسودات' },
    { value: 'confirmed', label: 'مؤكدة'  },
    { value: 'paid',      label: 'مسددة'  },
    { value: 'cancelled', label: 'ملغاة'  },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">نقطة البيع</h1>
          <p className="text-sm text-muted mt-0.5">فواتير البيع وإدارة المبيعات</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="h-9 px-4 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center gap-2">
          <Plus size={14} /> فاتورة بيع جديدة
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.filter(s => vis.revenue || (s.label !== 'إجمالي المبيعات' && s.label !== 'المتبقي للتحصيل')).map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث برقم الفاتورة أو اسم العميل أو الكاشير..."
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
        </div>
        <div className="grid grid-cols-5 gap-1.5 w-full sm:w-auto sm:flex sm:flex-wrap">
          {FILTER_TABS.map(({ value, label }) => (
            <button key={value} onClick={() => { setFilter(value); setPage(1) }}
              className={cn('h-8 px-0 sm:px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
                filter === value
                  ? 'bg-accent/10 border-accent/30 text-accent'
                  : 'bg-surface-2 border-line text-muted hover:bg-surface-2')}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <ScrollArea>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                {['رقم الفاتورة', 'العميل (المشتري)', 'الكاشير (البائع)', 'التاريخ', 'الأصناف', 'أجهزة', 'منتجات', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة', ''].map((h, i) => (
                  <th key={i} className={cn('px-4 py-3 text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap text-right', i >= 3 && i !== 4 && 'text-center')}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-line">
                    {Array.from({ length: 12 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-surface-2 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-16 text-center text-muted">
                    <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد فواتير بيع</p>
                    <button onClick={() => setShowCreate(true)} className="mt-3 text-xs text-accent hover:underline">
                      إنشاء فاتورة جديدة
                    </button>
                  </td>
                </tr>
              ) : paginated.map(inv => (
                <tr key={inv.id} className={cn(
                  'border-b border-line hover:bg-surface-2 transition-colors',
                  inv.status === 'cancelled' && '[&>td:not(:last-child)_*]:text-danger! [&>td:not(:last-child)]:text-danger',
                )}>
                  {/* رقم الفاتورة */}
                  <td className="px-4 py-3">
                    <p className="font-mono text-sm font-bold text-fg whitespace-nowrap">{inv.invoice_number}</p>
                  </td>
                  {/* العميل (المشتري) */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Users size={12} className="text-muted flex-shrink-0" />
                      <span className="text-sm text-fg">{inv.customer_name ?? 'نقدي'}</span>
                    </div>
                  </td>
                  {/* الكاشير (البائع) */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <UserCheck size={12} className="text-success flex-shrink-0" />
                      <span className="text-sm font-medium text-success">{inv.created_by_name}</span>
                    </div>
                  </td>
                  {/* التاريخ */}
                  <td className="px-4 py-3 text-sm text-muted whitespace-nowrap text-center">
                    {formatDate(inv.invoice_date)}
                  </td>
                  {/* الأصناف */}
                  <td className="px-4 py-3 text-sm text-fg min-w-[160px] max-w-[260px]">
                    {inv.item_names.length === 0
                      ? <span className="text-muted">—</span>
                      : inv.item_names.map((name, i) => <p key={i} className="truncate" title={name}>{name}</p>)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <Smartphone size={11} /> {inv.devices_count}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <Tag size={11} /> {inv.products_count}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-bold text-fg whitespace-nowrap">
                    <Sensitive kind="revenue">{fmt(inv.total_amount)} ج</Sensitive>
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-semibold text-success whitespace-nowrap">
                    <Sensitive kind="revenue">{fmt(inv.paid_amount)} ج</Sensitive>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('text-sm font-bold whitespace-nowrap',
                      inv.remaining > 0 ? 'text-danger' : 'text-muted')}>
                      <Sensitive kind="revenue">{fmt(inv.remaining)} ج</Sensitive>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS_MAP[inv.status]?.variant ?? 'neutral'}>
                      {STATUS_MAP[inv.status]?.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-center">
                      {inv.status === 'confirmed' && (
                        <button title={isPaid(inv) ? 'مسددة بالكامل' : 'تسجيل دفعة'} onClick={() => setPayInvoice(inv)}
                          disabled={isPaid(inv)}
                          className="h-8 px-2.5 rounded-lg border border-line bg-surface text-xs font-medium text-muted hover:bg-success/10 hover:text-success hover:border-success/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1">
                          <Banknote size={12} />
                          {inv.remaining > 0 ? <Sensitive kind="revenue" fallback="دفع">{`${inv.remaining.toLocaleString('ar-EG')} ج`}</Sensitive> : 'مسدد'}
                        </button>
                      )}
                      <button title="عرض" onClick={() => setDetailId(inv.id)}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
                        <Eye size={13} />
                      </button>
                      {inv.status !== 'cancelled' && (
                        <button
                          title={inv.status === 'confirmed' ? 'إلغاء وإرجاع المخزون' : 'إلغاء'}
                          onClick={() => setConfirmCancel(inv)}
                          disabled={cancelMutation.isPending}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors disabled:opacity-50">
                          <XCircle size={13} />
                        </button>
                      )}
                      {inv.status === 'draft' && (
                        <button title="حذف" onClick={() => setConfirmDelete(inv)}
                          disabled={deleteMutation.isPending}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors disabled:opacity-50">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
        <div className="flex items-center justify-between px-4 py-3 border-t border-line">
          <p className="text-sm text-muted">
            عرض <span className="font-semibold text-fg">{filtered.length}</span> من{' '}
            <span className="font-semibold text-fg">{invoices.length}</span> فاتورة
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

      {showCreate && (
        <CreateSaleModal
          initialDeviceId={autoDeviceId ?? undefined}
          initialProductId={autoProductId ?? undefined}
          onClose={() => { setShowCreate(false); setAutoDeviceId(null); setAutoProductId(null) }}
          onSold={setDetailId}
        />
      )}
      {detailId   && <SaleDrawer invoiceId={detailId} onClose={() => setDetailId(null)} />}
      {payInvoice && (
        <AddPaymentModal
          invoiceId={payInvoice.id}
          invoiceNumber={payInvoice.invoice_number}
          partyId={payInvoice.customer_id ?? ''}
          partyName={payInvoice.customer_name ?? 'عميل نقدي'}
          partyType="customer"
          paymentType="sale"
          remaining={payInvoice.remaining}
          onClose={() => setPayInvoice(null)}
        />
      )}

      {confirmCancel && (
        <ConfirmModal
          title={confirmCancel.status === 'confirmed' ? 'إلغاء فاتورة مؤكدة' : 'إلغاء مسودة'}
          message={
            confirmCancel.status === 'confirmed'
              ? `إلغاء فاتورة مؤكدة سيُرجع الأجهزة والمنتجات للمخزون.\nهل أنت متأكد من إلغاء ${confirmCancel.invoice_number}؟`
              : `هل أنت متأكد من إلغاء ${confirmCancel.invoice_number}؟`
          }
          confirmText="إلغاء"
          variant="warning"
          loading={cancelMutation.isPending}
          onConfirm={() => void handleCancel(confirmCancel)}
          onCancel={() => setConfirmCancel(null)}
        />
      )}
      {confirmDelete && (
        <ConfirmModal
          title="حذف الفاتورة"
          message={`هل أنت متأكد من حذف الفاتورة ${confirmDelete.invoice_number}؟`}
          confirmText="حذف"
          loading={deleteMutation.isPending}
          onConfirm={() => void handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  )
}
