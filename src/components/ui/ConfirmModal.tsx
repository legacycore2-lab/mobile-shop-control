// src/components/ui/ConfirmModal.tsx
import { AlertTriangle, X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface ConfirmModalProps {
  title:       string
  message:     string
  confirmText?: string
  cancelText?:  string
  variant?:    'danger' | 'warning'
  onConfirm:   () => void
  onCancel:    () => void
  loading?:    boolean
}

export function ConfirmModal({
  title, message,
  confirmText = 'تأكيد',
  cancelText  = 'إلغاء',
  variant     = 'danger',
  onConfirm, onCancel, loading,
}: ConfirmModalProps) {
  const isDanger  = variant === 'danger'
  const iconColor = isDanger ? 'text-danger' : 'text-accent-2-ink'
  const iconBg    = isDanger ? 'bg-danger/10' : 'bg-accent-2/10'
  const btnColor  = isDanger
    ? 'bg-danger hover:bg-danger/90 focus:ring-danger'
    : 'bg-accent-2 hover:bg-accent-2/90 focus:ring-accent-2'

  return (
    <div
      className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div className="bg-surface rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div className="flex items-center gap-3">
            <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', iconBg)}>
              <AlertTriangle size={16} className={iconColor} />
            </div>
            <p className="text-sm font-bold text-fg">{title}</p>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5">
          <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
            {message}
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 h-11 rounded-xl border border-line text-sm font-semibold text-fg hover:bg-surface-2 transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={cn(
              'flex-1 h-11 rounded-xl text-on-accent text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 flex items-center justify-center gap-2',
              btnColor,
            )}
          >
            {loading && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
