// src/pages/import/components/DevicePreviewTable.tsx
import { useState } from 'react'
import type { ParsedSheet } from '@/services/import.service'
import type { ImportDeviceRow } from '@/repositories/import.repository'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { CONDITION_LABELS, PREVIEW_LIMIT } from '../constants'
import { PreviewToolbar } from './PreviewToolbar'
import { RowStatusCell } from './RowStatusCell'

const TH = 'px-3 py-2 font-semibold text-muted'

function conditionClass(condition: string): string {
  if (condition === 'new')  return 'bg-success/15 text-success'
  if (condition === 'used') return 'bg-accent-2/15 text-accent-2-ink'
  return 'bg-accent/15 text-accent'
}

export function DevicePreviewTable({ sheet }: { sheet: ParsedSheet<ImportDeviceRow> }) {
  const [showErrors, setShowErrors] = useState(true)
  const filtered = showErrors ? sheet.rows : sheet.rows.filter(r => r.valid)
  const visible  = filtered.slice(0, PREVIEW_LIMIT)

  return (
    <div>
      <PreviewToolbar
        shown={visible.length}
        total={filtered.length}
        showErrors={showErrors}
        onToggle={() => setShowErrors(v => !v)}
      />
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-surface-2 border-b border-line">
              <th className={cn(TH, 'text-right w-10')}>الصف</th>
              <th className={cn(TH, 'text-right')}>IMEI 1</th>
              <th className={cn(TH, 'text-right')}>الماركة</th>
              <th className={cn(TH, 'text-right')}>الموديل</th>
              <th className={cn(TH, 'text-right')}>التخزين</th>
              <th className={cn(TH, 'text-right')}>الحالة</th>
              <th className={cn(TH, 'text-right')}>التكلفة</th>
              <th className={cn(TH, 'text-right')}>تاريخ الشراء</th>
              <th className={cn(TH, 'text-right')}>المراجعة</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(r => (
              <tr key={r.rowNum} className={cn(
                'border-b border-line last:border-0',
                r.valid ? 'hover:bg-surface-2' : 'bg-danger/10',
              )}>
                <td className="px-3 py-2 text-muted font-mono">{r.rowNum}</td>
                <td className="px-3 py-2 font-mono text-fg text-[11px]">
                  {r.data?.imei1 ?? <span className="text-danger">—</span>}
                </td>
                <td className="px-3 py-2 text-fg">{r.data?.brand_name ?? '—'}</td>
                <td className="px-3 py-2 text-fg">{r.data?.model_name ?? '—'}</td>
                <td className="px-3 py-2 text-muted">{r.data?.storage ?? '—'}</td>
                <td className="px-3 py-2">
                  {r.data && (
                    <span className={cn('inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium', conditionClass(r.data.condition))}>
                      {CONDITION_LABELS[r.data.condition] ?? r.data.condition}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono text-fg">
                  {r.data ? fmt(r.data.cost_price) : '—'}
                </td>
                <td className="px-3 py-2 font-mono text-muted text-[11px]">
                  {r.data?.purchase_date ?? '—'}
                </td>
                <td className="px-3 py-2">
                  <RowStatusCell valid={r.valid} errors={r.errors} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
