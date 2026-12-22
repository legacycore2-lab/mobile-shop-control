import { ScrollArea } from '@/components/shared/ScrollArea'
import { formatDate } from '@/lib/dateKey'
import { exportToExcel, visibleExportHeaders, SUPPLIER_EXPORT_HEADERS } from '@/lib/exportUtils'
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import {
  Search, Plus, Download, Phone, MapPin,
  TrendingUp, Users, CheckCircle, XCircle,
  Eye, Pencil, Trash2, ChevronLeft, ChevronRight,
} from 'lucide-react'
import {
  useSuppliers, useSupplierStats,
  useCreateSupplier, useUpdateSupplier, useDeleteSupplier,
} from '@/hooks/useSuppliers'
import { useAuth } from '@/lib/auth'
import type { Supplier } from '@/types/database'
import { cn } from '@/lib/cn'
import { StatCard } from '@/components/shared/StatCard'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility, usePermissions } from '@/hooks/usePermissions'

// ── Types ────────────────────────────────────────────────────────────────────
type FilterStatus = 'all' | 'active' | 'inactive' | 'individual'

interface FormState {
  name: string
  phone: string
  address: string
  opening_balance: string
  notes: string
  is_active: boolean
}

const EMPTY_FORM: FormState = {
  name: '', phone: '', address: '',
  opening_balance: '0', notes: '', is_active: true,
}

const PAGE_SIZE = 10

// ── Stat Card ────────────────────────────────────────────────────────────────

// ── Modal ────────────────────────────────────────────────────────────────────
function SupplierModal({ supplier, onClose }: {
  supplier: Supplier | null
  onClose: () => void
}) {
  const { profile } = useAuth()
  const createMutation = useCreateSupplier()
  const updateMutation = useUpdateSupplier()

  const [form, setForm] = useState<FormState>(
    supplier
      ? { name: supplier.name, phone: supplier.phone ?? '', address: supplier.address ?? '',
          opening_balance: String(supplier.opening_balance), notes: supplier.notes ?? '',
          is_active: supplier.is_active }
      : EMPTY_FORM
  )
  const [error, setError] = useState('')

  const set = (k: keyof FormState, v: string | boolean) =>
    setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      if (supplier) {
        await updateMutation.mutateAsync({ id: supplier.id, form: {
          ...form, opening_balance: Number(form.opening_balance),
        }})
      } else {
        await createMutation.mutateAsync({
          ...form,
          opening_balance: Number(form.opening_balance),
          created_by: profile?.id ?? '',
        })
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ')
    }
  }

  const loading = createMutation.isPending || updateMutation.isPending

  return (
    <div
      className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-surface rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-fg">
              {supplier ? 'تعديل مورد' : 'إضافة مورد جديد'}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {supplier ? `تعديل بيانات ${supplier.name}` : 'أدخل بيانات المورد الجديد'}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-muted hover:text-muted transition-colors">
            ✕
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 flex flex-col gap-4">
            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">
                اسم المورد <span className="text-danger">*</span>
              </label>
              <input
                value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="مثال: شركة النور للتوريدات" required
                className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
              />
            </div>

            {/* Phone + Balance */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-fg">رقم التليفون</label>
                <input
                  value={form.phone} onChange={e => set('phone', e.target.value)}
                  placeholder="01XXXXXXXXX" dir="ltr"
                  className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all text-right"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-fg">الرصيد الافتتاحي</label>
                <input
                  type="number" min="0" value={form.opening_balance}
                  onChange={e => set('opening_balance', e.target.value)}
                  placeholder="0"
                  className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
                />
              </div>
            </div>

            {/* Address */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">العنوان</label>
              <input
                value={form.address} onChange={e => set('address', e.target.value)}
                placeholder="المدينة، الحي، الشارع"
                className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
              />
            </div>

            {/* Notes */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">ملاحظات</label>
              <textarea
                value={form.notes} onChange={e => set('notes', e.target.value)}
                placeholder="أي ملاحظات إضافية..." rows={3}
                className="border border-line rounded-lg px-3 py-2 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all resize-none"
              />
            </div>

            {/* Active toggle */}
            {supplier && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.is_active}
                  onChange={e => set('is_active', e.target.checked)}
                  className="w-4 h-4 accent-accent cursor-pointer" />
                <span className="text-sm text-fg">مورد نشط</span>
              </label>
            )}

            {error && (
              <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger">
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-3 justify-end px-6 py-4 border-t border-line">
            <button type="button" onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors">
              إلغاء
            </button>
            <button type="submit" disabled={loading}
              className="h-9 px-5 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-50 flex items-center gap-2">
              {loading && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
              {supplier ? 'حفظ التعديلات' : 'إضافة المورد'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────
export function SuppliersPage() {
  const vis = useNumberVisibility()
  const { canView } = usePermissions()
  const navigate = useNavigate()
  const { data: suppliers = [], isLoading } = useSuppliers()
  const { data: stats } = useSupplierStats()
  const deleteMutation = useDeleteSupplier()

  const [search,      setSearch]      = useState('')
  const [filter,      setFilter]      = useState<FilterStatus>('all')
  const [page,        setPage]        = useState(1)
  const [modal,       setModal]       = useState<'add' | 'edit' | null>(null)
  const [selected,    setSelected]    = useState<Supplier | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return suppliers.filter(s => {
      const q = search.toLowerCase()
      const matchSearch = !q || s.name.toLowerCase().includes(q) || (s.phone ?? '').includes(q)
      const matchFilter = s.is_individual
        ? filter === 'individual'
        : filter === 'all' ||
          (filter === 'active'   &&  s.is_active) ||
          (filter === 'inactive' && !s.is_active)
      return matchSearch && matchFilter
    })
  }, [suppliers, search, filter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openAdd()         { setSelected(null);    setModal('add')  }
  function openEdit(s: Supplier) { setSelected(s);   setModal('edit') }
  function closeModal()      { setModal(null);        setSelected(null) }

  async function handleDelete(id: string) {
    if (!confirm('هل أنت متأكد من حذف هذا المورد؟')) return
    await deleteMutation.mutateAsync(id)
  }

  const STATS_CONFIG = [
    { label:'إجمالي الموردين',  value: stats?.total    ?? 0,   icon: Users,        colorClass:'text-accent',   bgClass:'bg-accent/10'   },
    { label:'موردون نشطون',     value: stats?.active   ?? 0,   icon: CheckCircle,  colorClass:'text-success',  bgClass:'bg-success/10'  },
    { label:'إجمالي الأرصدة',   value: `${(stats?.totalBalance ?? 0).toLocaleString('ar-EG')} ج`, icon: TrendingUp, colorClass:'text-accent', bgClass:'bg-accent/10' },
    { label:'غير نشطين',        value: stats?.inactive ?? 0,   icon: XCircle,      colorClass:'text-accent-2-ink',  bgClass:'bg-accent-2/10'  },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">الموردون</h1>
          <p className="text-sm text-muted mt-0.5">إدارة بيانات وحسابات الموردين</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportToExcel('suppliers', visibleExportHeaders(SUPPLIER_EXPORT_HEADERS, vis), filtered)} className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors flex items-center gap-2">
            <Download size={14} /> تصدير Excel
          </button>
          <button onClick={openAdd}
            className="h-9 px-4 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center gap-2">
            <Plus size={14} /> مورد جديد
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STATS_CONFIG.filter(s => vis.balances || (s.label !== 'إجمالي الأرصدة')).map(s => <StatCard key={s.label} {...s} />)}
      </div>

      {/* Toolbar */}
      <div className="bg-surface border border-line rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث بالاسم أو التليفون..."
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
          />
        </div>
        <div className="flex gap-1.5">
          {([['all','الكل'], ['active','نشط'], ['inactive','غير نشط'], ['individual','أشخاص عاديين']] as const).map(([v, l]) => (
            <button key={v} onClick={() => { setFilter(v); setPage(1) }}
              className={cn(
                'h-8 px-3 text-xs font-medium rounded-lg border transition-colors',
                filter === v
                  ? 'bg-accent/10 border-accent/30 text-accent'
                  : 'bg-surface-2 border-line text-muted hover:bg-surface-2',
              )}>
              {l}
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
                {['#','اسم المورد','التليفون','العنوان','الرصيد الافتتاحي','الحالة','ملاحظات','إجراءات'].map((h, i) => (
                  <th key={h} className={cn('px-4 py-3 text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap', i >= 4 && 'text-center')}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-line">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-surface-2 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center text-muted">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    <p>لا توجد موردون</p>
                  </td>
                </tr>
              ) : paginated.map((s, i) => (
                <tr key={s.id} className="border-b border-line hover:bg-surface-2 transition-colors">
                  <td className="px-4 py-3 text-xs text-muted font-mono">
                    {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-fg">{s.name}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {formatDate(s.created_at)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Phone size={12} className="text-muted" />
                      <span className="font-mono text-xs text-fg">{s.phone ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <MapPin size={12} className="text-muted flex-shrink-0" />
                      <span className="text-xs text-muted truncate max-w-36">{s.address ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('font-semibold text-sm', s.opening_balance > 0 ? 'text-accent' : 'text-muted')}>
                      <Sensitive kind="balances">{(s.opening_balance ?? 0).toLocaleString('ar-EG')} ج</Sensitive>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
                      s.is_active
                        ? 'bg-success/10 text-success border-success/30'
                        : 'bg-danger/10   text-danger   border-danger/30')}>
                      <span className={cn('w-1.5 h-1.5 rounded-full', s.is_active ? 'bg-success' : 'bg-danger')} />
                      {s.is_active ? 'نشط' : 'موقوف'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted max-w-36">
                    <p className="truncate">{s.notes || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 justify-center">
                      {canView('ledger') && (
                        <button title="كشف الحساب" onClick={() => navigate(`/ledger/supplier/${s.id}`)}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
                          <Eye size={13} />
                        </button>
                      )}
                      <button title="تعديل" onClick={() => openEdit(s)}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent hover:border-accent/30 transition-colors">
                        <Pencil size={13} />
                      </button>
                      <button title="حذف" onClick={() => handleDelete(s.id)}
                        disabled={deleteMutation.isPending}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors disabled:opacity-50">
                        <Trash2 size={13} />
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
            <span className="font-semibold text-fg">{suppliers.filter(s => s.is_individual === (filter === 'individual')).length}</span> {filter === 'individual' ? 'شخص' : 'مورد'}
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

      {/* Modal */}
      {modal && (
        <SupplierModal
          supplier={modal === 'edit' ? selected : null}
          onClose={closeModal}
        />
      )}
      {confirmDel && (
        <ConfirmModal
          title="حذف المورد"
          message="هل أنت متأكد من حذف هذا المورد؟"
          confirmText="حذف"
          loading={deleteMutation.isPending}
          onConfirm={async () => { await deleteMutation.mutateAsync(confirmDel); setConfirmDel(null) }}
          onCancel={() => setConfirmDel(null)}
        />
      )}
    </div>
  )
}
