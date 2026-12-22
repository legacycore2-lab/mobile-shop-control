// src/pages/catalog/CatalogDetailModal.tsx
import { useState } from 'react'
import { X, Share2, MessageCircle, Phone, Plus, Check, Smartphone, Package, Wrench } from 'lucide-react'
import { fmt } from '@/lib/fmt'
import { whatsappUrl } from '@/lib/whatsapp'
import { InstallmentCalculator } from './InstallmentCalculator'
import { catalogService, type CatalogEntry } from '@/services/catalog.service'
import type { StoreInfo } from '@/types/database'

const ICON = { device: Smartphone, accessory: Package, spare_part: Wrench } as const

interface Props {
  entry:     CatalogEntry
  inCartQty: number
  store:     StoreInfo | null
  onAdd:     () => void
  onClose:   () => void
}

function pageUrl(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}catalog`
}

export function CatalogDetailModal({ entry, inCartQty, store, onAdd, onClose }: Props) {
  const Icon       = ICON[entry.group]
  const soldOut    = entry.maxQty < 1
  const reachedMax = inCartQty >= entry.maxQty
  const text       = catalogService.shareText(entry, pageUrl())
  const images     = [entry.image, entry.image2].filter((src): src is string => !!src)
  const [imageIndex, setImageIndex] = useState(0)
  const shownImage = images[imageIndex] ?? null

  async function share() {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: entry.title, text }); return } catch { return }
    }
    window.open(whatsappUrl('', text), '_blank', 'noreferrer')
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div dir="rtl" className="bg-surface w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto">
        <div className="relative h-64 bg-surface-2 flex items-center justify-center rounded-t-3xl">
          {shownImage
            ? <img src={shownImage} alt={entry.title} className="max-h-full max-w-full object-contain p-5 pb-16" />
            : <Icon size={72} strokeWidth={1.2} className="text-muted" />}
          {images.length > 1 && (
            <div className="absolute bottom-3 right-1/2 translate-x-1/2 flex gap-2">
              {images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setImageIndex(i)}
                  aria-label={`صورة ${i + 1}`}
                  aria-pressed={i === imageIndex}
                  className={`w-12 h-12 rounded-lg bg-paper border-2 overflow-hidden ${i === imageIndex ? 'border-accent' : 'border-line'}`}
                >
                  <img src={src} alt="" className="w-full h-full object-contain p-1" />
                </button>
              ))}
            </div>
          )}
          <button onClick={onClose} aria-label="إغلاق"
            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-surface/90 flex items-center justify-center text-muted">
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <p className="text-xs text-muted mb-1">{entry.subtitle}</p>
            <h2 className="text-xl font-bold text-fg">{entry.title}</h2>
          </div>

          {entry.specs.length > 0 ? (
            <div className="rounded-2xl border border-line divide-y divide-line">
              {entry.specs.map(sp => (
                <div key={sp.label} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span className="text-muted">{sp.label}</span>
                  <span className="font-semibold text-fg">{sp.value}</span>
                </div>
              ))}
            </div>
          ) : null}

          {entry.note && (
            <div className="rounded-2xl border border-accent-2/30 bg-accent-2/10 px-4 py-3">
              <p className="text-xs font-semibold text-accent-2-ink mb-1">ملاحظات</p>
              <p dir="auto" className="text-sm text-accent-2-ink whitespace-pre-line break-words">{entry.note}</p>
            </div>
          )}

          <div className="flex items-end justify-between">
            <div>
              {entry.oldPrice !== null && (
                <p className="text-sm text-muted line-through mb-1">
                  {fmt(entry.oldPrice)} ج
                  <span className="mr-2 text-xs font-bold text-danger no-underline inline-block">
                    −{catalogService.discountPercent(entry.price, entry.oldPrice)}%
                  </span>
                </p>
              )}
              <p className="text-3xl font-bold text-fg leading-none">
                {fmt(entry.price)} <span className="text-base font-medium text-muted">ج</span>
              </p>
            </div>
            <p className={soldOut ? 'text-sm text-danger' : 'text-sm text-success'}>
              {soldOut ? 'نفد' : entry.kind === 'device' ? `متاح ${entry.maxQty} قطع` : 'متوفر'}
            </p>
          </div>

          {entry.kind === 'device' && store?.installment_enabled && (
            <InstallmentCalculator price={entry.price} store={store} />
          )}

          <div className="flex gap-2">
            <button onClick={onAdd} disabled={soldOut || reachedMax}
              className="flex-1 h-12 rounded-xl bg-accent hover:bg-accent/90 disabled:bg-surface-2 disabled:text-muted disabled:cursor-not-allowed text-on-accent font-semibold flex items-center justify-center gap-2">
              {soldOut ? 'غير متاح' : inCartQty > 0 ? <><Check size={16} /> في السلة ({inCartQty})</> : <><Plus size={16} /> أضف للسلة</>}
            </button>
            <button onClick={() => void share()} aria-label="مشاركة"
              className="w-12 h-12 rounded-xl border border-line flex items-center justify-center text-fg">
              <Share2 size={18} />
            </button>
          </div>

          {(store?.whatsapp || store?.phone) && (
            <div className="flex gap-2">
              {store.phone && (
                <a href={`tel:${store.phone}`}
                  className="flex-1 h-11 rounded-xl border border-line text-fg text-sm font-semibold flex items-center justify-center gap-2">
                  <Phone size={16} /> اتصال
                </a>
              )}
              {store.whatsapp && (
                <a href={whatsappUrl(store.whatsapp, `مرحبًا، عايز أستفسر عن ${entry.title}`)} target="_blank" rel="noreferrer"
                  className="flex-1 h-11 rounded-xl border border-success text-success text-sm font-semibold flex items-center justify-center gap-2">
                  <MessageCircle size={16} /> واتساب
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
