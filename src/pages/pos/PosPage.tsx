// src/pages/pos/PosPage.tsx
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
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">نقطة البيع</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">فواتير البيع وإدارة المبيعات</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="h-9 px-4 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white transition-colors flex items-center gap-2">
          <Plus size={14} /> فاتورة بيع جديدة
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.filter(s => vis.revenue || (s.label !== 'إجمالي المبيعات' && s.label !== 'المتبقي للتحصيل')).map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث برقم الفاتورة أو اسم العميل أو الكاشير..."
            className="w-full h-9 pr-9 pl-3 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {FILTER_TABS.map(({ value, label }) => (
            <button key={value} onClick={() => { setFilter(value); setPage(1) }}
              className={cn('h-8 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
                filter === value
                  ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400'
                  : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700')}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                {['رقم الفاتورة', 'العميل (المشتري)', 'الكاشير (البائع)', 'التاريخ', 'الأصناف', 'أجهزة', 'منتجات', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة', ''].map((h, i) => (
                  <th key={i} className={cn('px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap text-right', i >= 3 && i !== 4 && 'text-center')}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                    {Array.from({ length: 12 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-16 text-center text-gray-400 dark:text-gray-600">
                    <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد فواتير بيع</p>
                    <button onClick={() => setShowCreate(true)} className="mt-3 text-xs text-blue-600 dark:text-blue-400 hover:underline">
                      إنشاء فاتورة جديدة
                    </button>
                  </td>
                </tr>
              ) : paginated.map(inv => (
                <tr key={inv.id} className={cn(
                  'border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors',
                  inv.status === 'cancelled' && '[&>td:not(:last-child)_*]:text-red-600! [&>td:not(:last-child)]:text-red-600 dark:[&>td:not(:last-child)_*]:text-red-400! dark:[&>td:not(:last-child)]:text-red-400',
                )}>
                  {/* رقم الفاتورة */}
                  <td className="px-4 py-3">
                    <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">{inv.invoice_number}</p>
                  </td>
                  {/* العميل (المشتري) */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Users size={12} className="text-gray-400 dark:text-gray-600 flex-shrink-0" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{inv.customer_name ?? 'نقدي'}</span>
                    </div>
                  </td>
                  {/* الكاشير (البائع) */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <UserCheck size={12} className="text-green-500 dark:text-green-400 flex-shrink-0" />
                      <span className="text-sm font-medium text-green-700 dark:text-green-400">{inv.created_by_name}</span>
                    </div>
                  </td>
                  {/* التاريخ */}
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap text-center">
                    {formatDate(inv.invoice_date)}
                  </td>
                  {/* الأصناف */}
                  <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 min-w-[160px] max-w-[260px]">
                    {inv.item_names.length === 0
                      ? <span className="text-gray-300 dark:text-gray-600">—</span>
                      : inv.item_names.map((name, i) => <p key={i} className="truncate" title={name}>{name}</p>)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                      <Smartphone size={11} /> {inv.devices_count}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-purple-400">
                      <Tag size={11} /> {inv.products_count}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-bold text-gray-900 dark:text-white whitespace-nowrap">
                    <Sensitive kind="revenue">{fmt(inv.total_amount)} ج</Sensitive>
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-semibold text-green-600 dark:text-green-400 whitespace-nowrap">
                    <Sensitive kind="revenue">{fmt(inv.paid_amount)} ج</Sensitive>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('text-sm font-bold whitespace-nowrap',
                      inv.remaining > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-400 dark:text-gray-600')}>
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
                          className="h-8 px-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-medium text-gray-500 dark:text-gray-400 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-600 dark:hover:text-green-400 hover:border-green-200 dark:hover:border-green-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1">
                          <Banknote size={12} />
                          {inv.remaining > 0 ? <Sensitive kind="revenue" fallback="دفع">{`${inv.remaining.toLocaleString('ar-EG')} ج`}</Sensitive> : 'مسدد'}
                        </button>
                      )}
                      <button title="عرض" onClick={() => setDetailId(inv.id)}
                        className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                        <Eye size={13} />
                      </button>
                      {inv.status !== 'cancelled' && (
                        <button
                          title={inv.status === 'confirmed' ? 'إلغاء وإرجاع المخزون' : 'إلغاء'}
                          onClick={() => setConfirmCancel(inv)}
                          disabled={cancelMutation.isPending}
                          className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-colors disabled:opacity-50">
                          <XCircle size={13} />
                        </button>
                      )}
                      {inv.status === 'draft' && (
                        <button title="حذف" onClick={() => setConfirmDelete(inv)}
                          disabled={deleteMutation.isPending}
                          className="w-7 h-7 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-colors disabled:opacity-50">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            عرض <span className="font-semibold text-gray-900 dark:text-white">{filtered.length}</span> من{' '}
            <span className="font-semibold text-gray-900 dark:text-white">{invoices.length}</span> فاتورة
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors">
                <ChevronRight size={14} />
              </button>
              <span className="text-sm text-gray-700 dark:text-gray-300 px-2">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors">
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
