// src/pages/reports/components/DateRangeBar.tsx
import { DateInput } from '@/components/ui/DateInput'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { toDateKey, todayKey, shiftDateKey } from '@/lib/dateKey'

interface Props {
  from:     string
  to:       string
  onChange: (from: string, to: string) => void
}

interface Preset { id: string; label: string; range: () => [string, string] }

const PRESETS: Preset[] = [
  { id: 'today', label: 'اليوم',           range: () => [todayKey(), todayKey()] },
  { id: '7d',    label: 'آخر 7 أيام',      range: () => [shiftDateKey(todayKey(), -6), todayKey()] },
  { id: 'month', label: 'الشهر الحالي',    range: () => {
    const n = new Date()
    return [toDateKey(new Date(n.getFullYear(), n.getMonth(), 1)), todayKey()]
  } },
  { id: 'prev',  label: 'الشهر اللي فات',  range: () => {
    const n = new Date()
    return [toDateKey(new Date(n.getFullYear(), n.getMonth() - 1, 1)), toDateKey(new Date(n.getFullYear(), n.getMonth(), 0))]
  } },
  { id: 'all',   label: 'كل البيانات',     range: () => ['', ''] },
]

export function DateRangeBar({ from, to, onChange }: Props) {
  const activeId = PRESETS.find(p => {
    const [f, t] = p.range()
    return f === from && t === to
  })?.id

  return (
    <div className="flex items-center gap-2 flex-wrap bg-surface border border-line rounded-xl px-3 py-2.5">
      <span className="text-xs font-bold text-fg">الفترة:</span>
      {PRESETS.map(p => (
        <button key={p.id} onClick={() => onChange(...p.range())}
          className={cn(
            'h-7 px-3 rounded-lg text-xs transition-colors',
            activeId === p.id
              ? 'bg-accent text-on-accent font-semibold'
              : 'bg-surface-2 text-muted hover:bg-surface-2',
          )}>
          {p.label}
        </button>
      ))}
      <span className="flex-1" />
      <div className="flex items-center gap-1.5 border border-line rounded-lg px-2">
        <DateInput aria-label="من تاريخ" value={from} onChange={v => onChange(v, to)}
          className="h-7 text-xs bg-transparent text-fg focus:outline-none w-28" />
        <span className="text-muted text-xs">—</span>
        <DateInput aria-label="إلى تاريخ" value={to} onChange={v => onChange(from, v)}
          className="h-7 text-xs bg-transparent text-fg focus:outline-none w-28" />
        {(from || to) && (
          <button onClick={() => onChange('', '')} aria-label="مسح الفترة" className="text-muted hover:text-danger">
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  )
}
