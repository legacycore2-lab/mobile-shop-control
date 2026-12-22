// src/pages/import/components/ProductPreviewTable.tsx
import { useState } from 'react'
import type { ParsedSheet } from '@/services/import.service'
import type { ImportProductRow } from '@/repositories/import.repository'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { PREVIEW_LIMIT, PRODUCT_TYPE_LABELS } from '../constants'
import { PreviewToolbar } from './PreviewToolbar'
import { RowStatusCell } from './RowStatusCell'

const TH = 'px-3 py-2 font-semibold text-muted'

export function ProductPreviewTable({ sheet }: { sheet: ParsedSheet<ImportProductRow> }) {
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
              <th className={cn(TH, 'text-right')}>اسم المنتج</th>
              <th className={cn(TH, 'text-right')}>الفئة</th>
              <th className={cn(TH, 'text-right')}>النوع</th>
              <th className={cn(TH, 'text-right')}>التكلفة</th>
              <th className={cn(TH, 'text-right')}>سعر البيع</th>
              <th className={cn(TH, 'text-right')}>الكمية</th>
              <th className={cn(TH, 'text-right')}>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(r => (
              <tr key={r.rowNum} className={cn(
                'border-b border-line last:border-0',
                r.valid ? 'hover:bg-surface-2' : 'bg-danger/10',
              )}>
                <td className="px-3 py-2 text-muted font-mono">{r.rowNum}</td>
                <td className="px-3 py-2 text-fg font-medium">
                  {r.data?.name ?? <span className="text-danger">—</span>}
                </td>
                <td className="px-3 py-2 text-muted">{r.data?.category_name ?? '—'}</td>
                <td className="px-3 py-2">
                  {r.data && (
                    <span className={cn(
                      'inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium',
                      r.data.category_type === 'accessory'
                        ? 'bg-accent/15 text-accent'
                        : 'bg-accent-2/15 text-accent-2-ink',
                    )}>
                      {PRODUCT_TYPE_LABELS[r.data.category_type]}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono text-fg">
                  {r.data ? fmt(r.data.cost_price) : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono text-fg">
                  {r.data ? fmt(r.data.selling_price) : '—'}
                </td>
                <td className="px-3 py-2 text-right font-mono font-semibold text-fg">
                  {r.data?.stock_qty ?? '—'}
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
