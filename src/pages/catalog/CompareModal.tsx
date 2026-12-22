// src/pages/catalog/CompareModal.tsx
import { X } from 'lucide-react'
import { fmt } from '@/lib/fmt'
import type { CatalogEntry } from '@/services/catalog.service'

export function CompareModal({ entries, onClose }: { entries: CatalogEntry[]; onClose: () => void }) {
  const labels = entries[0]?.specs.map(s => s.label) ?? []

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div dir="rtl" className="bg-surface w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <h2 className="font-bold text-fg">مقارنة الموبايلات</h2>
          <button onClick={onClose} aria-label="إغلاق"
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted">
            <X size={14} />
          </button>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="w-24" />
              {entries.map(e => (
                <th key={e.key} className="p-4 align-top text-center">
                  <div className="h-24 flex items-center justify-center mb-2">
                    {e.image && <img src={e.image} alt="" className="max-h-full max-w-full object-contain" />}
                  </div>
                  <p className="font-semibold text-fg">{e.title}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              <td className="px-4 py-3 text-muted">السعر</td>
              {entries.map(e => (
                <td key={e.key} className="px-4 py-3 text-center font-bold text-fg">{fmt(e.price)} ج</td>
              ))}
            </tr>
            {labels.map((label, i) => (
              <tr key={label} className="border-t border-line">
                <td className="px-4 py-3 text-muted">{label}</td>
                {entries.map(e => (
                  <td key={e.key} className="px-4 py-3 text-center text-fg">{e.specs[i]?.value ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
