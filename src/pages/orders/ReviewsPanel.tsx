// src/pages/orders/ReviewsPanel.tsx
// مراجعة تقييمات العملاء قبل ظهورها في الكتالوج
import { Star, Check, X } from 'lucide-react'
import { fmtOrderDate } from './constants'
import { useCatalogReviews, useSetReviewStatus } from '@/hooks/useCatalogAdmin'
import type { ReviewStatus } from '@/types/database'

const STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: 'بانتظار المراجعة', approved: 'ظاهر', rejected: 'مرفوض',
}

export function ReviewsPanel({ canEdit }: { canEdit: boolean }) {
  const { data: reviews = [] } = useCatalogReviews()
  const setStatus = useSetReviewStatus()

  if (reviews.length === 0) return null
  const pending = reviews.filter(r => r.status === 'pending').length

  return (
    <div className="bg-surface border border-line rounded-xl p-4 space-y-3">
      <p className="text-sm font-bold text-fg">
        تقييمات العملاء {pending > 0 && <span className="text-accent-2-ink">({pending} بانتظار المراجعة)</span>}
      </p>
      <div className="space-y-2 max-h-72 overflow-y-auto">
        {reviews.map(r => (
          <div key={r.id} className="rounded-lg border border-line bg-surface-2 p-3 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-fg">{r.customer_name}</span>
                <span className="flex items-center gap-0.5 text-xs text-accent-2-ink"><Star size={12} className="fill-accent-2 text-accent-2-ink" />{r.rating}</span>
                <span className="text-xs text-muted">{fmtOrderDate(r.created_at)}</span>
              </div>
              {r.comment && <p className="text-sm text-fg">{r.comment}</p>}
              <p className="text-xs text-muted">{STATUS_LABEL[r.status]}</p>
            </div>
            {canEdit && (
              <div className="flex gap-1.5 flex-shrink-0">
                {r.status !== 'approved' && (
                  <button onClick={() => setStatus.mutate({ id: r.id, status: 'approved' })} aria-label="قبول"
                    className="w-8 h-8 rounded-lg bg-success hover:bg-success/90 text-on-accent flex items-center justify-center"><Check size={14} /></button>
                )}
                {r.status !== 'rejected' && (
                  <button onClick={() => setStatus.mutate({ id: r.id, status: 'rejected' })} aria-label="رفض"
                    className="w-8 h-8 rounded-lg border border-line text-muted flex items-center justify-center"><X size={14} /></button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
