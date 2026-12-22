// src/components/shared/BarcodeLabelModal.tsx
// ── Barcode Label Generator — QR + item name — 1.50 in × 0.98 in (38mm × 25mm) ─

import React, { useRef, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { printBarcodeLabels, labelCaption, batteryHtml, type BarcodeLabel } from '@/lib/printBarcodeLabel'
import { X, Printer, QrCode } from 'lucide-react'
import { LabelSettingsPanel } from '@/components/shared/LabelSettingsPanel'

// ── QR Canvas Preview ─────────────────────────────────────────────────────────

function QRCanvas({ value, size = 140 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError]   = useState(false)
  useEffect(() => {
    if (!canvasRef.current) return
    QRCode.toCanvas(canvasRef.current, value, {
      width: size, margin: 1,
      color: { dark: '#000000', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    }).catch(() => setError(true))
  }, [value, size])
  if (error)
    return (
      <div style={{ width: size, height: size, background: 'var(--surface-2)', borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 10, color: 'var(--muted)' }}>QR Error</span>
      </div>
    )
  return <canvas ref={canvasRef} width={size} height={size} style={{ borderRadius: 4 }} />
}

export type { BarcodeLabel }


interface Props { label: BarcodeLabel; onClose: () => void }

// ── Main Modal ────────────────────────────────────────────────────────────────

export function BarcodeLabelModal({ label, onClose }: Props) {
  const [copies, setCopies] = useState(1)
  const condLabel =
    label.condition === 'new'         ? 'جديد'
    : label.condition === 'used'      ? 'مستعمل'
    : label.condition === 'refurbished' ? 'مجدد'
    : (label.condition ?? '')

  const deviceFields = label.type === 'device' ? [
    label.imei1     && ['IMEI 1',   label.imei1],
    label.imei2     && ['IMEI 2',   label.imei2],
    label.storage   && ['التخزين', label.storage],
    label.color     && ['اللون',    label.color],
    label.condition && ['الحالة',   condLabel],
    label.warranty  && ['الضمان',   label.warranty],
    label.supplier  && ['المورد',   label.supplier],
    label.invoice   && ['الفاتورة', label.invoice],
  ].flatMap(x => x ? [x as [string, string]] : []) : [
    label.category  && ['الفئة',    label.category],
    label.sku       && ['SKU',       label.sku],
    label.quantity  && ['الكمية',   `${label.quantity} ${label.unit ?? 'قطعة'}`],
    label.extra     && ['ملاحظات',  label.extra],
  ].flatMap(x => x ? [x as [string, string]] : [])

  return (
    <div
      className="fixed inset-0 bg-scrim/60 z-[60] flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-surface rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <QrCode size={18} className="text-accent" />
            <h2 className="text-base font-bold text-fg">باركود جاهز للطباعة</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Preview */}
        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">

          {/* Main info */}
          <div className="bg-surface-2 rounded-xl p-3 space-y-1">
            <p className="font-bold text-fg text-sm text-center">{label.name}</p>
            {label.subName && (
              <p className="text-xs text-muted text-center">{label.subName}</p>
            )}
          </div>

          {/* Detail fields */}
          {deviceFields.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {deviceFields.map(([l, v]) => (
                <div key={l} className="bg-surface-2 rounded-lg px-2.5 py-1.5 border border-line">
                  <div className="text-xs text-muted">{l}</div>
                  <div className="text-xs font-semibold text-fg font-mono mt-0.5">{v}</div>
                </div>
              ))}
            </div>
          )}

          {/* Prices */}
          <div className="flex gap-2">
            {label.cost_price !== undefined && label.cost_price > 0 && (
              <div className="flex-1 bg-accent-2/10 border border-accent-2/30 rounded-lg px-3 py-2 text-center">
                <div className="text-xs text-muted">سعر الشراء</div>
                <div className="text-sm font-bold text-accent-2-ink">
                  {label.cost_price.toLocaleString('en-US')} ج
                </div>
              </div>
            )}
            {label.price !== undefined && label.price > 0 && (
              <div className="flex-1 bg-success/10 border border-success/30 rounded-lg px-3 py-2 text-center">
                <div className="text-xs text-muted">سعر البيع</div>
                <div className="text-sm font-bold text-success">
                  {label.price.toLocaleString('en-US')} ج
                </div>
              </div>
            )}
          </div>

          {/* QR preview only */}
          <div className="bg-surface border border-line rounded-xl p-4 flex flex-col items-center gap-2">
            <QRCanvas value={label.code} size={140} />
            <p className="text-xs font-bold text-fg text-center">
              {labelCaption(label)}
            </p>
            {label.battery != null && (
              <p className="text-xs font-bold text-fg text-center"
                dangerouslySetInnerHTML={{ __html: batteryHtml(label.battery) }} />
            )}
          </div>

          {/* Label size + rotation settings */}
          <LabelSettingsPanel />

          {/* Copies */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-fg">عدد النسخ</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCopies(c => Math.max(1, c - 1))}
                className="w-8 h-8 rounded-lg border border-line bg-surface text-fg font-bold text-lg flex items-center justify-center hover:bg-surface-2 transition-colors"
              >−</button>
              <span className="w-8 text-center text-sm font-bold text-fg">{copies}</span>
              <button
                onClick={() => setCopies(c => Math.min(10, c + 1))}
                className="w-8 h-8 rounded-lg border border-line bg-surface text-fg font-bold text-lg flex items-center justify-center hover:bg-surface-2 transition-colors"
              >+</button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-5 pb-5">
          <button
            onClick={onClose}
            className="flex-1 h-10 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors"
          >
            إغلاق
          </button>
          <button
            onClick={() => void printBarcodeLabels([{ label, copies }])}
            className="flex-1 h-10 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center justify-center gap-2"
          >
            <Printer size={15} /> طباعة {copies > 1 ? `(${copies} نسخ)` : ''}
          </button>
        </div>
      </div>
    </div>
  )
}
