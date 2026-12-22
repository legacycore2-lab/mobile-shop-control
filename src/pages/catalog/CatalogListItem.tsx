// src/pages/catalog/CatalogListItem.tsx
// عرض المنتج كسطر في قائمة: صورة صغيرة + الاسم والسعر والمواصفات + زر الإضافة
import { Smartphone, Package, Wrench, Plus, Check, Heart, GitCompareArrows } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtPriceAr } from '@/lib/fmt'
import { ConditionBadge } from './ConditionBadge'
import { catalogService, type CatalogEntry, type CatalogGroup } from '@/services/catalog.service'

const GROUP_STYLE: Record<CatalogGroup, { icon: React.ElementType; label: string; tint: string; color: string }> = {
  device:     { icon: Smartphone, label: 'موبايل',    tint: 'bg-success/10', color: 'text-success' },
  accessory:  { icon: Package,    label: 'إكسسوار',   tint: 'bg-accent/10',   color: 'text-accent' },
  spare_part: { icon: Wrench,     label: 'قطعة غيار', tint: 'bg-surface-2',        color: 'text-muted' },
}

interface Props {
  entry:     CatalogEntry
  inCartQty: number
  installmentFrom: number | null
  onAdd:     () => void
  onOpen:    () => void
  favorite:  { active: boolean; onToggle: () => void }
  compare:   { active: boolean; disabled: boolean; onToggle: () => void } | null
}

export function CatalogListItem({ entry, inCartQty, installmentFrom, onAdd, onOpen, favorite, compare }: Props) {
  const g          = GROUP_STYLE[entry.group]
  const Icon       = g.icon
  const soldOut    = entry.maxQty < 1
  const reachedMax = inCartQty >= entry.maxQty

  return (
    <div className={cn(
      'bg-surface border border-line rounded-2xl p-2.5 sm:p-3 flex items-stretch gap-3',
      soldOut && 'opacity-65',
    )}>
      <div onClick={onOpen}
        className={cn('relative w-24 sm:w-32 shrink-0 rounded-xl flex items-center justify-center cursor-pointer', soldOut ? 'bg-surface-2' : g.tint)}>
        {entry.image
          ? <img src={entry.image} alt={entry.title} loading="lazy" className="max-h-24 sm:max-h-28 max-w-full object-contain p-2" />
          : <Icon size={36} strokeWidth={1.3} className={soldOut ? 'text-muted' : g.color} />}
        {entry.oldPrice !== null && !soldOut && (
          <span className="absolute top-1.5 right-1.5 text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-danger text-on-accent">
            −{catalogService.discountPercent(entry.price, entry.oldPrice)}%
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div onClick={onOpen} className="cursor-pointer">
          <p className="text-xs text-muted flex items-center gap-2 mb-1">
            {entry.condition
              ? <ConditionBadge condition={entry.condition} />
              : <span>{entry.subtitle}</span>}
            <span className={cn('font-semibold', soldOut ? 'text-danger' : 'text-success')}>
              {soldOut ? 'نفد' : 'متوفر'}
            </span>
          </p>
          <p className="text-sm sm:text-base font-semibold text-fg leading-snug">{entry.title}</p>
        </div>

        {entry.details.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {entry.details.map(d => (
              <span key={d} className="px-1.5 py-0.5 rounded-md text-[11px] sm:text-xs bg-surface-2 text-muted">
                {d}
              </span>
            ))}
          </div>
        )}

        {entry.note && (
          <p dir="auto" className="text-[11px] sm:text-xs text-accent-2-ink line-clamp-2 break-words">
            {entry.note}
          </p>
        )}

        <div className="flex items-end justify-between gap-2 mt-auto">
          <div>
            {entry.oldPrice !== null && (
              <p className="text-xs text-muted line-through">{fmtPriceAr(entry.oldPrice)}</p>
            )}
            <p className="text-lg font-bold text-fg leading-none">
              {fmtPriceAr(entry.price)}
            </p>
            {installmentFrom !== null && (
              <p className="text-[11px] font-semibold text-success mt-1">
                قسّط من {fmtPriceAr(installmentFrom)} / شهر
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={favorite.onToggle} aria-label="المفضلة"
              className="w-9 h-9 rounded-full border border-line flex items-center justify-center">
              <Heart size={15} className={favorite.active ? 'fill-danger text-danger' : 'text-muted'} />
            </button>
            {compare && (
              <button onClick={compare.onToggle} disabled={compare.disabled && !compare.active} aria-label="قارن"
                className={cn(
                  'w-9 h-9 rounded-full border flex items-center justify-center disabled:opacity-40',
                  compare.active ? 'bg-accent text-on-accent border-accent' : 'border-line text-muted',
                )}>
                <GitCompareArrows size={15} />
              </button>
            )}
            <button onClick={onAdd} disabled={soldOut || reachedMax}
              className={cn(
                'h-9 px-3 rounded-[10px] text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed',
                soldOut
                  ? 'bg-surface-2 text-muted'
                  : inCartQty > 0
                    ? 'bg-success/10 text-success border border-success/30 disabled:opacity-80'
                    : 'bg-accent hover:bg-accent/90 text-on-accent',
              )}>
              {soldOut ? 'غير متاح' : inCartQty > 0 ? <><Check size={14} /> {inCartQty}</> : <><Plus size={14} /> أضف</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
