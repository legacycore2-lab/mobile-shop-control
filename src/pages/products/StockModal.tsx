// src/pages/products/StockModal.tsx
import { useState } from 'react'
import { X, Plus, Minus } from 'lucide-react'
import { useAdjustStock } from '@/hooks/useProducts'
import { cn } from '@/lib/cn'
import type { ProductWithCategory } from '@/repositories/products.repository'

export function StockModal({ product, onClose }: { product: ProductWithCategory; onClose: () => void }) {
  const adjustMutation = useAdjustStock()
  const [qty,  setQty]  = useState('')
  const [mode, setMode] = useState<'add' | 'remove'>('add')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(qty)
    if (!n || n <= 0) { setError('أدخل كمية صحيحة أكبر من صفر'); return }
    setError('')
    try {
      await adjustMutation.mutateAsync({ id: product.id, delta: mode === 'add' ? n : -n })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ')
    }
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <h2 className="text-sm font-bold text-fg">تعديل المخزون</h2>
            <p className="text-xs text-muted mt-0.5">{product.name}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={14} />
          </button>
        </div>
        <form onSubmit={e => void handleSubmit(e)} className="px-5 py-4 flex flex-col gap-4">
          {/* Current stock */}
          <div className="bg-surface-2 rounded-xl p-3 flex items-center justify-between">
            <span className="text-xs text-muted">المخزون الحالي</span>
            <span className={cn('text-lg font-bold', product.stock_qty <= product.reorder_level ? 'text-danger' : 'text-fg')}>
              {product.stock_qty} {product.unit}
            </span>
          </div>
          {/* Mode */}
          <div className="grid grid-cols-2 gap-2">
            {([['add', 'إضافة'], ['remove', 'خصم']] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setMode(v)}
                className={cn('h-9 text-sm font-semibold rounded-lg border transition-colors',
                  mode === v
                    ? v === 'add'
                      ? 'bg-success border-success text-on-accent'
                      : 'bg-danger border-danger text-on-accent'
                    : 'bg-surface-2 border-line text-muted')}>
                {v === 'add' ? <Plus size={14} className="inline ml-1" /> : <Minus size={14} className="inline ml-1" />}
                {l}
              </button>
            ))}
          </div>
          {/* Qty input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-fg">الكمية</label>
            <input type="number" min="1" value={qty} onChange={e => setQty(e.target.value)}
              placeholder="أدخل الكمية" autoFocus
              className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
          </div>
          {error && <p className="text-xs text-danger">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors">
              إلغاء
            </button>
            <button type="submit" disabled={adjustMutation.isPending}
              className={cn('h-9 px-5 text-sm font-semibold rounded-lg text-on-accent transition-colors disabled:opacity-50 flex items-center gap-2',
                mode === 'add' ? 'bg-success hover:bg-success/90' : 'bg-danger hover:bg-danger/90')}>
              {adjustMutation.isPending && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
              تأكيد
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Product Form Modal ────────────────────────────────────────────────────────

