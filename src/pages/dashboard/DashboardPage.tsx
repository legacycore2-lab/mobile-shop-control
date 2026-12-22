import { fmtWhole } from '@/lib/fmt'
import { FitText } from '@/components/shared/FitText'
import { KpiBody } from '@/components/shared/KpiBody'
import { formatDateWithDay } from '@/lib/dateKey'
import { useMemo, useState } from 'react'
import {
  Smartphone, TrendingUp, AlertTriangle, Package,
  ArrowLeft, CheckCircle, Wrench, DollarSign, ScanLine,
  Users, Truck, BarChart2, RefreshCw, ShoppingCart,
  ShoppingBag, CreditCard, Wallet, Activity, PieChart,
  ArrowUpRight, ArrowDownRight, Minus,
} from 'lucide-react'
import { useDevices, useDeviceStats } from '@/hooks/useDevices'
import { useProductStats, useLowStockProducts } from '@/hooks/useProducts'
import { useSupplierStats } from '@/hooks/useSuppliers'
import { useSupplierLedger, useCustomerLedger } from '@/hooks/usePayments'
import { AddPaymentModal } from '@/pages/payments/AddPaymentModal'
import { useCustomerStats } from '@/hooks/useCustomers'
import { useSaleStats } from '@/hooks/usePos'
import { useExpenseStats } from '@/hooks/useExpenses'
import { usePurchaseStats } from '@/hooks/usePurchases'
import { Badge } from '@/components/ui/Badge'
import { useNavigate } from 'react-router-dom'
import { QuickScanModal } from './QuickScanModal'
import { cn } from '@/lib/cn'
import type { MobileDeviceView } from '@/types/database'
import { DEVICE_STATUS_MAP, fmt } from '@/constants/statusMaps'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'

// ── KPI Card ──────────────────────────────────────────────────────────────────

type ColorKey = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal' | 'gray' | 'indigo' | 'rose' | 'cyan'

const COLOR_MAP: Record<ColorKey, { bg: string; icon: string; border: string; text: string }> = {
  blue:   { bg: 'bg-accent/10',   icon: 'text-accent',   border: 'border-accent/30',   text: 'text-accent'   },
  green:  { bg: 'bg-success/10',  icon: 'text-success',  border: 'border-success/30',  text: 'text-success'  },
  amber:  { bg: 'bg-accent-2/10',  icon: 'text-accent-2-ink',  border: 'border-accent-2/30',  text: 'text-accent-2-ink'  },
  red:    { bg: 'bg-danger/10',    icon: 'text-danger',    border: 'border-danger/30',    text: 'text-danger'    },
  purple: { bg: 'bg-accent/10', icon: 'text-accent', border: 'border-accent/30', text: 'text-accent' },
  teal:   { bg: 'bg-accent/10',   icon: 'text-accent',   border: 'border-accent/30',   text: 'text-accent'   },
  gray:   { bg: 'bg-surface-2',      icon: 'text-muted',   border: 'border-line',   text: 'text-fg'   },
  indigo: { bg: 'bg-accent/10', icon: 'text-accent', border: 'border-accent/30', text: 'text-accent' },
  rose:   { bg: 'bg-danger/10',   icon: 'text-danger',   border: 'border-danger/30',   text: 'text-danger'   },
  cyan:   { bg: 'bg-accent/10',   icon: 'text-accent',   border: 'border-accent/30',   text: 'text-accent'   },
}

function KpiCard({
  label, value, sub, icon, color, onClick, trend,
}: {
  label: string
  value: string | number
  sub?: string
  icon: React.ElementType
  color: ColorKey
  onClick?: () => void
  trend?: { value: string; up?: boolean; neutral?: boolean }
}) {
  const c = COLOR_MAP[color]
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-surface border border-line rounded-xl p-4 transition-all',
        onClick && 'cursor-pointer hover:shadow-md hover:border-line',
      )}
    >
      <KpiBody label={label} value={value} sub={sub} icon={icon} iconBox={cn('border', c.bg, c.border)} iconClass={c.icon}>
        {trend && (
          <div className={cn(
            'flex items-center gap-1 mt-1.5 text-xs font-semibold',
            trend.neutral ? 'text-muted' : trend.up ? 'text-success' : 'text-danger',
          )}>
            {trend.neutral ? <Minus size={10} /> : trend.up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
            {trend.value}
          </div>
        )}
      </KpiBody>
    </div>
  )
}

// ── Section Header ────────────────────────────────────────────────────────────

function SectionHeader({ title, sub, to, navigate }: {
  title: string; sub?: string; to: string
  navigate: ReturnType<typeof useNavigate>
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h2 className="text-sm font-bold text-fg">{title}</h2>
        {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
      </div>
      <button
        onClick={() => navigate(to)}
        className="flex items-center gap-1 text-xs text-accent hover:underline"
      >
        عرض الكل <ArrowLeft size={12} />
      </button>
    </div>
  )
}

// ── Group Header ──────────────────────────────────────────────────────────────

function GroupHeader({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3 flex items-center gap-2">
      <Icon size={12} /> {label}
    </p>
  )
}

// ── Financial Summary Bar ─────────────────────────────────────────────────────

function FinBar({ label, value, color }: { label: string; value: number; color: ColorKey }) {
  const c = COLOR_MAP[color]
  return (
    <div className={cn('rounded-xl border p-4 flex flex-col gap-1', c.bg, c.border)}>
      <p className={cn('text-xs font-semibold', c.text)}>{label}</p>
      <FitText maxRem={1.25} className="font-bold text-fg">{`${fmt(value)} ج`}</FitText>
    </div>
  )
}

// ── Progress Bar ──────────────────────────────────────────────────────────────

function ProgressBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-semibold text-fg">{pct.toFixed(0)}%</span>
      </div>
      <div className="h-2 bg-surface-2 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// ── Device Row ────────────────────────────────────────────────────────────────

function DeviceRow({ d }: { d: MobileDeviceView }) {
  const st = DEVICE_STATUS_MAP[d.status]
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-line last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-fg">
          {d.brand_name} {d.model_name}
        </p>
        <p className="text-xs text-muted font-mono mt-0.5 break-all">{d.imei1}</p>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0 mr-3">
        <span className="text-xs font-semibold text-fg whitespace-nowrap">
          <Sensitive kind="cost">{fmt(d.cost_price)} ج</Sensitive>
        </span>
        <Badge variant={st.variant} dot>{st.label}</Badge>
      </div>
    </div>
  )
}

// ── Due Row ───────────────────────────────────────────────────────────────────

function DueRow({ name, balance, onPay, color }: {
  name: string; balance: number
  onPay: () => void; color: 'red' | 'amber'
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-fg truncate">{name}</p>
        <p className={cn('text-xs font-bold', color === 'red' ? 'text-danger' : 'text-accent-2-ink')}>
          {fmt(balance)} ج
        </p>
      </div>
      <button
        onClick={onPay}
        className="h-7 px-3 rounded-lg bg-accent hover:bg-accent/90 text-on-accent text-xs font-semibold flex items-center gap-1 transition-colors flex-shrink-0 whitespace-nowrap"
      >
        <DollarSign size={11} /> سداد
      </button>
    </div>
  )
}

// ── Donut Segment (pure CSS) ──────────────────────────────────────────────────

function MiniDonut({ paidPct, duePct }: { paidPct: number; duePct: number }) {
  const r = 40
  const circ = 2 * Math.PI * r
  // المحصّل ممكن يعدي 100% لو فاتورة مدفوع فيها زيادة — والقيم السالبة بتخلي الدايرة تبان فاضية
  const paid = Math.min(paidPct / 100, 1) * circ
  const due  = Math.min(Math.max(duePct / 100, 0) * circ, circ - paid)
  const rest = circ - paid - due
  return (
    <svg width="100" height="100" viewBox="0 0 100 100" className="rotate-[-90deg]">
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="14"
        className="text-surface-2" strokeDasharray={`${circ}`} />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--success)" strokeWidth="14"
        strokeDasharray={`${paid} ${circ - paid}`} strokeDashoffset="0" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--accent-2)" strokeWidth="14"
        strokeDasharray={`${due} ${circ - due}`} strokeDashoffset={-paid} />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="14"
        strokeDasharray={`${rest} ${circ - rest}`} strokeDashoffset={-(paid + due)} />
    </svg>
  )
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

export function DashboardPage() {
  const vis = useNumberVisibility()
  const navigate = useNavigate()
  const [showScan, setShowScan]   = useState(false)
  const [payModal, setPayModal]   = useState<{
    invoiceId: string; invoiceNumber: string
    partyId: string; partyName: string
    partyType: 'supplier' | 'customer'
    paymentType: 'purchase' | 'sale'
    remaining: number
  } | null>(null)

  // ── Data ──
  const { data: devices        = [], isLoading: devLoading  } = useDevices()
  const { data: deviceStats,         isLoading: devStatLoad } = useDeviceStats()
  const { data: productStats,        isLoading: prodStatLoad } = useProductStats()
  const { data: supplierStats,       isLoading: supStatLoad  } = useSupplierStats()
  const { data: customerStats,       isLoading: custStatLoad } = useCustomerStats()
  const { data: saleStats,           isLoading: saleStatLoad } = useSaleStats()
  const { data: purchaseStats,       isLoading: purStatLoad  } = usePurchaseStats()
  const { data: lowStockItems  = [], isLoading: lowLoad }     = useLowStockProducts()
  const { data: supplierLedger = [] } = useSupplierLedger()
  const { data: customerLedger = [] } = useCustomerLedger()

  const totalLoading = devLoading || devStatLoad || prodStatLoad || supStatLoad || custStatLoad || saleStatLoad || purStatLoad

  // ── Computed ──
  const recentDevices = useMemo(() =>
    [...devices]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5),
    [devices],
  )

  const soldToday = useMemo(() => {
    const today = new Date().toDateString()
    return devices.filter(d => d.status === 'sold' && d.sold_at && new Date(d.sold_at).toDateString() === today)
  }, [devices])

  const stockValue      = deviceStats?.totalCostValue    ?? 0
  const stockSelling    = deviceStats?.totalSellingValue ?? 0
  const potentialProfit = stockSelling - stockValue

  const revenue      = saleStats?.totalRevenue   ?? 0
  const revPaid      = saleStats?.totalPaid      ?? 0
  const revDue       = saleStats?.totalDue       ?? 0
  const costSold     = saleStats?.totalCostSold  ?? 0   // تكلفة البضاعة المباعة فعلاً
  const purchases    = purchaseStats?.totalSpent ?? 0
  const purPaid      = purchaseStats?.totalPaid  ?? 0
  const purDue       = purchaseStats?.totalDue   ?? 0

  // الربح الحقيقي = إيرادات المبيعات - تكلفة البضاعة المباعة فقط (مش كل المشتريات)
  const grossProfit = revenue - costSold
  const { data: expenseStatsData } = useExpenseStats()
  const totalExpenses = expenseStatsData?.total ?? 0
  const netProfit     = grossProfit - totalExpenses
  const salePaidPct   = revenue  > 0 ? (revPaid  / revenue)  * 100 : 0
  const saleDuePct    = revenue  > 0 ? (revDue   / revenue)  * 100 : 0
  const purPaidPct    = purchases > 0 ? (purPaid  / purchases) * 100 : 0
  const purDuePct     = purchases > 0 ? (purDue   / purchases) * 100 : 0

  const topSupplierDebts = supplierLedger
    .filter(s => Number(s.balance) > 0)
    .sort((a, b) => Number(b.balance) - Number(a.balance))
    .slice(0, 5)

  // رصيد دائن = مجموع ما دفعناه زيادة للموردين
  const supplierCreditBalance = supplierLedger
    .filter(s => Number(s.balance) < 0)
    .reduce((sum, s) => sum + Math.abs(Number(s.balance)), 0)
  const topCustomerDebts = customerLedger
    .filter(c => Number(c.balance) > 0)
    .sort((a, b) => Number(b.balance) - Number(a.balance))
    .slice(0, 5)

  // ── Render ──
  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* ── Page Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-fg">لوحة التحكم</h1>
          <p className="text-sm text-muted mt-0.5">
            {formatDateWithDay(new Date())}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {totalLoading && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <RefreshCw size={12} className="animate-spin" /> جاري التحديث...
            </div>
          )}
          <button
            onClick={() => setShowScan(true)}
            className="h-10 px-4 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-accent/25"
          >
            <ScanLine size={16} /> مسح سريع
          </button>
        </div>
      </div>

      {/* ── Financial Overview Row ── */}
      <div>
        <GroupHeader icon={Activity} label="الملخص المالي الإجمالي" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {vis.revenue && <KpiCard
            label="إجمالي الإيرادات"
            value={`${fmt(revenue)} ج`}
            sub={`${saleStats?.confirmed ?? 0} فاتورة مؤكدة`}
            icon={TrendingUp} color="green"
            onClick={() => navigate('/pos')}
          />}
          {vis.cost && <KpiCard
            label="إجمالي المشتريات"
            value={`${fmt(purchases)} ج`}
            sub={`${purchaseStats?.confirmed ?? 0} فاتورة مؤكدة`}
            icon={ShoppingBag} color="purple"
            onClick={() => navigate('/purchases')}
          />}
          {vis.revenue && <KpiCard
            label="إجمالي المحصّل (مبيعات)"
            value={`${fmt(revPaid)} ج`}
            sub={`متبقي: ${fmt(revDue)} ج`}
            icon={Wallet} color="teal"
            trend={{ value: `${salePaidPct.toFixed(0)}% محصّل`, up: salePaidPct >= 75 }}
          />}
          {vis.balances && vis.cost && <KpiCard
            label={supplierCreditBalance > 0 ? 'رصيد دائن عند الموردين' : 'مستحق للموردين'}
            value={supplierCreditBalance > 0 ? `${fmt(supplierCreditBalance)} ج` : `${fmt(purDue)} ج`}
            sub={supplierCreditBalance > 0
              ? `إجمالي المشتريات: ${fmt(purchases)} ج`
              : `مدفوع: ${fmt(purPaid)} ج · إجمالي: ${fmt(purchases)} ج`}
            icon={CreditCard}
            color={supplierCreditBalance > 0 ? 'teal' : purDue > 0 ? 'red' : 'green'}
            trend={supplierCreditBalance > 0
              ? { value: 'دفعت زيادة', up: true }
              : purDue > 0
                ? { value: `${purPaidPct.toFixed(0)}% مدفوع`, up: purPaidPct >= 75 }
                : { value: 'تم السداد بالكامل', up: true }
            }
          />}
        </div>
      </div>

      {/* ── Profit + Collection Progress ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Profit Cards */}
        {vis.profit && vis.revenue && vis.cost && <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
          <p className="text-sm font-bold text-fg flex items-center gap-2">
            <PieChart size={14} className="text-success" /> ربحية الأعمال
          </p>
          <div className="grid grid-cols-1 gap-2">
            <FinBar label="إجمالي الإيرادات" value={revenue} color="green" />
            <FinBar label="تكلفة البضاعة المباعة" value={costSold} color="purple" />
            {totalExpenses > 0 && (
              <FinBar label="إجمالي المصروفات" value={totalExpenses} color="red" />
            )}
            <div className={cn(
              'rounded-xl border p-4 flex flex-col gap-1',
              netProfit >= 0
                ? 'bg-success/10 border-success/30'
                : 'bg-danger/10   border-danger/30',
            )}>
              <p className={cn('text-xs font-semibold', netProfit >= 0 ? 'text-success' : 'text-danger')}>
                {netProfit >= 0 ? 'صافي الربح' : 'صافي الخسارة'}
              </p>
              <FitText className="font-bold text-fg">{`${fmt(Math.abs(netProfit))} ج`}</FitText>
              {revenue > 0 && (
                <p className="text-xs text-muted">
                  هامش صافي {((netProfit / revenue) * 100).toFixed(1)}% • إجمالي {((grossProfit / revenue) * 100).toFixed(1)}%
                </p>
              )}
            </div>
          </div>
        </div>}

        {/* Sales Collection Chart */}
        {vis.revenue && <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-sm font-bold text-fg flex items-center gap-2 mb-4">
            <ShoppingCart size={14} className="text-success" /> تحصيل المبيعات
          </p>
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <MiniDonut paidPct={salePaidPct} duePct={saleDuePct} />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-success" />
                  <span className="text-xs text-muted">محصّل</span>
                </div>
                <p className="text-sm font-bold text-fg">{fmt(revPaid)} ج</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-accent-2" />
                  <span className="text-xs text-muted">متبقي</span>
                </div>
                <p className="text-sm font-bold text-accent-2-ink">{fmt(revDue)} ج</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-muted" />
                  <span className="text-xs text-muted">مسودة</span>
                </div>
                <p className="text-sm font-semibold text-muted">
                  {(saleStats?.draft ?? 0)} فاتورة
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <ProgressBar label="نسبة التحصيل" value={revPaid} max={revenue} color="bg-success" />
          </div>
        </div>}

        {/* Purchases Payment Chart */}
        {vis.cost && vis.balances && <div className="bg-surface border border-line rounded-xl p-5">
          <p className="text-sm font-bold text-fg flex items-center gap-2 mb-4">
            <ShoppingBag size={14} className="text-accent" /> وضع المشتريات
          </p>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-line">
              <span className="text-xs text-muted">إجمالي الفواتير</span>
              <span className="text-sm font-bold text-fg">{fmt(purchases)} ج</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-line">
              <span className="text-xs text-muted">مستحق للموردين</span>
              <span className="text-sm font-bold text-accent-2-ink">{fmt(purDue)} ج</span>
            </div>
            {supplierCreditBalance > 0 && (
              <div className="flex items-center justify-between py-2 border-b border-line">
                <span className="text-xs text-muted">رصيد دائن (دفعت زيادة)</span>
                <span className="text-sm font-bold text-accent">{fmt(supplierCreditBalance)} ج</span>
              </div>
            )}
            <div className="flex items-center justify-between py-2 border-b border-line">
              <span className="text-xs text-muted">فواتير مؤكدة</span>
              <span className="text-sm font-semibold text-fg">{purchaseStats?.confirmed ?? 0} فاتورة</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-xs text-muted">ملغية</span>
              <span className="text-sm font-semibold text-muted">{purchaseStats?.cancelled ?? 0} فاتورة</span>
            </div>
          </div>
          {purDue > 0 && (
            <div className="mt-3 space-y-1">
              <ProgressBar label="نسبة السداد الصافية" value={purchases - purDue} max={purchases} color="bg-accent" />
            </div>
          )}
        </div>}
      </div>

      {/* ── Devices KPIs ── */}
      <div>
        <GroupHeader icon={Smartphone} label="الأجهزة" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard
            label="في المخزون"
            value={deviceStats?.inStock ?? 0}
            sub={vis.cost ? `${fmtWhole(stockValue)} ج — تكلفة` : undefined}
            icon={Smartphone} color="blue"
            onClick={() => navigate('/devices')}
          />
          <KpiCard
            label="مباع إجمالي"
            value={deviceStats?.sold ?? 0}
            icon={CheckCircle} color="green"
            onClick={() => navigate('/devices')}
          />
          <KpiCard
            label="مبيعات اليوم"
            value={soldToday.length}
            sub={soldToday.length > 0 ? `آخر بيع: ${soldToday[0]?.brand_name ?? ''}` : 'لا يوجد مبيعات اليوم'}
            icon={TrendingUp} color="purple"
          />
          <KpiCard
            label="في الصيانة / تالف"
            value={(deviceStats?.repair ?? 0) + (deviceStats?.defective ?? 0)}
            sub={`${deviceStats?.repair ?? 0} صيانة · ${deviceStats?.defective ?? 0} تالف`}
            icon={Wrench} color="amber"
            onClick={() => navigate('/devices')}
          />
        </div>
      </div>

      {/* ── Inventory Value ── */}
      {vis.cost && <div>
        <GroupHeader icon={DollarSign} label="قيمة مخزون الأجهزة" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <KpiCard label="تكلفة المخزون"       value={`${fmtWhole(stockValue)} ج`}      icon={DollarSign}  color="gray"  />
          <KpiCard label="سعر البيع المقترح"   value={`${fmtWhole(stockSelling)} ج`}    icon={BarChart2}   color="teal"  />
          {vis.profit && <KpiCard
            label="الربح المتوقع من المخزون"
            value={`${fmtWhole(potentialProfit)} ج`}
            sub={stockValue > 0 ? `هامش ${((potentialProfit / stockValue) * 100).toFixed(1)}%` : undefined}
            icon={TrendingUp}
            color={potentialProfit >= 0 ? 'green' : 'red'}
          />}
        </div>
      </div>}

      {/* ── Products + Parties ── */}
      <div>
        <GroupHeader icon={Package} label="المنتجات والعلاقات" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard
            label="منتجات في المخزون"
            value={productStats?.active ?? 0}
            sub={productStats?.lowStock ? `${productStats.lowStock} منخفض المخزون` : undefined}
            icon={Package} color="blue"
            onClick={() => navigate('/products')}
          />
          <KpiCard
            label="تنبيهات مخزون"
            value={productStats?.lowStock ?? 0}
            sub={(productStats?.lowStock ?? 0) > 0 ? 'تحتاج إعادة طلب' : 'المخزون طبيعي'}
            icon={AlertTriangle}
            color={(productStats?.lowStock ?? 0) > 0 ? 'red' : 'green'}
            onClick={() => navigate('/products')}
          />
          <KpiCard
            label="الموردون النشطون"
            value={supplierStats?.active ?? 0}
            sub={`${supplierStats?.total ?? 0} إجمالي`}
            icon={Truck} color="purple"
            onClick={() => navigate('/suppliers')}
          />
          <KpiCard
            label="العملاء النشطون"
            value={customerStats?.active ?? 0}
            sub={`${customerStats?.total ?? 0} إجمالي`}
            icon={Users} color="teal"
            onClick={() => navigate('/customers')}
          />
        </div>
      </div>

      {/* ── Bottom Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Due Payments — side by side */}
        {vis.balances && <div className="bg-surface border border-line rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-fg">المستحقات</h2>
              <p className="text-xs text-muted mt-0.5">موردون وعملاء بأرصدة مستحقة</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Suppliers */}
            <div>
              <p className="text-xs font-bold text-danger mb-2 flex items-center gap-1">
                <Truck size={11} /> للموردين ({topSupplierDebts.length})
              </p>
              {topSupplierDebts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-muted">
                  <CheckCircle size={24} className="mb-1 text-success opacity-60" />
                  <p className="text-xs">لا توجد مستحقات</p>
                </div>
              ) : (
                topSupplierDebts.map(s => (
                  <DueRow
                    key={s.supplier_id}
                    name={s.supplier_name}
                    balance={Number(s.balance)}
                    color="red"
                    onPay={() => setPayModal({
                      invoiceId: '', invoiceNumber: '',
                      partyId: s.supplier_id, partyName: s.supplier_name,
                      partyType: 'supplier', paymentType: 'purchase',
                      remaining: Number(s.balance),
                    })}
                  />
                ))
              )}
            </div>

            {/* Customers */}
            <div>
              <p className="text-xs font-bold text-accent-2-ink mb-2 flex items-center gap-1">
                <Users size={11} /> من العملاء ({topCustomerDebts.length})
              </p>
              {topCustomerDebts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-muted">
                  <CheckCircle size={24} className="mb-1 text-success opacity-60" />
                  <p className="text-xs">لا توجد مستحقات</p>
                </div>
              ) : (
                topCustomerDebts.map(c => (
                  <DueRow
                    key={c.customer_id}
                    name={c.customer_name}
                    balance={Number(c.balance)}
                    color="amber"
                    onPay={() => setPayModal({
                      invoiceId: '', invoiceNumber: '',
                      partyId: c.customer_id, partyName: c.customer_name,
                      partyType: 'customer', paymentType: 'sale',
                      remaining: Number(c.balance),
                    })}
                  />
                ))
              )}
            </div>
          </div>
        </div>}

        {/* Recent Devices + Low Stock stacked */}
        <div className="space-y-4">

          {/* Recent Devices */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <SectionHeader title="آخر الأجهزة المضافة" sub="أحدث 5 أجهزة" to="/devices" navigate={navigate} />
            {devLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="py-2.5 border-b border-line last:border-0 flex items-center gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="h-4 bg-surface-2 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-surface-2 rounded animate-pulse w-1/2" />
                  </div>
                  <div className="h-6 w-20 bg-surface-2 rounded-full animate-pulse" />
                </div>
              ))
            ) : recentDevices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted">
                <Smartphone size={28} className="mb-2 opacity-30" />
                <p className="text-sm">لم يتم إضافة أجهزة بعد</p>
              </div>
            ) : (
              recentDevices.map(d => <DeviceRow key={d.id} d={d} />)
            )}
          </div>

          {/* Low Stock */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <SectionHeader title="تنبيهات المخزون" sub="منتجات وصلت لحد إعادة الطلب" to="/products" navigate={navigate} />
            {lowLoad ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="py-2.5 border-b border-line last:border-0 flex items-center gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="h-4 bg-surface-2 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-surface-2 rounded animate-pulse w-1/2" />
                  </div>
                  <div className="h-6 w-16 bg-surface-2 rounded animate-pulse" />
                </div>
              ))
            ) : lowStockItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted">
                <CheckCircle size={28} className="mb-2 opacity-30 text-success" />
                <p className="text-sm text-success font-medium">المخزون في حالة جيدة</p>
              </div>
            ) : (
              lowStockItems.slice(0, 4).map(item => (
                <div key={item.product_id}
                  className="flex items-center justify-between py-2.5 border-b border-line last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-fg truncate">{item.product_name}</p>
                    <p className="text-xs text-muted mt-0.5">{item.category_name}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 mr-3">
                    <div className="text-center">
                      <p className="text-xs text-muted">متبقي</p>
                      <p className={cn('text-sm font-bold', item.stock_qty === 0 ? 'text-danger' : 'text-accent-2-ink')}>
                        {item.stock_qty}
                      </p>
                    </div>
                    <Badge variant={item.stock_qty === 0 ? 'danger' : 'warning'} dot>
                      {item.stock_qty === 0 ? 'نفد' : 'منخفض'}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {showScan && <QuickScanModal onClose={() => setShowScan(false)} />}
      {payModal && (
        <AddPaymentModal
          invoiceId={payModal.invoiceId}
          invoiceNumber={payModal.invoiceNumber}
          partyId={payModal.partyId}
          partyName={payModal.partyName}
          partyType={payModal.partyType}
          paymentType={payModal.paymentType}
          remaining={payModal.remaining}
          onClose={() => setPayModal(null)}
        />
      )}
    </div>
  )
}
