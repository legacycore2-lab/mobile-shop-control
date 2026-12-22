// src/pages/devices/DeviceDrawer.tsx
import { formatDate } from '@/lib/dateKey'
import { X } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { STATUS_MAP, CONDITION_MAP } from './constants'
import type { MobileDeviceView } from '@/types/database'
import { useNumberVisibility } from '@/hooks/usePermissions'

export function DeviceDrawer({ device, onClose }: { device: MobileDeviceView; onClose: () => void }) {
  const vis = useNumberVisibility()
  const status = STATUS_MAP[device.status]
  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-end"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface h-full w-full max-w-sm shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line flex-shrink-0">
          <div>
            <p className="text-base font-bold text-fg">
              {device.brand_name} {device.model_name}
            </p>
            <p className="text-xs text-muted font-mono mt-0.5">{device.imei1}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">الحالة</span>
            <Badge variant={status.variant} dot>{status.label}</Badge>
          </div>

          {/* Specs */}
          <div className="bg-surface-2 rounded-xl p-4 space-y-3">
            <p className="text-xs font-bold text-muted uppercase tracking-widest">المواصفات</p>
            {[
              ['IMEI 1', device.imei1, true],
              ['IMEI 2', device.imei2],
              ['الرقم التسلسلي', device.serial_number],
              ['السعة', device.storage],
              ['اللون', device.color],
              ['الحالة', CONDITION_MAP[device.condition] ?? device.condition],
            ].map(([label, value, mono]) =>
              value ? (
                <div key={String(label)} className="flex items-center justify-between gap-4">
                  <span className="text-xs text-muted">{label}</span>
                  <span className={cn('text-xs text-fg font-medium', mono && 'font-mono')}>{value}</span>
                </div>
              ) : null
            )}
          </div>

          {/* Purchase */}
          <div className="bg-surface-2 rounded-xl p-4 space-y-3">
            <p className="text-xs font-bold text-muted uppercase tracking-widest">بيانات الشراء</p>
            {[
              ['المورد', device.supplier_name],
              ['تاريخ الشراء', formatDate(device.purchase_date)],
              ['سعر الشراء', vis.cost ? `${device.cost_price.toLocaleString('ar-EG')} ج.م` : '•••'],
              ['سعر البيع', device.selling_price ? `${device.selling_price.toLocaleString('ar-EG')} ج.م` : null],
              ['الضمان', device.warranty_months ? `${device.warranty_months} شهر` : null],
              ['انتهاء الضمان', device.warranty_expires_at
                ? formatDate(device.warranty_expires_at)
                : null],
            ].map(([label, value]) =>
              value ? (
                <div key={String(label)} className="flex items-center justify-between gap-4">
                  <span className="text-xs text-muted">{label}</span>
                  <span className="text-xs text-fg font-medium">{value}</span>
                </div>
              ) : null
            )}
          </div>

          {/* Sale info */}
          {device.status === 'sold' && device.customer_name && (
            <div className="bg-success/10 border border-success/30 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-success uppercase tracking-widest">بيانات البيع</p>
              {[
                ['العميل', device.customer_name],
                ['تليفون', device.customer_phone],
                ['سعر البيع الفعلي', device.actual_selling_price ? (vis.revenue ? `${device.actual_selling_price.toLocaleString('ar-EG')} ج.م` : '•••') : null],
                ['تاريخ البيع', device.sold_at ? formatDate(device.sold_at) : null],
              ].map(([label, value]) =>
                value ? (
                  <div key={String(label)} className="flex items-center justify-between gap-4">
                    <span className="text-xs text-success">{label}</span>
                    <span className="text-xs text-success font-medium">{value}</span>
                  </div>
                ) : null
              )}
            </div>
          )}

          {/* Meta */}
          <div className="text-xs text-muted space-y-1">
            <p>أضافه: {device.added_by_name}</p>
            <p>بتاريخ: {formatDate(device.created_at)}</p>
            {device.location && <p>الموقع: {device.location}</p>}
            {device.notes    && <p>ملاحظات: {device.notes}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

