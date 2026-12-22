// src/pages/reports/tabs/TopProfitTab.tsx
// الأكثر ربحاً — أجهزة / منتجات / الاتنين معاً
import { useMemo } from 'react'
import { Award, DollarSign, Layers, Package, Smartphone, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { KpiCard } from '../components/ReportWidgets'
import { useProfitability } from '@/hooks/useProfitability'
import { profitabilityService, type ProfitKind, type ProfitRow } from '@/services/profitability.service'

interface Props {
  from?:        string
  to?:          string
  kind:         ProfitKind
  onKindChange: (kind: ProfitKind) => void
}

const FILTERS: { value: ProfitKind; label: string; icon: React.ElementType }[] = [
  { value: 'device',  label: 'الأجهزة',      icon: Smartphone },
  { value: 'product', label: 'المنتجات',     icon: Package    },
  { value: 'all',     label: 'الاتنين معاً', icon: Layers     },
]

const COLS = 'md:grid-cols-[2rem_minmax(0,1fr)_4.5rem_7rem_7rem_7rem_5rem]'

function RankBadge({ rank }: { rank: number }) {
  return (
    <span className={cn(
      'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0',
      rank === 1 ? 'bg-accent-2 text-on-accent-2'
        : rank === 2 ? 'bg-muted text-on-accent'
        : rank === 3 ? 'bg-accent-2/60 text-on-accent-2'
        : 'bg-surface-2 text-muted',
    )}>{rank}</span>
  )
}

function KindChip({ kind }: { kind: ProfitRow['kind'] }) {
  return (
    <span className={cn(
      'px-1.5 py-0.5 rounded-md text-[10px] font-semibold shrink-0',
      kind === 'device'
        ? 'bg-accent/10 text-accent'
        : 'bg-accent/10 text-accent',
    )}>
      {kind === 'device' ? 'جهاز' : 'منتج'}
    </span>
  )
}

export function TopProfitTabContent({ from, to, kind, onKindChange }: Props) {
  const { data: allRows = [], isLoading, isError } = useProfitability(from, to)

  const rows   = useMemo(() => profitabilityService.select(allRows, kind), [allRows, kind])
  const totals = useMemo(() => profitabilityService.totals(rows), [rows])
  const maxProfit = rows.reduce((m, r) => Math.max(m, r.profit), 0)

  return (
    <div className="space-y-5">

      {/* الفلتر */}
      <div className="grid grid-cols-3 gap-1 bg-surface-2 rounded-xl p-1 sm:inline-grid sm:w-auto">
        {FILTERS.map(({ value, label, icon: Icon }) => (
          <button key={value} onClick={() => onKindChange(value)}
            className={cn(
              'h-9 px-3 sm:px-5 text-xs sm:text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap',
              kind === value
                ? 'bg-surface text-fg shadow-sm'
                : 'text-muted hover:text-fg',
            )}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="الوحدات المباعة" value={fmt(totals.units)}          icon={Package}    color="blue"   />
        <KpiCard label="الإيراد (بعد الخصم)" value={`${fmt(totals.revenue)} ج`} icon={DollarSign} color="teal"   />
        <KpiCard label="التكلفة"         value={`${fmt(totals.cost)} ج`}    icon={DollarSign} color="purple" />
        <KpiCard label="إجمالي الربح"    value={`${fmt(totals.profit)} ج`}
          sub={`نسبة الربح من التكلفة ${totals.margin_pct.toFixed(1)}%`}
          icon={Award} color={totals.profit >= 0 ? 'green' : 'red'} />
      </div>

      {/* الترتيب */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center gap-2">
          <TrendingUp size={15} className="text-success" />
          <p className="text-sm font-bold text-fg">الأكثر ربحاً</p>
          <span className="text-xs text-muted">({rows.length})</span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <p className="text-center text-sm text-danger py-10">تعذّر تحميل التقرير، حاول تاني</p>
        ) : rows.length === 0 ? (
          <p className="text-center text-sm text-muted py-10">مفيش مبيعات مؤكدة في الفترة دي</p>
        ) : (
          <div>
            <div className={cn('hidden md:grid gap-3 px-4 py-2 text-xs font-semibold text-muted border-b border-line', COLS)}>
              <span>#</span><span>الصنف</span>
              <span className="text-center">الوحدات</span>
              <span className="text-center">الإيراد</span>
              <span className="text-center">التكلفة</span>
              <span className="text-center">الربح</span>
              <span className="text-center">النسبة</span>
            </div>

            {rows.map((r, i) => (
              <div key={r.key}
                className={cn(
                  'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 border-b border-line last:border-0',
                  COLS,
                )}>
                <RankBadge rank={i + 1} />

                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <p dir="auto" className="text-sm font-semibold text-fg min-w-0">{r.name}</p>
                    <KindChip kind={r.kind} />
                  </div>
                  <p dir="auto" className="text-xs text-muted md:hidden">
                    {fmt(r.units)} وحدة · إيراد {fmt(r.revenue)} ج · تكلفة {fmt(r.cost)} ج
                  </p>
                  <p dir="auto" className="hidden md:block text-xs text-muted truncate">{r.subtitle}</p>
                  <div className="mt-1.5 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', r.profit >= 0 ? 'bg-success' : 'bg-danger')}
                      style={{ width: maxProfit > 0 ? `${(Math.max(r.profit, 0) / maxProfit) * 100}%` : '0%' }} />
                  </div>
                </div>

                <span className="hidden md:block text-sm text-center text-fg">{fmt(r.units)}</span>
                <span className="hidden md:block text-sm text-center text-fg">{fmt(r.revenue)}</span>
                <span className="hidden md:block text-sm text-center text-fg">{fmt(r.cost)}</span>

                <div className="text-left md:contents">
                  <p className={cn('text-sm font-bold md:text-center', r.profit >= 0 ? 'text-success' : 'text-danger')}>
                    {fmt(r.profit)} ج
                  </p>
                  <p className="text-[11px] text-muted md:text-sm md:text-center md:text-fg">
                    {r.margin_pct.toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-muted leading-relaxed">
        الإيراد بعد الخصم ومتوزع على بنود الفاتورة بنسبة سعر كل بند. تكلفة الجهاز هي تكلفته الفعلية،
        وتكلفة المنتج هي أعلى سعر شراء حالي له. الفواتير المؤكدة بس هي اللي بتتحسب.
      </p>
    </div>
  )
}
