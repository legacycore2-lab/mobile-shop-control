import { ScrollArea } from '@/components/shared/ScrollArea'
import { formatDate } from '@/lib/dateKey'
import { exportToExcel, visibleExportHeaders, CUSTOMER_EXPORT_HEADERS } from '@/lib/exportUtils'
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import {
  Search, Plus, Download, Phone, MapPin,
  TrendingUp, Users, UserCheck, UserX,
  Eye, Pencil, Trash2, ChevronLeft, ChevronRight,
  ShoppingBag,
} from 'lucide-react'
import {
  useCustomers, useCustomerStats,
  useCreateCustomer, useUpdateCustomer, useDeleteCustomer,
} from '@/hooks/useCustomers'
import { useAuth } from '@/lib/auth'
import type { Customer } from '@/types/database'
import { cn } from '@/lib/cn'
import { StatCard } from '@/components/shared/StatCard'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility, usePermissions } from '@/hooks/usePermissions'

type FilterStatus = 'all' | 'active' | 'inactive'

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
function CustomerModal({ customer, onClose }: {
  customer: Customer | null
  onClose: () => void
}) {
  const { profile } = useAuth()
  const createMutation = useCreateCustomer()
  const updateMutation = useUpdateCustomer()

  const [form, setForm] = useState<FormState>(
    customer
      ? { name: customer.name, phone: customer.phone ?? '', address: customer.address ?? '',
          opening_balance: String(customer.opening_balance), notes: customer.notes ?? '',
          is_active: customer.is_active }
      : EMPTY_FORM
  )
  const [error, setError] = useState('')

  const set = (k: keyof FormState, v: string | boolean) =>
    setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      if (customer) {
        await updateMutation.mutateAsync({ id: customer.id, form: {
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
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-fg">
              {customer ? 'تعديل عميل' : 'إضافة عميل جديد'}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {customer ? `تعديل بيانات ${customer.name}` : 'أدخل بيانات العميل الجديد'}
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

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">
                اسم العميل <span className="text-danger">*</span>
              </label>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="مثال: أحمد محمد علي" required
                className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-fg">رقم التليفون</label>
                <input value={form.phone} onChange={e => set('phone', e.target.value)}
                  placeholder="01XXXXXXXXX" dir="ltr"
                  className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all text-right" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-fg">الرصيد الافتتاحي</label>
                <input type="number" min="0" value={form.opening_balance}
                  onChange={e => set('opening_balance', e.target.value)} placeholder="0"
                  className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">العنوان</label>
              <input value={form.address} onChange={e => set('address', e.target.value)}
                placeholder="المدينة، الحي، الشارع"
                className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-fg">ملاحظات</label>
              <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
                placeholder="أي ملاحظات إضافية..." rows={3}
                className="border border-line rounded-lg px-3 py-2 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all resize-none" />
            </div>

            {customer && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.is_active}
                  onChange={e => set('is_active', e.target.checked)}
                  className="w-4 h-4 accent-accent cursor-pointer" />
                <span className="text-sm text-fg">عميل نشط</span>
              </label>
            )}

            {error && (
              <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger">
                {error}
              </div>
            )}
          </div>

          <div className="flex gap-3 justify-end px-6 py-4 border-t border-line">
            <button type="button" onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors">
              إلغاء
            </button>
            <button type="submit" disabled={loading}
              className="h-9 px-5 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-50 flex items-center gap-2">
              {loading && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
              {customer ? 'حفظ التعديلات' : 'إضافة العميل'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────
export function CustomersPage() {
  const vis = useNumberVisibility()
  const { canView } = usePermissions()
  const navigate = useNavigate()
  const { data: customers = [], isLoading } = useCustomers()
  const { data: stats } = useCustomerStats()
  const deleteMutation = useDeleteCustomer()

  const [search,   setSearch]   = useState('')
  const [filter,   setFilter]   = useState<FilterStatus>('all')
  const [page,     setPage]     = useState(1)
  const [modal,    setModal]    = useState<'add' | 'edit' | null>(null)
  const [selected, setSelected] = useState<Customer | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  const filtered = useMemo(() => customers.filter(c => {
    const q = search.toLowerCase()
    const matchSearch = !q || c.name.toLowerCase().includes(q) || (c.phone ?? '').includes(q)
    const matchFilter =
      filter === 'all' ||
      (filter === 'active'   &&  c.is_active) ||
      (filter === 'inactive' && !c.is_active)
    return matchSearch && matchFilter
  }), [customers, search, filter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openEdit(c: Customer) { setSelected(c); setModal('edit') }
  function closeModal()          { setModal(null); setSelected(null) }

  async function handleDelete(id: string) {
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return
    await deleteMutation.mutateAsync(id)
  }

  const STATS_CONFIG = [
    { label:'إجمالي العملاء',  value: stats?.total    ?? 0,   icon: Users,      colorClass:'text-accent',   bgClass:'bg-accent/10'    },
    { label:'عملاء نشطون',     value: stats?.active   ?? 0,   icon: UserCheck,  colorClass:'text-success',  bgClass:'bg-success/10'  },
    { label:'إجمالي الأرصدة',  value: `${(stats?.totalBalance ?? 0).toLocaleString('ar-EG')} ج`, icon: TrendingUp, colorClass:'text-accent', bgClass:'bg-accent/10' },
    { label:'غير نشطين',       value: stats?.inactive ?? 0,   icon: UserX,      colorClass:'text-accent-2-ink',  bgClass:'bg-accent-2/10'  },
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">العملاء</h1>
          <p className="text-sm text-muted mt-0.5">إدارة بيانات وحسابات العملاء</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportToExcel('customers', visibleExportHeaders(CUSTOMER_EXPORT_HEADERS, vis), filtered)} className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors flex items-center gap-2">
            <Download size={14} /> تصدير
          </button>
          <button onClick={() => setModal('add')}
            className="h-9 px-4 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center gap-2">
            <Plus size={14} /> عميل جديد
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
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="بحث بالاسم أو التليفون..."
            className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'active', 'inactive'] as const).map((v) => (
            <button key={v} onClick={() => { setFilter(v); setPage(1) }}
              className={cn('h-8 px-3 text-xs font-medium rounded-lg border transition-colors',
                filter === v
                  ? 'bg-accent/10 border-accent/30 text-accent'
                  : 'bg-surface-2 border-line text-muted hover:bg-surface-2')}>
              {v === 'all' ? 'الكل' : v === 'active' ? 'نشط' : 'غير نشط'}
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
                {['#','اسم العميل','التليفون','العنوان','الرصيد','المشتريات','الحالة','إجراءات'].map((h, i) => (
                  <th key={h} className={cn('px-4 py-3 text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap text-right', i >= 4 && 'text-center')}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="border-b border-line">
                    {Array.from({ length: 8 }).map((_, jdx) => (
                      <td key={jdx} className="px-4 py-3">
                        <div className="h-4 bg-surface-2 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center text-muted">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    <p>لا توجد عملاء</p>
                  </td>
                </tr>
              ) : paginated.map((c, i) => (
                <tr key={c.id} className="border-b border-line hover:bg-surface-2 transition-colors">
                  <td className="px-4 py-3 text-xs text-muted font-mono">
                    {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-fg">{c.name}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {formatDate(c.created_at)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Phone size={12} className="text-muted" />
                      <span className="font-mono text-xs text-fg">{c.phone ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <MapPin size={12} className="text-muted flex-shrink-0" />
                      <span className="text-xs text-muted truncate max-w-36">{c.address ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('font-semibold text-sm', (c.opening_balance ?? 0) > 0 ? 'text-accent' : 'text-muted')}>
                      <Sensitive kind="balances">{(c.opening_balance ?? 0).toLocaleString('ar-EG')} ج</Sensitive>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-muted">
                      <ShoppingBag size={12} />
                      <span className="text-xs">0</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
                      c.is_active
                        ? 'bg-success/10 text-success border-success/30'
                        : 'bg-danger/10 text-danger border-danger/30')}>
                      <span className={cn('w-1.5 h-1.5 rounded-full', c.is_active ? 'bg-success' : 'bg-danger')} />
                      {c.is_active ? 'نشط' : 'موقوف'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 justify-center">
                      {canView('ledger') && (
                        <button title="كشف الحساب" onClick={() => navigate(`/ledger/customer/${c.id}`)}
                          className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
                          <Eye size={13} />
                        </button>
                      )}
                      <button title="تعديل" onClick={() => openEdit(c)}
                        className="w-7 h-7 rounded-lg border border-line bg-surface flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent hover:border-accent/30 transition-colors">
                        <Pencil size={13} />
                      </button>
                      <button title="حذف" onClick={() => handleDelete(c.id)}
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
            <span className="font-semibold text-fg">{customers.length}</span> عميل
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

      {modal && (
        <CustomerModal
          customer={modal === 'edit' ? selected : null}
          onClose={closeModal}
        />
      )}
      {confirmDel && (
        <ConfirmModal
          title="حذف العميل"
          message="هل أنت متأكد من حذف هذا العميل؟"
          confirmText="حذف"
          loading={deleteMutation.isPending}
          onConfirm={async () => { await deleteMutation.mutateAsync(confirmDel); setConfirmDel(null) }}
          onCancel={() => setConfirmDel(null)}
        />
      )}
    </div>
  )
}
