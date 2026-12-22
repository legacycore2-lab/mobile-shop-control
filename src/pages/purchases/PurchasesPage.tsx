// src/pages/purchases/PurchasesPage.tsx
import { ScrollArea } from '@/components/shared/ScrollArea'
import { formatDate } from '@/lib/dateKey'
import { useState, useMemo } from 'react'
import {
  Search, Plus, Package, Truck, DollarSign, CheckCircle, Clock, XCircle,
  ChevronLeft, ChevronRight, Trash2, Eye, FileText, CreditCard, Smartphone, Tag, Banknote, Pencil, UserCheck,
} from 'lucide-react'
import {
  usePurchases, usePurchaseStats, useConfirmPurchase, useCancelPurchase, useDeletePurchase,
} from '@/hooks/usePurchases'
import { Badge }          from '@/components/ui/Badge'
import { SimplePayModal } from '@/pages/payments/SimplePayModal'
import { StatCard }       from '@/components/shared/StatCard'
import { ConfirmModal }   from '@/components/ui/ConfirmModal'
import { cn }             from '@/lib/cn'
import { PurchaseInvoiceDrawer } from './InvoiceDrawer'
import { CreatePurchaseModal }   from './CreatePurchaseModal'
import { EditPurchaseModal }     from './EditPurchaseModal'
import { STATUS_MAP, PAGE_SIZE, type FilterStatus } from './constants'
import { fmt }            from '@/lib/fmt'
import type { PurchaseInvoiceView, InvoiceStatus } from '@/types/database'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'

export function PurchasesPage() {
  const vis = useNumberVisibility()
  const { data: invoices = [], isLoading } = usePurchases()
  const { data: stats }                    = usePurchaseStats()
  const deleteMutation                     = useDeletePurchase()

  const [search,         setSearch]        = useState('')
  const [filter,         setFilter]        = useState<FilterStatus>('all')
  const [page,           setPage]          = useState(1)
  const [showCreate,     setShowCreate]    = useState(false)
  const [editId,         setEditId]        = useState<string | null>(null)
  const [detailId,       setDetailId]      = useState<string | null>(null)
  const [payInvoice,     setPayInvoice]    = useState<PurchaseInvoiceView | null>(null)
  const [confirmDelete,  setConfirmDelete] = useState<{ id: string; number: string } | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return invoices.filter(inv => {
      const matchSearch = !q ||
        inv.invoice_number.toLowerCase().includes(q) ||
        inv.supplier_name.toLowerCase().includes(q) ||
        inv.created_by_name.toLowerCase().includes(q)
      const matchFilter = filter === 'all' || inv.status === filter
      return matchSearch && matchFilter
    })
  }, [invoices, search, filter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  async function handleDelete() {
    if (!confirmDelete) return
    await deleteMutation.mutateAsync(confirmDelete.id)
    setConfirmDelete(null)
  }

  const STATS = [
    { label: 'إجمالي الفواتير',   value: stats?.total      ?? 0, sub: `${stats?.confirmed ?? 0} مؤكدة`, icon: FileText,   color: 'blue'   as const },
    { label: 'مسودات',            value: stats?.draft       ?? 0,                                              icon: Clock,      color: 'amber'  as const },
    { label: 'إجمالي المشتريات',  value: `${fmt(stats?.totalSpent ?? 0)} ج`, sub: 'من الفواتير المؤكدة', icon: DollarSign, color: 'purple' as const },
    { label: 'المتبقي (مديونية)', value: `${fmt(stats?.totalDue  ?? 0)} ج`, sub: `مدفوع: ${fmt(stats?.totalPaid ?? 0)} ج`, icon: CreditCard, color: (stats?.totalDue ?? 0) > 0 ? 'red' as const : 'green' as const },
  ]

  const FILTER_TABS: { value: FilterStatus; label: string }[] = [
    { value: 'all',       label: 'الكل'    },
    { value: 'draft',     label: 'مسودات' },
    { value: 'confirmed', label: 'مؤكدة'  },
    { value: 'cancelled', label: 'ملغاة'  },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">المشتريات</h1>
          <p className="text-sm text-muted mt-0.5">فواتير الشراء من الموردين</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="h-9 px-4 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center gap-2">
          <Plus size={14} /> فاتورة جديدة
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS.filter(s => vis.cost || (s.label !== 'إجمالي المشتريات' && s.label !== 'المتبقي (مديونية)')).map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث برقم الفاتورة أو المورد أو المستلم..."
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {FILTER_TABS.map(({ value, label }) => (
            <button key={value} onClick={() => { setFilter(value); setPage(1) }}
              className={cn('h-8 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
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
                {['رقم الفاتورة', 'المورد (البائع)', 'المستلم (المشتري)', 'التاريخ', 'الأصناف', 'الأجهزة', 'المنتجات', 'الإجمالي', 'المدفوع', 'المتبقي', 'الحالة', ''].map((h, i) => (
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
                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد فواتير</p>
                    <button onClick={() => setShowCreate(true)} className="mt-3 text-xs text-accent hover:underline">
                      إنشاء فاتورة جديدة
                    </button>
                  </td>
                </tr>
              ) : paginated.map(inv => {
                const st = STATUS_MAP[inv.status]
                return (
                  <tr key={inv.id} className={cn(
                  'border-b border-line hover:bg-surface-2 transition-colors',
                  inv.status === 'cancelled' && '[&>td:not(:last-child)_*]:text-danger! [&>td:not(:last-child)]:text-danger',
                )}>
                    {/* رقم الفاتورة */}
                    <td className="px-4 py-3">
                      <p className="font-mono text-sm font-bold text-fg whitespace-nowrap">{inv.invoice_number}</p>
                    </td>
                    {/* المورد (البائع) */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Truck size={12} className="text-muted flex-shrink-0" />
                        <span className="text-sm text-fg">{inv.supplier_name}</span>
                      </div>
                    </td>
                    {/* المستلم (المشتري من المورد) */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <UserCheck size={12} className="text-accent flex-shrink-0" />
                        <span className="text-sm font-medium text-accent">{inv.created_by_name}</span>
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
                      <Sensitive kind="cost">{fmt(inv.total_amount)} ج</Sensitive>
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-semibold text-success whitespace-nowrap">
                      <Sensitive kind="cost">{fmt(inv.paid_amount)} ج</Sensitive>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('text-sm font-bold whitespace-nowrap',
                        inv.remaining > 0 ? 'text-danger' :
                        inv.remaining < 0 ? 'text-accent' :
                        'text-muted')}>
                        <Sensitive kind="cost">{inv.remaining < 0 ? `رصيد دائن ${fmt(Math.abs(inv.remaining))} ج` : `${fmt(inv.remaining)} ج`}</Sensitive>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-center">
                        <button title="عرض التفاصيل" onClick={() => setDetailId(inv.id)}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
                          <Eye size={13} />
                        </button>
                        {inv.status === 'confirmed' && (
                          <button title="تعديل الفاتورة" onClick={() => setEditId(inv.id)}
                            className="w-7 h-7 rounded-lg border border-accent-2/30 bg-accent-2/10 flex items-center justify-center text-accent-2-ink hover:bg-accent-2/15 transition-colors">
                            <Pencil size={13} />
                          </button>
                        )}
                        {inv.status === 'confirmed' && inv.remaining > 0 && (
                          <button title="تسجيل دفعة" onClick={() => setPayInvoice(inv)}
                            className="h-7 px-2 rounded-lg border border-success/30 bg-success/10 text-xs font-semibold text-success hover:bg-success/15 transition-colors flex items-center gap-1 whitespace-nowrap">
                            <Banknote size={12} />
                            <Sensitive kind="cost" fallback="دفع">{fmt(inv.remaining)} ج</Sensitive>
                          </button>
                        )}
                        {inv.status === 'draft' && (
                          <button title="حذف"
                            onClick={() => setConfirmDelete({ id: inv.id, number: inv.invoice_number })}
                            disabled={deleteMutation.isPending}
                            className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors disabled:opacity-50">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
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

      {showCreate  && <CreatePurchaseModal onClose={() => setShowCreate(false)} />}
      {editId      && <EditPurchaseModal invoiceId={editId} onClose={() => setEditId(null)} />}
      {detailId    && <PurchaseInvoiceDrawer invoiceId={detailId} onClose={() => setDetailId(null)} />}
      {payInvoice  && (
        <SimplePayModal
          invoiceId={payInvoice.id}
          invoiceNumber={payInvoice.invoice_number}
          partyId={payInvoice.supplier_id}
          partyName={payInvoice.supplier_name}
          partyType="supplier"
          paymentType="purchase"
          remaining={payInvoice.remaining}
          onClose={() => setPayInvoice(null)}
        />
      )}
      {confirmDelete && (
        <ConfirmModal
          title="حذف الفاتورة"
          message={`هل أنت متأكد من حذف الفاتورة ${confirmDelete.number}؟`}
          confirmText="حذف"
          loading={deleteMutation.isPending}
          onConfirm={() => void handleDelete()}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  )
}
