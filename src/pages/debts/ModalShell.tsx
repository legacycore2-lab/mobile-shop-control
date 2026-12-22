// src/pages/debts/ModalShell.tsx
import { X } from 'lucide-react'

interface ModalShellProps {
  title:    string
  error:    string
  saving:   boolean
  onSubmit: () => void
  onClose:  () => void
  children: React.ReactNode
}

export function ModalShell({ title, error, saving, onSubmit, onClose, children }: ModalShellProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50 p-4">
      <form
        onSubmit={e => { e.preventDefault(); onSubmit() }}
        className="w-full max-w-md max-h-full overflow-y-auto rounded-2xl bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-sm font-bold text-fg">{title}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="text-muted hover:text-muted">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 px-5 py-4">
          {children}
          {error && <p className="text-sm text-danger">{error}</p>}
        </div>
        <div className="flex gap-3 px-5 pb-5">
          <button type="button" onClick={onClose}
            className="h-10 flex-1 rounded-lg border border-line text-sm text-fg">
            إلغاء
          </button>
          <button type="submit" disabled={saving}
            className="h-10 flex-1 rounded-lg bg-accent text-sm font-semibold text-on-accent hover:bg-accent/90 disabled:opacity-50">
            حفظ
          </button>
        </div>
      </form>
    </div>
  )
}
