// src/pages/import/components/ProgressBar.tsx
export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs text-muted mb-2">
        <span>جاري الاستيراد...</span>
        <span>{done} / {total} ({pct}%)</span>
      </div>
      <div className="w-full h-3 bg-surface-2 rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
