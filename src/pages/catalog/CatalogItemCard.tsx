// src/pages/catalog/CatalogItemCard.tsx
import { Smartphone, Package, Wrench, ShoppingCart, Check, GitCompareArrows, Heart } from 'lucide-react'
import { cn } from '@/lib/cn'
import { fmtPriceAr } from '@/lib/fmt'
import { ConditionBadge } from './ConditionBadge'
import { catalogService, type CatalogEntry, type CatalogGroup } from '@/services/catalog.service'

const GROUP_ICON: Record<CatalogGroup, React.ElementType> = {
  device:     Smartphone,
  accessory:  Package,
  spare_part: Wrench,
}

interface Props {
  entry:           CatalogEntry
  inCartQty:       number
  installmentFrom: number | null
  onAdd:           () => void
  onOpen:          () => void
  favorite:        { active: boolean; onToggle: () => void }
  compare:         { active: boolean; disabled: boolean; onToggle: () => void } | null   // null = الصنف مش موبايل
}

export function CatalogItemCard({ entry, inCartQty, installmentFrom, onAdd, onOpen, favorite, compare }: Props) {
  const Icon       = GROUP_ICON[entry.group]
  const soldOut    = entry.maxQty < 1
  const reachedMax = inCartQty >= entry.maxQty
  const specLine   = entry.details.join('  |  ')

  return (
    <div className={cn(
      'bg-surface border border-line rounded-2xl p-3 sm:p-4 flex flex-col gap-3 shadow-[0_2px_10px_var(--border)] hover:shadow-[0_8px_24px_var(--border)] transition-shadow',
      soldOut && 'opacity-70',
    )}>
      <div className="flex items-start justify-between min-h-7">
        <div className="flex flex-col items-start gap-1">
          {soldOut
            ? <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-danger/15 text-danger">نفد</span>
            : entry.condition && <ConditionBadge condition={entry.condition} />}
          {entry.oldPrice !== null && !soldOut && (
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-danger text-on-accent">
              عرض −{catalogService.discountPercent(entry.price, entry.oldPrice)}%
            </span>
          )}
        </div>
        <button
          onClick={favorite.onToggle}
          aria-label="المفضلة"
          aria-pressed={favorite.active}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-2">
          <Heart size={17} className={favorite.active ? 'fill-danger text-danger' : 'text-muted'} />
        </button>
      </div>

      <div onClick={onOpen} className="group relative h-28 sm:h-36 flex items-center justify-center cursor-pointer">
        {entry.image
          ? <img src={entry.image} alt={entry.title} loading="lazy"
              className={cn('max-h-full max-w-full object-contain transition-opacity duration-200', entry.image2 && 'group-hover:opacity-0')} />
          : <Icon size={56} strokeWidth={1.2} className="text-muted" />}
        {entry.image && entry.image2 && (
          <>
            <img src={entry.image2} alt="" loading="lazy" aria-hidden="true"
              className="absolute inset-0 m-auto max-h-full max-w-full object-contain opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            <span aria-hidden="true" className="absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-accent group-hover:bg-muted" />
              <span className="w-1.5 h-1.5 rounded-full bg-muted group-hover:bg-accent" />
            </span>
          </>
        )}
        {compare && (
          <button
            onClick={e => { e.stopPropagation(); compare.onToggle() }}
            disabled={compare.disabled && !compare.active}
            className={cn(
              'absolute bottom-0 right-0 h-7 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 border transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
              compare.active
                ? 'bg-accent text-on-accent border-accent'
                : 'bg-surface text-muted border-line',
            )}>
            <GitCompareArrows size={13} /> {compare.active ? 'في المقارنة' : 'قارن'}
          </button>
        )}
      </div>

      <div onClick={onOpen} className="cursor-pointer text-center space-y-1">
        <p dir="auto" className="text-sm sm:text-base font-bold text-fg leading-snug">{entry.title}</p>
        {specLine
          ? <p dir="ltr" className="text-[11px] sm:text-xs text-muted truncate">{specLine}</p>
          : <p className="text-xs text-muted">{entry.subtitle}</p>}
        {entry.note && (
          <p dir="auto" className="text-[11px] sm:text-xs text-accent-2-ink line-clamp-2 break-words">
            {entry.note}
          </p>
        )}
      </div>

      <div className="text-center mt-auto">
        {entry.oldPrice !== null && (
          <p className="text-xs text-muted line-through">{fmtPriceAr(entry.oldPrice)}</p>
        )}
        <p className="text-lg sm:text-xl font-extrabold text-accent">{fmtPriceAr(entry.price)}</p>
        {installmentFrom !== null && (
          <p className="text-[11px] sm:text-xs font-semibold text-success mt-0.5">
            قسّط من {fmtPriceAr(installmentFrom)} / شهر
          </p>
        )}
        {entry.kind === 'device' && entry.maxQty > 1 && (
          <p className="text-xs text-muted mt-0.5">متاح {entry.maxQty} قطع</p>
        )}
      </div>

      <button
        onClick={onAdd}
        disabled={soldOut || reachedMax}
        className={cn(
          'h-11 w-full rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:cursor-not-allowed',
          soldOut
            ? 'bg-surface-2 text-muted'
            : inCartQty > 0
              ? 'bg-success/10 text-success border border-success/30 disabled:opacity-80'
              : 'bg-accent hover:bg-accent/90 text-on-accent',
        )}
      >
        {soldOut
          ? 'غير متاح'
          : inCartQty > 0
            ? <><Check size={16} /> في السلة ({inCartQty})</>
            : <><ShoppingCart size={16} /> أضف إلى السلة</>}
      </button>
    </div>
  )
}
