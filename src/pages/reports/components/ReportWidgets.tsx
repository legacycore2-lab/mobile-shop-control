// src/pages/reports/components/ReportWidgets.tsx
import { KpiBody } from '@/components/shared/KpiBody'
import React from 'react'

function fmtK(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}م`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}ك`
  return String(n)
}

export function KpiCard({ label, value, sub, icon, color }: {
  label: string; value: string | number; sub?: string
  icon: React.ElementType
  color: 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal'
}) {
  const C: Record<string, string> = {
    blue:   'bg-accent/10 text-accent',
    green:  'bg-success/10 text-success',
    amber:  'bg-accent-2/10 text-accent-2-ink',
    red:    'bg-danger/10 text-danger',
    purple: 'bg-accent/10 text-accent',
    teal:   'bg-accent/10 text-accent',
  }
  return (
    <div className="bg-surface border border-line rounded-xl p-4">
      <KpiBody label={label} value={value} sub={sub} icon={icon} iconBox={C[color]} />
    </div>
  )
}

// ── Bar Chart (pure CSS) ──────────────────────────────────────────────────────

const BAR_COLOR: Record<string, string> = {
  green: 'bg-success', red: 'bg-danger', amber: 'bg-accent-2', blue: 'bg-accent',
}

export function BarChart({ data, valueKey, labelKey, color = 'blue', height = 140, formatLabel = String }: {
  data: ({ [key: string]: unknown })[]
  valueKey: string; labelKey: string
  color?: string; height?: number
  /** شكل النص تحت العمود (مثلاً تاريخ مختصر) */
  formatLabel?: (label: string) => string
}) {
  const max = Math.max(...data.map(d => Number(d[valueKey] ?? 0)), 1)
  return (
    <div className="flex gap-1 overflow-x-auto px-1 pb-1">
      {data.map((d, i) => {
        const val = Number(d[valueKey] ?? 0)
        const pct = (val / max) * 100
        return (
          <div key={i} className="flex flex-col items-center gap-0.5 flex-1 min-w-[34px]">
            <div style={{ height }} className="w-full flex flex-col items-center justify-end gap-0.5">
              <span className="text-[10px] text-muted whitespace-nowrap">{fmtK(val)}</span>
              <div className={`w-full rounded-t-sm transition-all ${BAR_COLOR[color] ?? BAR_COLOR.blue}`}
                style={{ height: `${Math.max(pct * 0.85, 1)}%` }} />
            </div>
            <span className="text-[10px] leading-tight text-muted w-full text-center [overflow-wrap:anywhere]">
              {formatLabel(String(d[labelKey] ?? ''))}
            </span>
          </div>
        )
      })}
    </div>
  )
}
