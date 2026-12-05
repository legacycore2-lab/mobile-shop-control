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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={e => { e.preventDefault(); onSubmit() }}
        className="w-full max-w-md max-h-full overflow-y-auto rounded-2xl bg-white dark:bg-gray-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 px-5 py-4">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 px-5 py-4">
          {children}
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
        <div className="flex gap-3 px-5 pb-5">
          <button type="button" onClick={onClose}
            className="h-10 flex-1 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300">
            إلغاء
          </button>
          <button type="submit" disabled={saving}
            className="h-10 flex-1 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
            حفظ
          </button>
        </div>
      </form>
    </div>
  )
}
