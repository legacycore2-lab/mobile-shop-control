// src/pages/dashboard/QuickScanModal.tsx
import { useState, useCallback, useEffect } from 'react'
import { X, ScanLine, Smartphone, Package, DollarSign, Settings, Tag, AlertCircle, CheckCircle, Edit3 } from 'lucide-react'
import { BarcodeScanner, useUsbScanner } from '@/components/shared/BarcodeScanner'
import { supabase } from '@/lib/supabase'
import { fmt } from '@/lib/fmt'
import { cn } from '@/lib/cn'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Sensitive } from '@/components/shared/Sensitive'

// ── Types ─────────────────────────────────────────────────────────────────────

interface DeviceResult {
  kind: 'device'
  id: string; imei1: string; imei2: string | null
  brand: string; model: string
  storage: string | null; color: string | null; condition: string
  status: string; cost_price: number; selling_price: number
  actual_selling_price: number | null
  warranty_months: number | null
  supplier_name: string | null
  invoice_number: string | null
}

interface ProductResult {
  kind: 'product'
  id: string; name: string; sku: string | null; barcode: string | null
  category: string; unit: string
  stock_qty: number; cost_price: number; selling_price: number
  reorder_level: number | null
}

type ScanResult = DeviceResult | ProductResult | null

// ── Condition labels ──────────────────────────────────────────────────────────
const COND: Record<string, string> = { new: 'جديد', used: 'مستعمل', refurbished: 'مجدد' }
const STATUS: Record<string, { label: string; color: string }> = {
  in_stock:       { label: 'في المخزون',  color: 'text-success'  },
  sold:           { label: 'مباع',        color: 'text-accent'    },
  returned:       { label: 'مُعاد',       color: 'text-accent-2-ink'  },
  defective:      { label: 'تالف',        color: 'text-danger'      },
  sent_to_repair: { label: 'في الصيانة', color: 'text-accent' },
}

// ── Lookup ────────────────────────────────────────────────────────────────────

async function lookupCode(code: string): Promise<ScanResult> {
  let clean = code.trim()

  // Parse QR data format: "DEVICE:name|IMEI1:xxx|..." or "PRODUCT:name|SKU:xxx|..."
  if (clean.includes('|') || clean.includes('IMEI1:') || clean.includes('SKU:')) {
    const parts = clean.split('|')
    for (const part of parts) {
      if (part.startsWith('IMEI1:'))   { clean = part.replace('IMEI1:', '').trim(); break }
      if (part.startsWith('IMEI2:'))   { clean = part.replace('IMEI2:', '').trim(); break }
      if (part.startsWith('SKU:'))     { clean = part.replace('SKU:', '').trim(); break }
      if (part.startsWith('BARCODE:')) { clean = part.replace('BARCODE:', '').trim(); break }
    }
  }

  // لو الكود فيه / يعني IMEI1/IMEI2 — خد الأول بس للبحث
  const searchImei = clean.includes('/') ? clean.split('/')[0].trim() : clean

  // 1. Try IMEI lookup
  const { data: devices } = await supabase
    .from('mobile_devices')
    .select(`
      id, imei1, imei2, storage, color, condition, status,
      cost_price, selling_price, actual_selling_price, warranty_months,
      mobile_models!model_id ( name, mobile_brands!brand_id ( name ) ),
      suppliers!supplier_id ( name ),
      purchase_invoices!invoice_id ( invoice_number )
    `)
    .or(`imei1.eq.${searchImei},imei2.eq.${searchImei}`)
    .order('created_at', { ascending: false })
    .limit(1)

  if (devices && devices.length > 0) {
    const d = devices[0] as Record<string, unknown>
    const model   = d['mobile_models']          as Record<string, unknown> | null
    const brand   = model?.['mobile_brands']    as Record<string, unknown> | null
    const supplier = d['suppliers']             as Record<string, unknown> | null
    const inv     = d['purchase_invoices']      as Record<string, unknown> | null
    return {
      kind: 'device',
      id:   String(d['id']),
      imei1: String(d['imei1']),
      imei2: d['imei2'] as string | null,
      brand: String(brand?.['name'] ?? '—'),
      model: String(model?.['name'] ?? '—'),
      storage: d['storage'] as string | null,
      color:   d['color']   as string | null,
      condition: String(d['condition']),
      status:    String(d['status']),
      cost_price:    Number(d['cost_price']           ?? 0),
      selling_price: Number(d['selling_price']        ?? 0),
      actual_selling_price: d['actual_selling_price'] ? Number(d['actual_selling_price']) : null,
      warranty_months: d['warranty_months'] ? Number(d['warranty_months']) : null,
      supplier_name:   supplier?.['name'] as string | null,
      invoice_number:  inv?.['invoice_number'] as string | null,
    }
  }

  // 2. Try product SKU / barcode
  const { data: products } = await supabase
    .from('products')
    .select(`id, name, sku, barcode, unit, stock_qty, cost_price, selling_price, reorder_level, product_categories!category_id ( name )`)
    .or(`sku.eq.${clean},barcode.eq.${clean}`)
    .eq('is_deleted', false)
    .limit(1)

  if (products && products.length > 0) {
    const p = products[0] as Record<string, unknown>
    const cat = p['product_categories'] as Record<string, unknown> | null
    return {
      kind: 'product',
      id:   String(p['id']),
      name: String(p['name']),
      sku:  p['sku']     as string | null,
      barcode: p['barcode'] as string | null,
      category: String(cat?.['name'] ?? '—'),
      unit: String(p['unit'] ?? 'قطعة'),
      stock_qty:    Number(p['stock_qty']    ?? 0),
      cost_price:   Number(p['cost_price']   ?? 0),
      selling_price: Number(p['selling_price'] ?? 0),
      reorder_level: p['reorder_level'] ? Number(p['reorder_level']) : null,
    }
  }

  return null
}

// ── Device Card ───────────────────────────────────────────────────────────────

function DeviceCard({ device, onEdit, onSell, onClose }: {
  device: DeviceResult
  onEdit: () => void
  onSell: () => void
  onClose: () => void
}) {
  const st = STATUS[device.status] ?? { label: device.status, color: 'text-muted' }
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 bg-accent/10 border border-accent/30 rounded-xl px-4 py-3">
        <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0">
          <Smartphone size={20} className="text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-fg">{device.brand} {device.model}</p>
          <p className="text-xs text-muted font-mono">{device.imei1}</p>
        </div>
        <span className={cn('text-xs font-bold', st.color)}>{st.label}</span>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-2">
        {[
          device.storage     && ['التخزين',   device.storage],
          device.color       && ['اللون',      device.color],
          ['الحالة',          COND[device.condition] ?? device.condition],
          device.warranty_months && ['الضمان', `${device.warranty_months} شهر`],
          device.imei2       && ['IMEI 2',     device.imei2],
          device.supplier_name && ['المورد',   device.supplier_name],
          device.invoice_number && ['الفاتورة', device.invoice_number],
        ].flatMap(x => x ? [x as [string,string]] : []).map(([l, v]) => (
          <div key={l} className="bg-surface-2 rounded-lg px-3 py-2 border border-line">
            <div className="text-xs text-muted">{l}</div>
            <div className="text-xs font-semibold text-fg mt-0.5 font-mono">{v}</div>
          </div>
        ))}
      </div>

      {/* Prices */}
      <div className="flex gap-2">
        <div className="flex-1 bg-accent-2/10 border border-accent-2/30 rounded-xl px-4 py-3 text-center">
          <div className="text-xs text-muted">سعر الشراء</div>
          <div className="text-lg font-bold text-accent-2-ink"><Sensitive kind="cost">{fmt(device.cost_price)} ج</Sensitive></div>
        </div>
        <div className="flex-1 bg-success/10 border border-success/30 rounded-xl px-4 py-3 text-center">
          <div className="text-xs text-muted">سعر البيع</div>
          <div className="text-lg font-bold text-success">{fmt(device.selling_price)} ج</div>
        </div>
      </div>

      {/* Actions */}
      {device.status === 'in_stock' && (
        <div className="flex gap-2">
          <button onClick={onSell}
            className="flex-1 h-10 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
            <DollarSign size={15} /> بيع الجهاز
          </button>
          <button onClick={onEdit}
            className="flex-1 h-10 rounded-xl border border-line bg-surface text-fg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-surface-2 transition-colors">
            <Settings size={15} /> تعديل
          </button>
        </div>
      )}
      {device.status !== 'in_stock' && (
        <button onClick={onEdit}
          className="w-full h-10 rounded-xl border border-line bg-surface text-fg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-surface-2 transition-colors">
          <Edit3 size={15} /> تعديل البيانات
        </button>
      )}
    </div>
  )
}

// ── Product Card ──────────────────────────────────────────────────────────────

function ProductCard({ product, onEdit }: {
  product: ProductResult
  onEdit: () => void
}) {
  const isLow = product.reorder_level !== null && product.stock_qty <= product.reorder_level
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 bg-accent/10 border border-accent/30 rounded-xl px-4 py-3">
        <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0">
          <Package size={20} className="text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-fg">{product.name}</p>
          <p className="text-xs text-muted">{product.category}</p>
        </div>
        <span className={cn('text-xs font-bold flex items-center gap-1',
          isLow ? 'text-danger' : 'text-success')}>
          {isLow ? <AlertCircle size={12} /> : <CheckCircle size={12} />}
          {product.stock_qty} {product.unit}
        </span>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-2">
        {[
          product.sku     && ['SKU',      product.sku],
          product.barcode && ['Barcode',  product.barcode],
          ['المخزون',      `${product.stock_qty} ${product.unit}`],
          product.reorder_level !== null && ['الحد الأدنى', String(product.reorder_level)],
        ].flatMap(x => x ? [x as [string,string]] : []).map(([l, v]) => (
          <div key={l} className="bg-surface-2 rounded-lg px-3 py-2 border border-line">
            <div className="text-xs text-muted">{l}</div>
            <div className="text-xs font-semibold text-fg mt-0.5">{v}</div>
          </div>
        ))}
      </div>

      {/* Prices */}
      <div className="flex gap-2">
        <div className="flex-1 bg-accent-2/10 border border-accent-2/30 rounded-xl px-4 py-3 text-center">
          <div className="text-xs text-muted">سعر الشراء</div>
          <div className="text-lg font-bold text-accent-2-ink"><Sensitive kind="cost">{fmt(product.cost_price)} ج</Sensitive></div>
        </div>
        <div className="flex-1 bg-success/10 border border-success/30 rounded-xl px-4 py-3 text-center">
          <div className="text-xs text-muted">سعر البيع</div>
          <div className="text-lg font-bold text-success">{fmt(product.selling_price)} ج</div>
        </div>
      </div>

      {/* Edit */}
      <button onClick={onEdit}
        className="w-full h-10 rounded-xl border border-line bg-surface text-fg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-surface-2 transition-colors">
        <Settings size={15} /> تعديل السعر والمواصفات
      </button>
    </div>
  )
}

// ── Edit Price Modal ──────────────────────────────────────────────────────────

function EditPricePanel({ result, onSave, onCancel }: {
  result: ScanResult & object
  onSave: () => void
  onCancel: () => void
}) {
  const [price, setPrice] = useState(
    result && 'selling_price' in result ? String((result as DeviceResult | ProductResult).selling_price) : ''
  )
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState('')

  async function handleSave() {
    const p = Number(price)
    if (!p || p <= 0) return setError('أدخل سعر صحيح')
    setSaving(true)
    try {
      if (result && 'kind' in result) {
        if ((result as DeviceResult | ProductResult).kind === 'device') {
          await supabase.from('mobile_devices').update({ selling_price: p } as never).eq('id', (result as DeviceResult).id)
        } else {
          await supabase.from('products').update({ selling_price: p } as never).eq('id', (result as ProductResult).id)
        }
      }
      onSave()
    } catch { setError('حدث خطأ') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={onCancel} className="text-accent text-sm hover:underline">← رجوع</button>
        <span className="text-sm font-bold text-fg">تعديل سعر البيع</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-fg">السعر الجديد (ج)</label>
        <input type="number" min="0" step="0.01" value={price}
          onChange={e => setPrice(e.target.value)} autoFocus
          className="h-12 border border-line rounded-xl px-4 text-lg font-bold bg-surface-2 text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10" />
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      <button onClick={() => void handleSave()} disabled={saving}
        className="w-full h-10 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50">
        {saving && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
        <Tag size={14} /> حفظ السعر
      </button>
    </div>
  )
}

// ── Main Modal ────────────────────────────────────────────────────────────────

export function QuickScanModal({ onClose, initialCode }: { onClose: () => void; initialCode?: string }) {
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [showScanner, setShowScanner] = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [result,      setResult]      = useState<ScanResult>(null)
  const [notFound,    setNotFound]    = useState(false)
  const [lastCode,    setLastCode]    = useState('')
  const [showEdit,    setShowEdit]    = useState(false)

  const handleScan = useCallback(async (code: string) => {
    setShowScanner(false)
    setLoading(true)
    setNotFound(false)
    setResult(null)
    setLastCode(code)
    try {
      const found = await lookupCode(code)
      if (found) setResult(found)
      else        setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useUsbScanner(handleScan, !showScanner)

  // لو جه كود من الـ global scanner — ابدأ البحث تلقائي
  useEffect(() => {
    if (initialCode) void handleScan(initialCode)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSell() {
    if (!result || result.kind !== 'device') return
    onClose()
    navigate('/pos')
  }

  function handleEditSaved() {
    setShowEdit(false)
    void qc.invalidateQueries({ queryKey: ['devices'] })
    void qc.invalidateQueries({ queryKey: ['products'] })
    // Re-fetch result
    if (lastCode) void handleScan(lastCode)
  }

  return (
    <div className="fixed inset-0 bg-scrim/60 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line bg-gradient-to-l from-accent/10 to-surface">
          <div className="flex items-center gap-2">
            <ScanLine size={18} className="text-accent" />
            <h2 className="text-base font-bold text-fg">مسح سريع</h2>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 min-h-[300px]">
          {/* Scan button — always visible */}
          {!showEdit && (
            <button onClick={() => setShowScanner(true)}
              className="w-full h-12 rounded-xl border-2 border-dashed border-accent/30 bg-accent/10 text-accent text-sm font-semibold flex items-center justify-center gap-2 hover:bg-accent/15 transition-colors mb-4">
              <ScanLine size={18} /> امسح الباركود أو QR Code
            </button>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-muted">جاري البحث...</p>
            </div>
          )}

          {/* Not found */}
          {!loading && notFound && (
            <div className="flex flex-col items-center justify-center gap-3 py-8 bg-danger/10 border border-danger/30 rounded-xl">
              <AlertCircle size={28} className="text-danger" />
              <p className="text-sm font-semibold text-danger">لم يُعثر على نتيجة</p>
              <p className="text-xs text-danger font-mono">{lastCode}</p>
              <p className="text-xs text-muted">تأكد إن الكود مسجل في النظام</p>
            </div>
          )}

          {/* Result */}
          {!loading && result && !showEdit && (
            result.kind === 'device'
              ? <DeviceCard
                  device={result}
                  onEdit={() => setShowEdit(true)}
                  onSell={handleSell}
                  onClose={onClose}
                />
              : <ProductCard
                  product={result}
                  onEdit={() => setShowEdit(true)}
                />
          )}

          {/* Edit panel */}
          {!loading && result && showEdit && (
            <EditPricePanel
              result={result}
              onSave={handleEditSaved}
              onCancel={() => setShowEdit(false)}
            />
          )}

          {/* Empty state */}
          {!loading && !result && !notFound && (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-muted">
              <ScanLine size={40} className="opacity-30" />
              <p className="text-sm">امسح IMEI الجهاز أو باركود المنتج</p>
              <p className="text-xs">يعمل مع كاميرا الموبايل والـ USB Scanner</p>
            </div>
          )}
        </div>

        {/* Scanner */}
        {showScanner && (
          <BarcodeScanner
            title="مسح سريع"
            placeholder="IMEI أو باركود أو QR..."
            onScan={handleScan}
            onClose={() => setShowScanner(false)}
          />
        )}
      </div>
    </div>
  )
}
