// src/pages/products/ProductModal.tsx
import { useState, useMemo } from 'react'
import { X, Plus, Search, PackagePlus, AlertCircle } from 'lucide-react'
import {
  useCreateProduct, useUpdateProduct,
  useProductCategories, useCreateCategory,
  useProducts, useAdjustStock,
} from '@/hooks/useProducts'
import { useSuppliers } from '@/hooks/useSuppliers'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'
import type { ProductWithCategory } from '@/repositories/products.repository'
import { TYPE_MAP } from './constants'
import type { ProductType } from '@/types/database'
import { BarcodeLabelModal } from '@/components/shared/BarcodeLabelModal'
import { ImageField } from '@/components/shared/ImageField'

interface FormState {
  category_id: string; name: string; sku: string; barcode: string
  product_type: ProductType; cost_price: string; selling_price: string
  stock_qty: string; reorder_level: string; unit: string
  default_supplier_id: string; is_active: boolean; notes: string
  image_url: string | null; show_in_catalog: boolean; old_price: string
}

const EMPTY_FORM: FormState = {
  category_id: '', name: '', sku: '', barcode: '',
  product_type: 'accessory', cost_price: '', selling_price: '',
  stock_qty: '0', reorder_level: '5', unit: 'قطعة',
  default_supplier_id: '', is_active: true, notes: '', image_url: null, show_in_catalog: true, old_price: '',
}

// ── Quick Stock Add Card ───────────────────────────────────────────────────────
// يظهر لو المنتج موجود — بيضيف كمية فقط

function QuickStockCard({
  product,
  onAdd,
  onDismiss,
  onEditInstead,
}: {
  product:       ProductWithCategory
  onAdd:         (qty: number, cost: number) => void
  onDismiss:     () => void
  onEditInstead: () => void
}) {
  const [qty,  setQty]  = useState(1)
  const [cost, setCost] = useState(product.cost_price)

  return (
    <div className="bg-accent/10 border-2 border-accent rounded-xl p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0">
            <PackagePlus size={18} className="text-accent" />
          </div>
          <div>
            <p className="text-sm font-bold text-fg">{product.name}</p>
            <p className="text-xs text-muted">
              {product.category_name} · مخزون حالي: <span className="font-bold text-accent">{product.stock_qty} {product.unit}</span>
            </p>
          </div>
        </div>
        <button onClick={onDismiss}
          className="w-6 h-6 rounded-lg flex items-center justify-center text-muted hover:text-muted">
          <X size={14} />
        </button>
      </div>

      {/* Current info */}
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['سعر الشراء الحالي', `${product.cost_price.toLocaleString('ar-EG')} ج`],
          ['سعر البيع',         `${product.selling_price.toLocaleString('ar-EG')} ج`],
          ['الرصيد الحالي',     `${product.stock_qty} ${product.unit}`],
        ].map(([l, v]) => (
          <div key={l} className="bg-surface rounded-lg p-2">
            <p className="text-xs text-muted">{l}</p>
            <p className="text-xs font-bold text-fg mt-0.5">{v}</p>
          </div>
        ))}
      </div>

      {/* Add quantity inputs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-fg">
            الكمية المضافة <span className="text-danger">*</span>
          </label>
          <input
            type="number" min="1" value={qty}
            onChange={e => setQty(Math.max(1, Number(e.target.value)))}
            className="h-10 border border-line rounded-lg px-3 text-sm bg-surface text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 text-center font-bold"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-fg">سعر الشراء الجديد</label>
          <input
            type="number" min="0" step="0.01" value={cost}
            onChange={e => setCost(Number(e.target.value))}
            className="h-10 border border-line rounded-lg px-3 text-sm bg-surface text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 text-center"
          />
        </div>
      </div>

      {/* Preview */}
      <div className="bg-surface rounded-lg px-4 py-2.5 flex items-center justify-between">
        <span className="text-xs text-muted">المخزون بعد الإضافة</span>
        <span className="text-sm font-bold text-success">
          {product.stock_qty} + {qty} = <span className="text-lg">{product.stock_qty + qty}</span> {product.unit}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button onClick={onEditInstead}
          className="flex-1 h-9 text-sm font-medium rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 transition-colors">
          تعديل بياناته
        </button>
        <button onClick={() => onAdd(qty, cost)}
          className="flex-1 h-9 text-sm font-bold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center justify-center gap-1.5">
          <Plus size={14} /> أضف {qty} {product.unit} للمخزون
        </button>
      </div>
    </div>
  )
}

// ── Main Modal ────────────────────────────────────────────────────────────────

export function ProductModal({ product, onClose }: {
  product: ProductWithCategory | null
  onClose: () => void
}) {
  const { profile }               = useAuth()
  const { data: categories = [] } = useProductCategories()
  const { data: suppliers   = [] } = useSuppliers()
  const { data: allProducts = [] } = useProducts()
  const createMutation             = useCreateProduct()
  const updateMutation             = useUpdateProduct()
  const createCatMutation          = useCreateCategory()
  const adjustStockMutation        = useAdjustStock()

  const [form, setForm] = useState<FormState>(
    product
      ? {
          category_id:         product.category_id,
          name:                product.name,
          sku:                 product.sku        ?? '',
          barcode:             product.barcode    ?? '',
          product_type:        product.product_type,
          cost_price:          String(product.cost_price),
          selling_price:       String(product.selling_price),
          stock_qty:           String(product.stock_qty),
          reorder_level:       String(product.reorder_level),
          unit:                product.unit,
          default_supplier_id: product.default_supplier_id ?? '',
          is_active:           product.is_active,
          notes:               product.notes ?? '',
          image_url:           product.image_url,
          show_in_catalog:     product.show_in_catalog,
          old_price:           product.old_price != null ? String(product.old_price) : '',
        }
      : EMPTY_FORM
  )

  const [newCatName,    setNewCatName]    = useState('')
  const [newCatType,    setNewCatType]    = useState<ProductType>('accessory')
  const [showNewCat,    setShowNewCat]    = useState(false)
  const [error,         setError]         = useState('')
  const [printLabel,    setPrintLabel]    = useState<{ code: string; name: string; subName: string; price: number } | null>(null)

  // ── Smart search state ────────────────────────────────────────────────────
  const [nameSearch,    setNameSearch]    = useState(product?.name ?? '')
  const [matchedProduct, setMatchedProduct] = useState<ProductWithCategory | null>(null)
  const [showForm,      setShowForm]      = useState(!!product) // show form directly when editing

  // Search as user types (only in add mode)
  const suggestions = useMemo(() => {
    if (product || !nameSearch.trim() || nameSearch.length < 2) return []
    const q = nameSearch.toLowerCase()
    return allProducts.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.sku ?? '').toLowerCase().includes(q) ||
      (p.barcode ?? '').toLowerCase().includes(q)
    ).slice(0, 6)
  }, [nameSearch, allProducts, product])

  const set = (k: keyof FormState, v: string | boolean) =>
    setForm(f => ({ ...f, [k]: v }))

  function selectSuggestion(p: ProductWithCategory) {
    setMatchedProduct(p)
    setNameSearch(p.name)
  }

  function dismissMatch() {
    setMatchedProduct(null)
    // User wants to add as new with same name
    setForm(f => ({ ...f, name: nameSearch }))
    setShowForm(true)
  }

  function editInstead() {
    if (!matchedProduct) return
    setForm({
      category_id:         matchedProduct.category_id,
      name:                matchedProduct.name,
      sku:                 matchedProduct.sku        ?? '',
      barcode:             matchedProduct.barcode    ?? '',
      product_type:        matchedProduct.product_type,
      cost_price:          String(matchedProduct.cost_price),
      selling_price:       String(matchedProduct.selling_price),
      stock_qty:           String(matchedProduct.stock_qty),
      reorder_level:       String(matchedProduct.reorder_level),
      unit:                matchedProduct.unit,
      default_supplier_id: matchedProduct.default_supplier_id ?? '',
      is_active:           matchedProduct.is_active,
      notes:               matchedProduct.notes ?? '',
      image_url:           matchedProduct.image_url,
      show_in_catalog:     matchedProduct.show_in_catalog,
      old_price:           matchedProduct.old_price != null ? String(matchedProduct.old_price) : '',
    })
    setMatchedProduct(null)
    setShowForm(true)
  }

  async function handleAddCategory() {
    if (!newCatName.trim()) return
    try {
      const cat = await createCatMutation.mutateAsync({ name: newCatName.trim(), type: newCatType })
      setForm(f => ({ ...f, category_id: cat.id }))
      setNewCatName('')
      setShowNewCat(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ في إضافة التصنيف')
    }
  }

  // Quick stock add — no new product needed
  async function handleQuickStockAdd(qty: number, cost: number) {
    if (!matchedProduct) return
    setError('')
    try {
      await adjustStockMutation.mutateAsync({ id: matchedProduct.id, delta: qty })
      // Update cost price if changed
      if (cost !== matchedProduct.cost_price) {
        await updateMutation.mutateAsync({
          id: matchedProduct.id,
          form: { cost_price: cost },
        })
      }
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حدث خطأ')
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const payload = {
        ...form,
        name:          product ? form.name : (nameSearch.trim() || form.name),
        cost_price:    Number(form.cost_price)    || 0,
        selling_price: Number(form.selling_price) || 0,
        old_price:     Number(form.old_price) || null,
        stock_qty:     Number(form.stock_qty)     || 0,
        reorder_level: Number(form.reorder_level) || 5,
        created_by:    profile?.id ?? '',
      }
      if (product) {
        await updateMutation.mutateAsync({ id: product.id, form: payload })
        onClose()
      } else {
        const created = await createMutation.mutateAsync(payload)
        const code = created.barcode || created.sku || created.id.slice(0, 12)
        const cat = categories.find(c => c.id === created.category_id)
        setPrintLabel({
          code,
          name:    created.name,
          subName: cat?.name ?? TYPE_MAP[created.product_type].label,
          price:   created.selling_price,
        })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حدث خطأ')
    }
  }

  const loading  = createMutation.isPending || updateMutation.isPending || adjustStockMutation.isPending
  const labelCls = 'text-sm font-semibold text-fg'
  const inputCls = 'h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all w-full'

  if (printLabel) {
    return (
      <BarcodeLabelModal
        label={{ type: 'product', code: printLabel.code, name: printLabel.name, subName: printLabel.subName, price: printLabel.price }}
        onClose={onClose}
      />
    )
  }

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-2xl shadow-2xl my-4">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-fg">
              {product ? 'تعديل منتج' : 'إضافة منتج'}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {product ? product.name : 'ابحث أولاً — لو موجود أضف كمية، لو لأ أضفه جديد'}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5 flex flex-col gap-5 max-h-[75vh] overflow-y-auto">

          {/* ── Step 1: Smart Search (add mode only) ── */}
          {!product && (
            <div>
              <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">
                ابحث عن المنتج أولاً
              </p>
              <div className="relative">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={nameSearch}
                  onChange={e => {
                    setNameSearch(e.target.value)
                    setMatchedProduct(null)
                    setShowForm(false)
                  }}
                  placeholder="اكتب اسم المنتج أو SKU أو الباركود..."
                  autoFocus
                  className="w-full h-11 pr-9 pl-3 border-2 border-line rounded-xl text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent transition-all"
                />
              </div>

              {/* Suggestions dropdown */}
              {suggestions.length > 0 && !matchedProduct && (
                <div className="mt-2 border border-line rounded-xl overflow-hidden shadow-lg">
                  <div className="px-3 py-2 bg-accent-2/10 border-b border-accent-2/30">
                    <p className="text-xs text-accent-2-ink font-semibold flex items-center gap-1">
                      <AlertCircle size={12} /> منتجات مشابهة موجودة — اختر أو تابع الإضافة
                    </p>
                  </div>
                  {suggestions.map(p => (
                    <button
                      key={p.id}
                      onClick={() => selectSuggestion(p)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-accent/10 transition-colors text-right border-b border-line last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-fg truncate">{p.name}</p>
                        <p className="text-xs text-muted mt-0.5">
                          {p.category_name} · مخزون: {p.stock_qty} {p.unit}
                          {p.sku ? ` · ${p.sku}` : ''}
                        </p>
                      </div>
                      <div className="text-left flex-shrink-0 mr-3">
                        <p className="text-sm font-bold text-accent">{p.selling_price.toLocaleString('ar-EG')} ج</p>
                      </div>
                    </button>
                  ))}
                  <button
                    onClick={() => { setShowForm(true); setForm(f => ({ ...f, name: nameSearch })) }}
                    className="w-full px-4 py-3 text-sm font-semibold text-success bg-success/10 hover:bg-success/15 transition-colors text-right flex items-center gap-2">
                    <Plus size={14} /> أضف "{nameSearch}" كمنتج جديد
                  </button>
                </div>
              )}

              {/* No suggestions — show add new button */}
              {nameSearch.trim().length >= 2 && suggestions.length === 0 && !matchedProduct && !showForm && (
                <button
                  onClick={() => { setShowForm(true); setForm(f => ({ ...f, name: nameSearch })) }}
                  className="mt-2 w-full h-10 rounded-xl border-2 border-dashed border-success/30 text-sm font-semibold text-success hover:bg-success/10 transition-colors flex items-center justify-center gap-2">
                  <Plus size={14} /> "{nameSearch}" غير موجود — أضفه كمنتج جديد
                </button>
              )}
            </div>
          )}

          {/* ── Quick Stock Card (matched existing product) ── */}
          {matchedProduct && (
            <QuickStockCard
              product={matchedProduct}
              onAdd={handleQuickStockAdd}
              onDismiss={dismissMatch}
              onEditInstead={editInstead}
            />
          )}

          {/* ── Full Form (new product or edit mode) ── */}
          {(showForm || product) && !matchedProduct && (
            <form onSubmit={e => void handleSubmit(e)} id="product-form" className="flex flex-col gap-5">

              {/* Identity */}
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">هوية المنتج</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* Category */}
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className={labelCls}>التصنيف <span className="text-danger">*</span></label>
                    {showNewCat ? (
                      <div className="flex gap-2 flex-wrap">
                        <input value={newCatName} onChange={e => setNewCatName(e.target.value)}
                          placeholder="اسم التصنيف" autoFocus
                          className="flex-1 h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
                        <select value={newCatType} onChange={e => setNewCatType(e.target.value as ProductType)}
                          className="h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg focus:outline-none focus:border-accent transition-all cursor-pointer">
                          <option value="accessory">إكسسوار</option>
                          <option value="spare_part">قطعة غيار</option>
                        </select>
                        <button type="button" onClick={() => void handleAddCategory()}
                          disabled={createCatMutation.isPending}
                          className="h-10 px-3 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-50 whitespace-nowrap">حفظ</button>
                        <button type="button" onClick={() => { setShowNewCat(false); setNewCatName('') }}
                          className="h-10 w-10 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors flex-shrink-0">
                          <X size={14} /></button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <select value={form.category_id} onChange={e => set('category_id', e.target.value)}
                          required className={inputCls + ' cursor-pointer'}>
                          <option value="">اختر التصنيف</option>
                          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <button type="button" onClick={() => setShowNewCat(true)}
                          className="h-10 w-10 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent hover:border-accent/30 transition-colors flex-shrink-0">
                          <Plus size={14} /></button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className={labelCls}>اسم المنتج <span className="text-danger">*</span></label>
                    <input
                      value={product ? form.name : nameSearch}
                      onChange={e => product ? set('name', e.target.value) : setNameSearch(e.target.value)}
                      placeholder="مثال: كفر سيليكون iPhone 15" required className={inputCls} />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>النوع</label>
                    <select value={form.product_type} onChange={e => set('product_type', e.target.value)}
                      className={inputCls + ' cursor-pointer'}>
                      <option value="accessory">إكسسوار</option>
                      <option value="spare_part">قطعة غيار</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>الوحدة</label>
                    <input value={form.unit} onChange={e => set('unit', e.target.value)}
                      placeholder="قطعة" className={inputCls} />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>كود SKU</label>
                    <input value={form.sku} onChange={e => set('sku', e.target.value)}
                      placeholder="ACC-001" dir="ltr" className={inputCls} />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>الباركود</label>
                    <input value={form.barcode} onChange={e => set('barcode', e.target.value)}
                      placeholder="6XXXXXXXXXXX" dir="ltr" className={inputCls} />
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">الأسعار والمخزون</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>سعر الشراء (ج.م) <span className="text-danger">*</span></label>
                    <input type="number" min="0" step="0.01" value={form.cost_price}
                      onChange={e => set('cost_price', e.target.value)} placeholder="0.00" required className={inputCls} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>سعر البيع (ج.م) <span className="text-danger">*</span></label>
                    <input type="number" min="0" step="0.01" value={form.selling_price}
                      onChange={e => set('selling_price', e.target.value)} placeholder="0.00" required className={inputCls} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>السعر قبل الخصم (اختياري)</label>
                    <input type="number" min="0" step="0.01" value={form.old_price}
                      onChange={e => set('old_price', e.target.value)} placeholder="يظهر مشطوب في الكتالوج" className={inputCls} />
                  </div>
                  {!product && (
                    <div className="flex flex-col gap-1.5">
                      <label className={labelCls}>الكمية الابتدائية</label>
                      <input type="number" min="0" value={form.stock_qty}
                        onChange={e => set('stock_qty', e.target.value)} placeholder="0" className={inputCls} />
                    </div>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <label className={labelCls}>حد التنبيه (إعادة الطلب)</label>
                    <input type="number" min="0" value={form.reorder_level}
                      onChange={e => set('reorder_level', e.target.value)} placeholder="5" className={inputCls} />
                  </div>
                </div>
              </div>

              {/* Extra */}
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">بيانات إضافية</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className={labelCls}>المورد الافتراضي</label>
                    <select value={form.default_supplier_id} onChange={e => set('default_supplier_id', e.target.value)}
                      className={inputCls + ' cursor-pointer'}>
                      <option value="">بدون مورد افتراضي</option>
                      {suppliers.filter(s => s.is_active && !s.is_individual).map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer sm:col-span-2">
                    <input type="checkbox" checked={form.show_in_catalog}
                      onChange={e => set('show_in_catalog', e.target.checked)}
                      className="w-4 h-4 accent-accent cursor-pointer" />
                    <span className="text-sm text-fg">يظهر في كتالوج العملاء</span>
                  </label>
                  <div className="sm:col-span-2">
                    <ImageField
                      label="صورة المنتج (تظهر في الكتالوج)"
                      folder="products"
                      value={form.image_url}
                      onChange={url => setForm(f => ({ ...f, image_url: url }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className={labelCls}>ملاحظات</label>
                    <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
                      placeholder="أي ملاحظات إضافية..." rows={2}
                      className="border border-line rounded-lg px-3 py-2 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all resize-none w-full" />
                  </div>
                  {product && (
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" checked={form.is_active}
                        onChange={e => set('is_active', e.target.checked)}
                        className="w-4 h-4 accent-accent cursor-pointer" />
                      <span className="text-sm text-fg">منتج نشط</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Margin */}
              {form.cost_price && form.selling_price && (
                <div className="bg-accent/10 border border-accent/30 rounded-xl p-3 flex items-center justify-between">
                  <span className="text-xs text-accent">هامش الربح</span>
                  <span className="text-sm font-bold text-accent">
                    {(Number(form.selling_price) - Number(form.cost_price)).toLocaleString('ar-EG')} ج.م
                    {' '}
                    ({Number(form.cost_price) > 0
                      ? `${(((Number(form.selling_price) - Number(form.cost_price)) / Number(form.cost_price)) * 100).toFixed(1)}%`
                      : '—'})
                  </span>
                </div>
              )}

              {!product && (
                <div className="bg-success/10 border border-success/30 rounded-xl p-3 flex items-center gap-2">
                  <span className="text-lg">🏷️</span>
                  <span className="text-xs text-success">بعد الحفظ سيظهر الباركود جاهزاً للطباعة تلقائياً</span>
                </div>
              )}

              {error && (
                <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger">
                  {error}
                </div>
              )}
            </form>
          )}

          {/* Error for quick add */}
          {error && matchedProduct && (
            <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger">
              {error}
            </div>
          )}
        </div>

        {/* Footer — show only for full form */}
        {(showForm || product) && !matchedProduct && (
          <div className="flex gap-3 justify-end px-6 py-4 border-t border-line">
            <button type="button" onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors">
              إلغاء
            </button>
            <button type="submit" form="product-form" disabled={loading}
              className="h-9 px-5 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-50 flex items-center gap-2">
              {loading && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
              {product ? 'حفظ التعديلات' : 'إضافة المنتج 🏷️'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
