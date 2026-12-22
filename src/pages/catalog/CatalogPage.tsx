// src/pages/catalog/CatalogPage.tsx
// صفحة عامة (بدون تسجيل دخول) — عرض البضاعة المتاحة وإرسال طلب
import { useMemo, useState } from 'react'
import { CheckCircle, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useCatalogEntries, useCatalogAnalytics } from '@/hooks/useCatalog'
import { useCart } from '@/hooks/useCart'
import { CatalogHeader } from './CatalogHeader'
import { CatalogHero } from './CatalogHero'
import { BrandStrip } from './BrandStrip'
import { CatalogItemCard } from './CatalogItemCard'
import { CatalogInfo } from './CatalogInfo'
import { CartPanel } from './CartPanel'
import { BrandMark } from './BrandMark'
import { PriceFilter } from './PriceFilter'
import { ConditionFilter } from './ConditionFilter'
import { SortSelect } from './SortSelect'
import { ViewToggle, type CatalogView } from './ViewToggle'
import { CatalogListItem } from './CatalogListItem'
import { PaymentMethods } from './PaymentMethods'
import { ContactButtons } from './ContactButtons'
import { CatalogDetailModal } from './CatalogDetailModal'
import { CompareModal } from './CompareModal'
import { TrackOrderModal } from './TrackOrderModal'
import { ReviewsSection } from './ReviewsSection'
import { useFavorites } from '@/hooks/useFavorites'
import { readJson, writeJson } from '@/lib/clientStorage'
import { catalogService, installmentFrom, type CatalogGroup, type CatalogSort, type CatalogEntry } from '@/services/catalog.service'
import type { CatalogOrderResult } from '@/types/database'

type Filter = 'all' | 'favorites' | CatalogGroup

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all',        label: 'الكل'        },
  { id: 'device',     label: 'موبايلات'    },
  { id: 'accessory',  label: 'إكسسوارات'   },
  { id: 'spare_part', label: 'قطع غيار'    },
  { id: 'favorites',  label: 'المفضلة'     },
]

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function CatalogPage() {
  const { entries, store, reviews, isLoading, isError, refetch } = useCatalogEntries()
  const cart = useCart()
  const favorites = useFavorites()
  const logView = useCatalogAnalytics()
  const [filter,   setFilter]   = useState<Filter>('all')
  const [search,   setSearch]   = useState(() => new URLSearchParams(window.location.search).get('q') ?? '')
  const [sort,     setSort]     = useState<CatalogSort>('default')
  const [view,     setViewState] = useState<CatalogView>(() => readJson<CatalogView>('catalog:view', 'grid'))
  const [openKey,  setOpenKey]  = useState<string | null>(null)
  const [compareKeys, setCompareKeys] = useState<string[]>([])
  const [showCompare, setShowCompare] = useState(false)
  const [track,    setTrack]    = useState<{ number: string } | null>(null)
  const [brand,    setBrand]    = useState<string | null>(null)
  const [condition, setCondition] = useState<string | null>(null)
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [showCart, setShowCart] = useState(false)
  const [done,     setDone]     = useState<CatalogOrderResult | null>(null)

  const brands = useMemo(() => catalogService.brandCounts(entries), [entries])
  const conditions = useMemo(
    () => [...new Set(entries.flatMap(e => (e.group === 'device' && e.condition ? [e.condition] : [])))],
    [entries],
  )

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return catalogService.sort(entries, sort).filter(e =>
      (filter === 'all' || (filter === 'favorites' ? favorites.has(e.key) : e.group === filter)) &&
      (!brand || e.brand === brand) &&
      (filter !== 'device' || !condition || e.condition === condition) &&
      catalogService.inPriceRange(e, minPrice, maxPrice) &&
      (!q || `${e.title} ${e.subtitle} ${e.details.join(' ')}`.toLowerCase().includes(q)),
    )
  }, [entries, filter, brand, search, condition, minPrice, maxPrice, sort, favorites.keys])

  const opened         = entries.find(e => e.key === openKey) ?? null

  function handleOpen(entry: CatalogEntry) {
    setOpenKey(entry.key)
    logView(entry.title)
  }
  const compareEntries = compareKeys
    .map(k => entries.find(e => e.key === k))
    .filter((e): e is CatalogEntry => !!e)

  function toggleCompare(key: string) {
    setCompareKeys(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key])
  }

  const qtyInCart = (key: string) => cart.lines.find(l => l.key === key)?.quantity ?? 0

  function handleFilter(next: Filter) {
    setFilter(next)
    if (next !== 'device') setBrand(null)
  }

  function handlePickBrand(picked: string) {
    setFilter('device')
    setBrand(picked)
    setSearch('')
    scrollToId('catalog')
  }

  function handleSuccess(result: CatalogOrderResult) {
    cart.clear()
    setShowCart(false)
    setDone(result)
  }

  if (done) return (
    <div dir="rtl" className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="bg-surface border border-line rounded-3xl p-8 max-w-sm w-full text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-success/15 flex items-center justify-center mx-auto">
          <CheckCircle size={28} className="text-success" />
        </div>
        <h1 className="text-lg font-bold text-fg">تم استلام طلبك</h1>
        <p className="text-sm text-muted">رقم الطلب</p>
        <p className="text-2xl font-bold text-accent" dir="ltr">{done.order_number}</p>
        <p className="text-sm text-muted">هنتواصل معاك على رقمك لتأكيد الطلب</p>
        <button onClick={() => { setTrack({ number: done.order_number }); setDone(null) }}
          className="w-full h-11 rounded-xl border border-line text-fg text-sm font-semibold">
          تتبّع الطلب
        </button>
        <button onClick={() => setDone(null)}
          className="w-full h-11 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold">
          العودة للمعرض
        </button>
      </div>
    </div>
  )

  return (
    <div dir="rtl" className="min-h-screen bg-bg">
      <CatalogHeader
        search={search}
        onSearch={setSearch}
        cartCount={cart.count}
        onOpenCart={() => setShowCart(true)}
        onTrack={() => setTrack({ number: '' })}
      />

      <BrandStrip brands={brands} onPickBrand={handlePickBrand} />

      <CatalogHero
        onBrowse={() => scrollToId('catalog')}
        onHowTo={() => scrollToId('how')}
      />

      <PaymentMethods store={store} />

      <section id="catalog" className="max-w-6xl mx-auto px-4 sm:px-7 pt-9 space-y-5 scroll-mt-20">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-accent">البضاعة المتاحة</h2>
          <div className="w-14 h-1 rounded-full bg-accent-2 mt-2" />
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {FILTERS.map(f => (
            <button key={f.id} onClick={() => handleFilter(f.id)}
              className={cn(
                'h-10 px-6 rounded-full text-sm font-medium whitespace-nowrap border transition-colors',
                filter === f.id
                  ? 'bg-accent text-on-accent border-accent font-semibold'
                  : 'bg-surface text-fg border-line',
              )}>
              {f.label}
            </button>
          ))}
        </div>

        {filter === 'device' && brands.length > 0 && (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            <span className="text-sm text-muted whitespace-nowrap">الماركة:</span>
            {[{ brand: null, count: 0 }, ...brands].map(b => (
              <button key={b.brand ?? 'all'} onClick={() => setBrand(b.brand)} dir={b.brand ? 'ltr' : 'rtl'}
                className={cn(
                  'h-10 px-4 rounded-full text-sm whitespace-nowrap border transition-colors flex items-center gap-2',
                  brand === b.brand
                    ? 'bg-accent text-on-accent border-accent font-semibold'
                    : 'bg-surface text-fg border-line',
                )}>
                {b.brand && <BrandMark brand={b.brand} size="sm" />}
                {b.brand ?? 'كل الماركات'}
              </button>
            ))}
          </div>
        )}

        {filter === 'device' && conditions.length > 1 && (
          <ConditionFilter conditions={conditions} value={condition} onChange={setCondition} />
        )}

        <div className="flex items-center gap-x-6 gap-y-3 flex-wrap">
          <PriceFilter
            min={minPrice} max={maxPrice}
            onChange={(lo, hi) => { setMinPrice(lo); setMaxPrice(hi) }}
          />
          <SortSelect value={sort} onChange={setSort} />
          <ViewToggle value={view} onChange={v => { setViewState(v); writeJson('catalog:view', v) }} />
        </div>

        {isLoading && (
          <div className="flex justify-center py-16">
            <div className="w-7 h-7 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {isError && (
          <div className="text-center py-16 space-y-3">
            <p className="text-sm text-muted">تعذّر تحميل البضاعة</p>
            <button onClick={() => void refetch()}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-line text-sm text-fg">
              <RefreshCw size={14} /> حاول تاني
            </button>
          </div>
        )}

        {!isLoading && !isError && visible.length === 0 && (
          <p className="text-center text-sm text-muted py-16">مفيش نتائج</p>
        )}

        <div className={view === 'grid'
          ? 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-[18px]'
          : 'flex flex-col gap-2.5'}>
          {visible.map(e => {
            const itemProps = {
              entry: e, inCartQty: qtyInCart(e.key), installmentFrom: installmentFrom(e, store), onAdd: () => cart.add(e),
              onOpen: () => handleOpen(e),
              favorite: { active: favorites.has(e.key), onToggle: () => favorites.toggle(e.key) },
              compare: e.kind === 'device' ? {
                active:   compareKeys.includes(e.key),
                disabled: compareKeys.length >= 3,
                onToggle: () => toggleCompare(e.key),
              } : null,
            }
            return view === 'grid'
              ? <CatalogItemCard key={e.key} {...itemProps} />
              : <CatalogListItem key={e.key} {...itemProps} />
          })}
        </div>
      </section>

      <ReviewsSection reviews={reviews} />

      <CatalogInfo store={store} />

      <ContactButtons store={store} />

      {compareEntries.length > 0 && (
        <div className="fixed bottom-5 right-1/2 translate-x-1/2 z-40 bg-accent text-on-accent rounded-full shadow-lg pl-2 pr-5 h-12 flex items-center gap-3 text-sm">
          <span>{compareEntries.length} للمقارنة</span>
          <button onClick={() => setShowCompare(true)} disabled={compareEntries.length < 2}
            className="h-8 px-4 rounded-full bg-accent disabled:bg-muted font-semibold">
            {compareEntries.length < 2 ? 'اختار موبايل تاني' : 'قارن'}
          </button>
          <button onClick={() => setCompareKeys([])} className="h-8 px-3 text-muted">مسح</button>
        </div>
      )}

      {opened && (
        <CatalogDetailModal
          entry={opened}
          inCartQty={qtyInCart(opened.key)}
          store={store}
          onAdd={() => cart.add(opened)}
          onClose={() => setOpenKey(null)}
        />
      )}

      {track && <TrackOrderModal initialNumber={track.number} onClose={() => setTrack(null)} />}

      {showCompare && compareEntries.length >= 2 && (
        <CompareModal entries={compareEntries} onClose={() => setShowCompare(false)} />
      )}

      {showCart && cart.lines.length > 0 && (
        <CartPanel
          lines={cart.lines}
          total={cart.total}
          store={store}
          onChange={cart.change}
          onRemove={cart.remove}
          onClose={() => setShowCart(false)}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  )
}
