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
    blue:   'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    green:  'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    amber:  'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
    red:    'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
    teal:   'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400',
  }
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
      <KpiBody label={label} value={value} sub={sub} icon={icon} iconBox={C[color]} />
    </div>
  )
}

// ── Bar Chart (pure CSS) ──────────────────────────────────────────────────────

const BAR_COLOR: Record<string, string> = {
  green: 'bg-green-500', red: 'bg-red-500', amber: 'bg-amber-500', blue: 'bg-blue-500',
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
              <span className="text-[10px] text-gray-500 dark:text-gray-400 whitespace-nowrap">{fmtK(val)}</span>
              <div className={`w-full rounded-t-sm transition-all ${BAR_COLOR[color] ?? BAR_COLOR.blue}`}
                style={{ height: `${Math.max(pct * 0.85, 1)}%` }} />
            </div>
            <span className="text-[10px] leading-tight text-gray-400 dark:text-gray-500 w-full text-center [overflow-wrap:anywhere]">
              {formatLabel(String(d[labelKey] ?? ''))}
            </span>
          </div>
        )
      })}
    </div>
  )
}
