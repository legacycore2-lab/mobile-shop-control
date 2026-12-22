// src/pages/import/components/ImportResultCard.tsx
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react'
import type { ImportResult } from '@/repositories/import.repository'
import { cn } from '@/lib/cn'

interface Props {
  title:  string
  unit:   string
  result: ImportResult
}

export function ImportResultCard({ title, unit, result }: Props) {
  const clean = result.failed === 0
  return (
    <div className="space-y-3">
      <div className="bg-surface border border-line rounded-2xl p-6 flex flex-col items-center gap-4 text-center">
        <div className={cn(
          'w-16 h-16 rounded-2xl flex items-center justify-center',
          clean ? 'bg-success/10' : 'bg-accent-2/10',
        )}>
          {clean
            ? <CheckCircle size={32} className="text-success" />
            : <AlertTriangle size={32} className="text-accent-2-ink" />}
        </div>

        <div>
          <h2 className="text-base font-bold text-fg">{title}</h2>
          <p className="text-sm text-muted mt-1">
            {result.success > 0 && `تم استيراد ${result.success} ${unit} بنجاح`}
            {result.failed > 0 && `${result.success > 0 ? ' · ' : ''}فشل ${result.failed}`}
          </p>
        </div>

        <div className="flex gap-4">
          <div className="text-center px-6 py-3 bg-success/10 rounded-xl">
            <p className="text-2xl font-bold text-success">{result.success}</p>
            <p className="text-xs text-success mt-1">نجح</p>
          </div>
          {result.failed > 0 && (
            <div className="text-center px-6 py-3 bg-danger/10 rounded-xl">
              <p className="text-2xl font-bold text-danger">{result.failed}</p>
              <p className="text-xs text-danger mt-1">فشل</p>
            </div>
          )}
        </div>
      </div>

      {result.errors.length > 0 && (
        <div className="bg-surface border border-danger/30 rounded-xl p-4">
          <h3 className="text-sm font-bold text-danger mb-3 flex items-center gap-2">
            <XCircle size={15} /> أخطاء الاستيراد
          </h3>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {result.errors.map((e, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-danger">
                <span className="font-mono text-muted w-12 flex-shrink-0">
                  {e.row > 0 ? `صف ${e.row}` : 'عام'}
                </span>
                <span>{e.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
