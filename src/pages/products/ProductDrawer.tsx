// src/pages/products/ProductDrawer.tsx
import { useState } from 'react'
import { X, Package, AlertTriangle, Printer } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { BarcodeLabelModal } from '@/components/shared/BarcodeLabelModal'
import { cn } from '@/lib/cn'
import { TYPE_MAP } from './constants'
import { fmt } from '@/lib/fmt'
import type { ProductWithCategory } from '@/repositories/products.repository'
import { useNumberVisibility } from '@/hooks/usePermissions'

export function ProductDrawer({ product: p, onClose }: { product: ProductWithCategory; onClose: () => void }) {
  const vis = useNumberVisibility()
  const [showLabel, setShowLabel] = useState(false)
  const isLow = p.stock_qty <= p.reorder_level

  const rows: { label: string; value: string | number | null | undefined }[] = [
    { label: 'الاسم',           value: p.name },
    { label: 'التصنيف',         value: p.category_name },
    { label: 'النوع',           value: TYPE_MAP[p.product_type]?.label ?? p.product_type },
    { label: 'SKU',             value: p.sku ?? '—' },
    { label: 'الباركود',        value: p.barcode ?? '—' },
    { label: 'الوحدة',          value: p.unit },
    { label: 'سعر الشراء',      value: vis.cost ? `${fmt(p.cost_price)} ج` : '•••' },
    { label: 'سعر البيع',       value: `${fmt(p.selling_price)} ج` },
    { label: 'الكمية في المخزون', value: `${p.stock_qty} ${p.unit}` },
    { label: 'حد إعادة الطلب',  value: `${p.reorder_level} ${p.unit}` },
    { label: 'المورد الافتراضي', value: p.supplier_name ?? '—' },
  ]

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-end"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md h-full bg-surface shadow-2xl flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center">
              <Package size={18} className="text-accent" />
            </div>
            <div>
              <p className="font-bold text-fg text-sm">{p.name}</p>
              <p className="text-xs text-muted">{p.category_name}</p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:bg-surface-2 transition-colors">
            <X size={14} />
          </button>
        </div>

        {/* Status Bar */}
        <div className="px-5 py-3 border-b border-line flex items-center gap-3 flex-wrap">
          <Badge variant={TYPE_MAP[p.product_type]?.variant ?? 'default'}>
            {TYPE_MAP[p.product_type]?.label ?? p.product_type}
          </Badge>
          <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
            p.is_active
              ? 'bg-success/10 text-success border-success/30'
              : 'bg-surface-2 text-muted border-line')}>
            <span className={cn('w-1.5 h-1.5 rounded-full', p.is_active ? 'bg-success' : 'bg-muted')} />
            {p.is_active ? 'نشط' : 'موقوف'}
          </span>
          {isLow && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border bg-danger/10 text-danger border-danger/30">
              <AlertTriangle size={10} /> مخزون منخفض
            </span>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <div className="bg-surface-2 rounded-xl border border-line overflow-hidden">
            {rows.map(({ label, value }, i) => (
              <div key={label} className={cn(
                'flex items-center justify-between px-4 py-3 text-sm',
                i > 0 && 'border-t border-line',
              )}>
                <span className="text-muted">{label}</span>
                <span className="font-semibold text-fg text-left">{value}</span>
              </div>
            ))}
          </div>

          {(p as unknown as {notes?: string}).notes && (
            <div className="bg-surface-2 rounded-xl border border-line p-4">
              <p className="text-xs font-semibold text-muted mb-2">ملاحظات</p>
              <p className="text-sm text-fg leading-relaxed">{(p as unknown as {notes?: string}).notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-line">
          <button onClick={() => setShowLabel(true)}
            className="w-full h-10 rounded-lg bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
            <Printer size={16} /> طباعة ليبل
          </button>
        </div>
      </div>

      {showLabel && (
        <BarcodeLabelModal
          label={{
            type:    'product',
            code:    p.barcode || p.sku || p.id.slice(0, 12),
            name:    p.name,
            subName: p.category_name ?? TYPE_MAP[p.product_type]?.label,
            price:   p.selling_price,
          }}
          onClose={() => setShowLabel(false)}
        />
      )}
    </div>
  )
}
