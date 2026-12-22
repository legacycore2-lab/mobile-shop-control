// src/pages/payments/PartyStatementPage.tsx
import { FitText } from '@/components/shared/FitText'
import { printHtml } from '@/lib/printWindow'
import { formatDate } from '@/lib/dateKey'
import { DateInput } from '@/components/ui/DateInput'
import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Printer, DollarSign, FileText,
  TrendingDown, TrendingUp, Truck, Users,
  CheckCircle, AlertCircle, ChevronDown, ChevronUp, Smartphone, Tag, Pencil,
} from 'lucide-react'
import { useSupplierLedgerById, useCustomerLedgerById, usePaymentsByParty, useCreatePayment } from '@/hooks/usePayments'
import { useAuth } from '@/lib/auth'
import { useQuery } from '@tanstack/react-query'
import { paymentsService } from '@/services/payments.service'
import { AddPaymentModal } from './AddPaymentModal'
import { EditPaymentModal } from './EditPaymentModal'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { NoAccess } from '@/components/shared/NoAccess'
import { useNumberVisibility } from '@/hooks/usePermissions'

const METHOD_LABELS: Record<string, string> = {
  cash: 'نقدي', bank_transfer: 'تحويل بنكي', check: 'شيك', other: 'أخرى',
}

// ── Invoice type for both purchase and sale ───────────────────────────────────
interface DeviceLine {
  imei1: string; brand: string; model: string; cost_price?: number; price?: number
}
type InvoiceWithLines = InvoiceRow & {
  devices?:  DeviceLine[]
  products?: ProductLine[]
}
interface ProductLine {
  name: string; unit: string; quantity: number; unit_price: number
}
interface InvoiceRow {
  id:             string
  invoice_number: string
  invoice_date:   string
  total_amount:   number
  paid_amount:    number
  discount:       number
  remaining:      number
  status:         string
  notes:          string | null
}

// ── Print function ────────────────────────────────────────────────────────────
function printStatement(opts: {
  partyName:    string
  partyPhone:   string | null
  partyType:    'supplier' | 'customer'
  openingBal:   number
  totalInvoiced: number
  totalPaid:    number
  balance:      number
  invoices:     InvoiceRow[]
  payments:     { invoice_number: string; amount: number; payment_method: string; payment_date: string; notes: string | null }[]
}) {
  const { partyName, partyPhone, partyType, openingBal, totalInvoiced, totalPaid, balance, invoices, payments } = opts
  const isSupplier = partyType === 'supplier'
  const today = formatDate(new Date())

  const html = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>كشف حساب — ${partyName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif !important; }
    body { font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif; font-size: 13px; color: #1a1a1a; background: #fff; direction: rtl; }
    .page { padding: 24px 32px; max-width: 900px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1d4ed8; padding-bottom: 16px; margin-bottom: 20px; }
    .header-title h1 { font-size: 22px; font-weight: 800; color: #1d4ed8; }
    .header-title p { color: #6b7280; font-size: 12px; margin-top: 4px; }
    .header-info { text-align: left; }
    .header-info p { font-size: 12px; color: #374151; margin-bottom: 2px; }
    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .summary-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; }
    .summary-card .label { font-size: 11px; color: #6b7280; margin-bottom: 4px; }
    .summary-card .value { font-size: 18px; font-weight: 800; color: #1a1a1a; }
    .summary-card.balance-due    .value { color: #dc2626; }
    .summary-card.balance-ok     .value { color: #16a34a; }
    .summary-card.balance-credit  .value { color: #2563eb; }
    .section-title { font-size: 14px; font-weight: 700; color: #1d4ed8; border-bottom: 1px solid #dbeafe; padding-bottom: 6px; margin-bottom: 12px; margin-top: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #eff6ff; color: #1d4ed8; font-weight: 700; padding: 8px 10px; text-align: right; border: 1px solid #bfdbfe; }
    td { padding: 7px 10px; border: 1px solid #e5e7eb; vertical-align: middle; }
    tr:nth-child(even) td { background: #f9fafb; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 600; }
    .badge-red  { background: #fee2e2; color: #dc2626; }
    .badge-green { background: #dcfce7; color: #16a34a; }
    .balance-row { background: #eff6ff !important; font-weight: 700; }
    .balance-row td { border-top: 2px solid #1d4ed8; }
    .footer { margin-top: 32px; border-top: 1px solid #e5e7eb; padding-top: 12px; display: flex; justify-content: space-between; color: #9ca3af; font-size: 11px; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
<div class="page">

  <div class="header">
    <div class="header-title">
      <h1>كشف حساب ${isSupplier ? 'مورد' : 'عميل'}</h1>
      <p>Mobile Shop Control — نظام إدارة المحل</p>
    </div>
    <div class="header-info">
      <p><strong>${partyName}</strong></p>
      ${partyPhone ? `<p>📞 ${partyPhone}</p>` : ''}
      <p>📅 تاريخ الطباعة: ${today}</p>
    </div>
  </div>

  <div class="summary">
    <div class="summary-card">
      <div class="label">رصيد افتتاحي</div>
      <div class="value">${fmt(openingBal)} ج</div>
    </div>
    <div class="summary-card">
      <div class="label">${isSupplier ? 'إجمالي المشتريات' : 'إجمالي المبيعات'}</div>
      <div class="value">${fmt(totalInvoiced)} ج</div>
    </div>
    <div class="summary-card">
      <div class="label">إجمالي المدفوع</div>
      <div class="value">${fmt(totalPaid)} ج</div>
    </div>
    <div class="summary-card ${balance > 0 ? 'balance-due' : balance < 0 ? 'balance-credit' : 'balance-ok'}">
      <div class="label">الرصيد المتبقي</div>
      <div class="value">${fmt(Math.abs(balance))} ج ${balance > 0 ? '(مديونية)' : balance < 0 ? '(رصيد دائن)' : '(مسدد)'}</div>
    </div>
  </div>

  <div class="section-title">📋 الفواتير</div>
  <table>
    <thead>
      <tr>
        <th>رقم الفاتورة</th>
        <th>التاريخ</th>
        <th>الإجمالي</th>
        <th>الخصم</th>
        <th>المدفوع</th>
        <th>المتبقي</th>
      </tr>
    </thead>
    <tbody>
      ${invoices.map(inv => `
        <tr>
          <td><strong>${inv.invoice_number}</strong></td>
          <td>${formatDate(inv.invoice_date)}</td>
          <td>${fmt(inv.total_amount)} ج</td>
          <td>${inv.discount > 0 ? fmt(inv.discount) + ' ج' : '—'}</td>
          <td>${fmt(inv.paid_amount)} ج</td>
          <td>
            <span class="badge ${inv.remaining > 0 ? 'badge-red' : 'badge-green'}">
              ${fmt(inv.remaining)} ج
            </span>
          </td>
        </tr>
      `).join('')}
      <tr class="balance-row">
        <td colspan="2"><strong>الإجمالي</strong></td>
        <td><strong>${fmt(invoices.reduce((s,i) => s + i.total_amount, 0))} ج</strong></td>
        <td><strong>${fmt(invoices.reduce((s,i) => s + i.discount, 0))} ج</strong></td>
        <td><strong>${fmt(invoices.reduce((s,i) => s + i.paid_amount, 0))} ج</strong></td>
        <td><strong>${fmt(invoices.reduce((s,i) => s + i.remaining, 0))} ج</strong></td>
      </tr>
    </tbody>
  </table>

  ${payments.length > 0 ? `
  <div class="section-title">💰 سجل المدفوعات</div>
  <table>
    <thead>
      <tr>
        <th>رقم الفاتورة</th>
        <th>التاريخ</th>
        <th>طريقة الدفع</th>
        <th>ملاحظات</th>
        <th>المبلغ</th>
      </tr>
    </thead>
    <tbody>
      ${payments.map(p => `
        <tr>
          <td>${p.invoice_number}</td>
          <td>${formatDate(p.payment_date)}</td>
          <td>${METHOD_LABELS[p.payment_method] ?? p.payment_method}</td>
          <td>${p.notes ?? '—'}</td>
          <td><strong>${fmt(p.amount)} ج</strong></td>
        </tr>
      `).join('')}
      <tr class="balance-row">
        <td colspan="4"><strong>إجمالي المدفوعات</strong></td>
        <td><strong>${fmt(payments.reduce((s,p) => s + p.amount, 0))} ج</strong></td>
      </tr>
    </tbody>
  </table>
  ` : ''}

  <div class="footer">
    <span>Mobile Shop Control — نظام إدارة المحل</span>
    <span>كشف حساب ${partyName} — ${today}</span>
  </div>

</div>
<script>document.fonts.ready.then(() => window.print())</script>
</body>
</html>`

  printHtml(html)
}

// ── Main Page ─────────────────────────────────────────────────────────────────


// ── Simple Pay Modal ──────────────────────────────────────────────────────────

function SimplePayModal({
  invoiceId, invoiceNumber, partyId, partyName, partyType, paymentType, remaining, onClose
}: {
  invoiceId: string; invoiceNumber: string; partyId: string; partyName: string
  partyType: 'supplier' | 'customer'; paymentType: 'purchase' | 'sale'
  remaining: number; onClose: () => void
}) {
  const { profile }   = useAuth()
  const createPayment = useCreatePayment()
  const [amount,  setAmount]  = useState(String(remaining))
  const [method,  setMethod]  = useState('cash')
  const [date,    setDate]    = useState(new Date().toISOString().split('T')[0])
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')

  const inp = 'h-11 border border-line rounded-xl px-3 text-sm bg-surface-2 text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all w-full'

  async function handlePay() {
    const amt = Number(amount)
    if (!amt || amt <= 0) return setError('أدخل مبلغ صحيح')
    setSaving(true)
    try {
      await createPayment.mutateAsync({
        payment_type: paymentType, invoice_id: invoiceId, invoice_number: invoiceNumber,
        party_type: partyType, party_id: partyId,
        amount: amt, payment_method: method, payment_date: date,
        notes: '', created_by: profile?.id ?? '',
      })
      onClose()
    } catch (err) { setError(err instanceof Error ? err.message : 'حدث خطأ') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-[60] flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-xs shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <p className="text-sm font-bold text-fg">تسجيل دفعة</p>
            <p className="text-xs text-muted mt-0.5">{invoiceNumber} — المتبقي: {fmt(remaining)} ج</p>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted">
            <span className="text-base leading-none">×</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3">
          {/* Amount */}
          <input type="number" min="0.01" step="0.01" value={amount}
            onChange={e => setAmount(e.target.value)} placeholder="المبلغ (ج)"
            className={inp + ' text-xl font-bold text-center'} autoFocus />

          {/* Method */}
          <select value={method} onChange={e => setMethod(e.target.value)} className={inp + ' cursor-pointer'}>
            <option value="cash">نقدي</option>
            <option value="bank_transfer">تحويل بنكي</option>
            <option value="check">شيك</option>
            <option value="other">أخرى</option>
          </select>

          {/* Date */}
          <DateInput value={date} onChange={setDate} className={inp} />

          {error && <p className="text-xs text-danger text-center">{error}</p>}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5">
          <button onClick={() => void handlePay()} disabled={saving}
            className="w-full h-11 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {saving && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
            <DollarSign size={15} /> تسجيل الدفعة
          </button>
        </div>
      </div>
    </div>
  )
}

function PartyStatementPageContent() {
  const { type, id } = useParams<{ type: string; id: string }>()
  const navigate      = useNavigate()
  const isSupplier    = type === 'supplier'

  const { data: supplierLedger } = useSupplierLedgerById(isSupplier ? (id ?? '') : '')
  const { data: customerLedger } = useCustomerLedgerById(!isSupplier ? (id ?? '') : '')
  const { data: payments = [] }  = usePaymentsByParty(id ?? '')

  const { data: invoicesRaw = [] } = useQuery({
    queryKey: ['statement-invoices-lines', type, id],
    queryFn: async () => {
      const result = isSupplier
        ? await paymentsService.getPurchaseInvoiceLinesBySupplier(id ?? '')
        : await paymentsService.getSaleInvoiceLinesByCustomer(id ?? '')
      return result as InvoiceWithLines[]
    },
    enabled: !!id,
  })
  const invoices = invoicesRaw as InvoiceWithLines[]

  const ledger = isSupplier ? supplierLedger : customerLedger
  const partyName  = isSupplier ? (supplierLedger?.supplier_name ?? '...') : (customerLedger?.customer_name ?? '...')
  const partyPhone = isSupplier ? supplierLedger?.supplier_phone : customerLedger?.customer_phone

  const [payModal, setPayModal] = useState<{ invoiceId: string; invoiceNumber: string; remaining: number } | null>(null)
  const [editPayModal, setEditPayModal] = useState<{ paymentId: string; invoiceNumber: string; amount: number; method: string; date: string; notes: string | null } | null>(null)
  const [expandedInvoices, setExpandedInvoices] = useState<Set<string>>(new Set())

  function toggleInvoice(id: string) {
    setExpandedInvoices(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const totalInvoiceRemaining = useMemo(() =>
    invoices.reduce((s: number, i: InvoiceWithLines) => s + i.remaining, 0), [invoices])

  if (!ledger) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const openingBal   = Number(ledger.opening_balance)
  const totalInvoiced = Number(ledger.total_invoiced)
  const totalPaid    = Number(ledger.total_paid)
  const balance      = Number(ledger.balance)

  return (
    <div className="space-y-6" dir="rtl">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/ledger')}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
            <ArrowRight size={16} />
          </button>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-accent/10">
            {isSupplier ? <Truck size={18} className="text-accent" /> : <Users size={18} className="text-accent" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-fg">{partyName}</h1>
            <p className="text-sm text-muted">
              {partyPhone ?? ''} — كشف حساب {isSupplier ? 'مورد' : 'عميل'}
            </p>
          </div>
        </div>
        <button
          onClick={() => printStatement({
            partyName, partyPhone: partyPhone ?? null,
            partyType: isSupplier ? 'supplier' : 'customer',
            openingBal, totalInvoiced, totalPaid, balance,
            invoices: invoices as InvoiceRow[],
            payments: payments.map((p: {invoice_number:string;amount:number;payment_method:string;payment_date:string;notes:string|null}) => ({
              invoice_number: p.invoice_number,
              amount: Number(p.amount),
              payment_method: p.payment_method,
              payment_date: p.payment_date,
              notes: p.notes,
            })),
          })}
          className="flex items-center gap-2 h-9 px-4 bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold rounded-lg transition-colors">
          <Printer size={14} /> طباعة PDF
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'رصيد افتتاحي',   value: openingBal,    color: 'gray' },
          { label: isSupplier ? 'إجمالي المشتريات' : 'إجمالي المبيعات', value: totalInvoiced, color: 'blue' },
          { label: 'إجمالي المدفوع', value: totalPaid,     color: 'green' },
          { label: 'الرصيد المتبقي', value: balance,       color: balance > 0 ? 'red' : balance < 0 ? 'blue' : 'green' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-surface border border-line rounded-xl p-4">
            <p className="text-xs text-muted">{label}</p>
            <FitText className={cn('font-bold mt-1',
              color === 'red'   ? 'text-danger' :
              color === 'green' ? 'text-success' :
              color === 'blue'  ? 'text-accent' :
              'text-fg'
            )}>
              {`${fmt(Math.abs(value))} ج`}
            </FitText>
            {label === 'الرصيد المتبقي' && (
              <p className={cn('text-xs mt-1', value > 0 ? 'text-danger' : 'text-success')}>
                {value > 0 ? 'مديونية' : value < 0 ? '★ رصيد دائن — سيُخصم من الفواتير القادمة' : 'مسدد بالكامل ✓'}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-accent" />
            <h2 className="text-sm font-bold text-fg">الفواتير</h2>
            <span className="text-xs text-muted">({invoices.length})</span>
          </div>
          {totalInvoiceRemaining > 0 && (
            <span className="text-xs font-bold text-danger">
              إجمالي المتبقي: {fmt(totalInvoiceRemaining)} ج
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-line">
                {['رقم الفاتورة', 'التاريخ', 'الإجمالي', 'الخصم', 'المدفوع', 'المتبقي', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {invoices.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">لا توجد فواتير مؤكدة</td></tr>
              ) : invoices.map((inv: InvoiceWithLines) => {
                const isExpanded = expandedInvoices.has(inv.id)
                const hasLines   = (inv.devices?.length ?? 0) + (inv.products?.length ?? 0) > 0
                return (
                  <>
                    <tr key={inv.id} className={cn('transition-colors cursor-pointer',
                      isExpanded ? 'bg-accent/10' : 'hover:bg-surface-2')}
                      onClick={() => hasLines && toggleInvoice(inv.id)}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {hasLines && (
                            isExpanded
                              ? <ChevronUp size={13} className="text-accent flex-shrink-0" />
                              : <ChevronDown size={13} className="text-muted flex-shrink-0" />
                          )}
                          <span className="font-mono text-xs font-bold text-fg">{inv.invoice_number}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">{formatDate(inv.invoice_date)}</td>
                      <td className="px-4 py-3 font-medium text-fg">{fmt(inv.total_amount)} ج</td>
                      <td className="px-4 py-3 text-muted">{inv.discount > 0 ? `${fmt(inv.discount)} ج` : '—'}</td>
                      <td className="px-4 py-3 text-success font-medium">{fmt(inv.paid_amount)} ج</td>
                      <td className="px-4 py-3">
                        <span className={cn('inline-flex whitespace-nowrap items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold',
                          inv.remaining > 0
                            ? 'bg-danger/10 text-danger'
                            : 'bg-success/10 text-success'
                        )}>
                          {inv.remaining > 0 ? <AlertCircle size={10} /> : <CheckCircle size={10} />}
                          {fmt(inv.remaining)} ج
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        {inv.remaining > 0 && (
                          <button
                            onClick={() => setPayModal({ invoiceId: inv.id, invoiceNumber: inv.invoice_number, remaining: inv.remaining })}
                            className="h-7 px-2.5 rounded-lg border border-success/30 bg-success/10 text-xs font-semibold text-success hover:bg-success/15 transition-colors flex items-center gap-1 whitespace-nowrap">
                            <DollarSign size={11} /> دفع
                          </button>
                        )}
                      </td>
                    </tr>

                    {/* Expanded lines */}
                    {isExpanded && (
                      <tr key={inv.id + '-lines'}>
                        <td colSpan={7} className="px-0 py-0 border-b border-accent/30">
                          <div className="bg-accent/10 px-6 py-3 space-y-2">

                            {/* Devices */}
                            {(inv.devices?.length ?? 0) > 0 && (
                              <div className="space-y-1">
                                <p className="text-xs font-bold text-accent flex items-center gap-1 mb-1.5">
                                  <Smartphone size={11} /> أجهزة ({inv.devices!.length})
                                </p>
                                {inv.devices!.map((d, i) => (
                                  <div key={i} className="flex items-center justify-between bg-surface rounded-lg px-3 py-1.5 border border-accent/30">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-xs font-semibold text-fg">{d.brand} {d.model}</span>
                                      <span className="text-xs text-muted font-mono">{d.imei1}</span>
                                    </div>
                                    <span className="text-xs font-bold text-fg whitespace-nowrap">
                                      {fmt(d.cost_price ?? d.price ?? 0)} ج
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Products */}
                            {(inv.products?.length ?? 0) > 0 && (
                              <div className="space-y-1">
                                <p className="text-xs font-bold text-accent flex items-center gap-1 mb-1.5">
                                  <Tag size={11} /> منتجات ({inv.products!.length})
                                </p>
                                {inv.products!.map((p, i) => (
                                  <div key={i} className="flex items-center justify-between bg-surface rounded-lg px-3 py-1.5 border border-accent/30">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-xs font-semibold text-fg">{p.name}</span>
                                      <span className="text-xs text-muted">{p.quantity} {p.unit}</span>
                                    </div>
                                    <span className="text-xs font-bold text-fg whitespace-nowrap">
                                      {fmt(p.quantity * p.unit_price)} ج
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
            {invoices.length > 0 && (
              <tfoot>
                <tr className="bg-accent/10 border-t-2 border-accent/30">
                  <td className="px-4 py-3 text-xs font-bold text-accent" colSpan={2}>الإجمالي</td>
                  <td className="px-4 py-3 text-sm font-bold text-fg">{fmt(invoices.reduce((s:number,i:InvoiceWithLines)=>s+i.total_amount,0))} ج</td>
                  <td className="px-4 py-3 text-sm font-bold text-muted">{fmt(invoices.reduce((s:number,i:InvoiceWithLines)=>s+i.discount,0))} ج</td>
                  <td className="px-4 py-3 text-sm font-bold text-success">{fmt(invoices.reduce((s:number,i:InvoiceWithLines)=>s+i.paid_amount,0))} ج</td>
                  <td className="px-4 py-3 text-sm font-bold text-danger">{fmt(totalInvoiceRemaining)} ج</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <DollarSign size={16} className="text-success" />
          <h2 className="text-sm font-bold text-fg">سجل المدفوعات</h2>
          <span className="text-xs text-muted">({payments.length})</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-line">
                {['رقم الفاتورة', 'التاريخ', 'طريقة الدفع', 'ملاحظات', 'المبلغ', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-muted">لا توجد مدفوعات مسجلة</td></tr>
              ) : payments.map(p => (
                <tr key={p.id} className="hover:bg-surface-2 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-muted">{p.invoice_number}</td>
                  <td className="px-4 py-3 text-xs text-muted">{formatDate(p.payment_date)}</td>
                  <td className="px-4 py-3 text-xs text-muted">{METHOD_LABELS[p.payment_method] ?? p.payment_method}</td>
                  <td className="px-4 py-3 text-xs text-muted">{p.notes ?? '—'}</td>
                  <td className="px-4 py-3 font-bold text-success">{fmt(p.amount)} ج</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setEditPayModal({
                        paymentId:     p.id,
                        invoiceNumber: p.invoice_number,
                        amount:        Number(p.amount),
                        method:        p.payment_method,
                        date:          p.payment_date,
                        notes:         p.notes,
                      })}
                      className="h-7 w-7 rounded-lg border border-accent-2/30 bg-accent-2/10 flex items-center justify-center text-accent-2-ink hover:bg-accent-2/15 transition-colors"
                      title="تعديل الدفعة"
                    >
                      <Pencil size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            {payments.length > 0 && (
              <tfoot>
                <tr className="bg-success/10 border-t-2 border-success/30">
                  <td className="px-4 py-3 text-xs font-bold text-success" colSpan={4}>إجمالي المدفوعات</td>
                  <td className="px-4 py-3 text-sm font-bold text-success">{fmt(payments.reduce((s,p)=>s+Number(p.amount),0))} ج</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Edit Payment Modal */}
      {editPayModal && (
        <EditPaymentModal
          paymentId={editPayModal.paymentId}
          invoiceNumber={editPayModal.invoiceNumber}
          currentAmount={editPayModal.amount}
          currentMethod={editPayModal.method}
          currentDate={editPayModal.date}
          currentNotes={editPayModal.notes}
          onClose={() => setEditPayModal(null)}
        />
      )}

      {/* Add Payment Modal */}
      {payModal && (
        <SimplePayModal
          invoiceId={payModal.invoiceId}
          invoiceNumber={payModal.invoiceNumber}
          partyId={id ?? ''}
          partyName={partyName}
          partyType={isSupplier ? 'supplier' : 'customer'}
          paymentType={isSupplier ? 'purchase' : 'sale'}
          remaining={payModal.remaining}
          onClose={() => setPayModal(null)}
        />
      )}
    </div>
  )
}

export function PartyStatementPage() {
  const vis = useNumberVisibility()
  return vis.balances ? <PartyStatementPageContent /> : <NoAccess />
}
