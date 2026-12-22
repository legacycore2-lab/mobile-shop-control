// src/pages/pos/CreateSaleModal.tsx
import { DateInput } from '@/components/ui/DateInput'
import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
  Plus, X, Smartphone, Tag, AlertCircle, FileText,
  Search, ScanLine, Zap, CheckCircle, Package,
} from 'lucide-react'
import { BarcodeScanner, useUsbScanner } from '@/components/shared/BarcodeScanner'
import { useCreateSale, useConfirmSale, useInStockDevices } from '@/hooks/usePos'
import { useCustomers } from '@/hooks/useCustomers'
import { useProducts } from '@/hooks/useProducts'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import type { SaleDeviceLine, SaleProductLine } from '@/services/pos.service'
import type { MobileDeviceView } from '@/types/database'
import type { ProductWithCategory } from '@/repositories/products.repository'
import { Sensitive } from '@/components/shared/Sensitive'
import { useNumberVisibility } from '@/hooks/usePermissions'

// ── Scan Preview Card ─────────────────────────────────────────────────────────
// يظهر بعد كل مسح — بيعرض بيانات المنتج/الجهاز ويسأل "تضيفه؟"

interface ScanPreview {
  type:    'device' | 'product'
  device?: MobileDeviceView
  product?: ProductWithCategory
}

function ScanPreviewCard({
  preview, onAdd, onDismiss,
}: {
  preview:   ScanPreview
  onAdd:     () => void
  onDismiss: () => void
}) {
  const vis = useNumberVisibility()
  if (preview.type === 'device' && preview.device) {
    const d = preview.device
    return (
      <div className="bg-accent/10 border-2 border-accent rounded-xl p-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0">
              <Smartphone size={18} className="text-accent" />
            </div>
            <div>
              <p className="text-sm font-bold text-fg">{d.brand_name} {d.model_name}</p>
              <p className="text-xs text-muted font-mono">{d.imei1}</p>
            </div>
          </div>
          <button onClick={onDismiss}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-muted hover:text-muted flex-shrink-0">
            <X size={14} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ['الحالة',    d.storage ?? '—'],
            ['اللون',     d.color   ?? '—'],
            ['السعر',     `${fmt(d.selling_price ?? d.cost_price)} ج`],
          ].map(([l, v]) => (
            <div key={l} className="bg-surface rounded-lg p-2">
              <p className="text-xs text-muted">{l}</p>
              <p className="text-xs font-bold text-fg mt-0.5">{v}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <button onClick={onDismiss}
            className="flex-1 h-9 text-sm font-medium rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 transition-colors">
            تجاهل
          </button>
          <button onClick={onAdd}
            className="flex-1 h-9 text-sm font-bold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center justify-center gap-1.5">
            <CheckCircle size={14} /> أضف للفاتورة
          </button>
        </div>
      </div>
    )
  }

  if (preview.type === 'product' && preview.product) {
    const p = preview.product
    return (
      <div className="bg-success/10 border-2 border-success rounded-xl p-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-success/15 flex items-center justify-center flex-shrink-0">
              <Package size={18} className="text-success" />
            </div>
            <div>
              <p className="text-sm font-bold text-fg">{p.name}</p>
              <p className="text-xs text-muted">{p.category_name}</p>
            </div>
          </div>
          <button onClick={onDismiss}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-muted hover:text-muted flex-shrink-0">
            <X size={14} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ['المخزون',      `${p.stock_qty} ${p.unit}`],
            ['سعر الشراء',  vis.cost ? `${fmt(p.cost_price)} ج` : '•••'],
            ['سعر البيع',   `${fmt(p.selling_price)} ج`],
          ].map(([l, v]) => (
            <div key={l} className="bg-surface rounded-lg p-2">
              <p className="text-xs text-muted">{l}</p>
              <p className="text-xs font-bold text-fg mt-0.5">{v}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <button onClick={onDismiss}
            className="flex-1 h-9 text-sm font-medium rounded-lg border border-line bg-surface text-muted hover:bg-surface-2 transition-colors">
            تجاهل
          </button>
          <button onClick={onAdd}
            className="flex-1 h-9 text-sm font-bold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors flex items-center justify-center gap-1.5">
            <CheckCircle size={14} /> أضف للفاتورة
          </button>
        </div>
      </div>
    )
  }

  return null
}

// ── Not Found Card ────────────────────────────────────────────────────────────

function NotFoundCard({ code, onDismiss }: { code: string; onDismiss: () => void }) {
  return (
    <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-4 flex items-center gap-3">
      <AlertCircle size={18} className="text-danger flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-danger">لم يُعثر على هذا الباركود</p>
        <p className="text-xs text-danger font-mono truncate mt-0.5">{code}</p>
      </div>
      <button onClick={onDismiss}
        className="w-6 h-6 rounded-lg flex items-center justify-center text-danger hover:text-danger flex-shrink-0">
        <X size={14} />
      </button>
    </div>
  )
}

// ── Main Modal ────────────────────────────────────────────────────────────────

export function CreateSaleModal({ onClose, onSold, initialDeviceId, initialProductId }: {
  onClose: () => void
  onSold?: (invoiceId: string) => void
  initialDeviceId?: string
  initialProductId?: string
}) {
  const { profile }               = useAuth()
  const { data: customers  = [] } = useCustomers()
  const { data: products   = [] } = useProducts()
  const { data: inStock    = [] } = useInStockDevices()
  const createMutation  = useCreateSale()
  const confirmMutation = useConfirmSale()

  // Auto-add device from IMEI scan (جاي من ScanFlashCard)
  const initialDeviceAdded = useRef(false)

  useEffect(() => {
    if (!initialDeviceId || initialDeviceAdded.current || inStock.length === 0) return
    const device = inStock.find(d => d.id === initialDeviceId)
    if (device) {
      toggleDevice(device)
      initialDeviceAdded.current = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDeviceId, inStock])

  const [customerId,    setCustomerId]    = useState('')
  const [invoiceDate,   setInvoiceDate]   = useState(new Date().toISOString().split('T')[0])
  const [paidAmount,    setPaidAmount]    = useState('')
  const [discount,      setDiscount]      = useState('0')
  const [notes,         setNotes]         = useState('')
  const [deviceLines,   setDeviceLines]   = useState<SaleDeviceLine[]>([])
  const [productLines,  setProductLines]  = useState<SaleProductLine[]>([])
  const [error,         setError]         = useState('')
  const [tab,           setTab]           = useState<'devices' | 'products'>('devices')
  const [deviceSearch,  setDeviceSearch]  = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [scanDevice,    setScanDevice]    = useState(false)
  const [scanProduct,   setScanProduct]   = useState(false)

  // Scan preview state
  const [scanPreview,   setScanPreview]   = useState<ScanPreview | null>(null)
  const [notFoundCode,  setNotFoundCode]  = useState<string | null>(null)
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Auto-add product from barcode scan (جاي من ScanFlashCard)
  const initialProductAdded = useRef(false)

  useEffect(() => {
    if (!initialProductId || initialProductAdded.current || products.length === 0) return
    if (products.some(p => p.id === initialProductId)) {
      addProduct(initialProductId)
      setTab('products')
      initialProductAdded.current = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProductId, products])

  // ── helpers ───────────────────────────────────────────────────────────────

  function showPreview(preview: ScanPreview) {
    if (dismissTimer.current) clearTimeout(dismissTimer.current)
    setNotFoundCode(null)
    setScanPreview(preview)
    // Auto-dismiss after 8 seconds
    dismissTimer.current = setTimeout(() => setScanPreview(null), 8000)
  }

  function showNotFound(code: string) {
    if (dismissTimer.current) clearTimeout(dismissTimer.current)
    setScanPreview(null)
    setNotFoundCode(code)
    dismissTimer.current = setTimeout(() => setNotFoundCode(null), 4000)
  }

  function dismissPreview() {
    if (dismissTimer.current) clearTimeout(dismissTimer.current)
    setScanPreview(null)
    setNotFoundCode(null)
  }

  const filteredDevices = useMemo(() => {
    const q = deviceSearch.toLowerCase()
    return inStock.filter(d =>
      !q ||
      d.imei1.includes(q) ||
      (d.imei2 ?? '').includes(q) ||
      d.brand_name.toLowerCase().includes(q) ||
      d.model_name.toLowerCase().includes(q)
    )
  }, [inStock, deviceSearch])

  function toggleDevice(device: { id: string; selling_price: number | null; cost_price: number }) {
    setDeviceLines(prev => {
      const exists = prev.find(l => l.device_id === device.id)
      if (exists) return prev.filter(l => l.device_id !== device.id)
      return [...prev, { device_id: device.id, actual_selling_price: device.selling_price ?? device.cost_price }]
    })
  }

  function updateDevicePrice(deviceId: string, price: number) {
    setDeviceLines(prev => prev.map(l => l.device_id === deviceId ? { ...l, actual_selling_price: price } : l))
  }

  function addProduct(productId: string) {
    const product = products.find(p => p.id === productId)
    if (!product) return
    setProductLines(prev => {
      const exists = prev.find(l => l.product_id === productId)
      if (exists) {
        return prev.map(l => l.product_id === productId
          ? { ...l, quantity: Math.min(l.quantity + 1, product.stock_qty) }
          : l)
      }
      return [...prev, { product_id: productId, quantity: 1, unit_price: product.selling_price }]
    })
  }

  function updateProductLine(productId: string, field: 'quantity' | 'unit_price', value: number) {
    setProductLines(prev => prev.map(l => l.product_id === productId ? { ...l, [field]: value } : l))
  }

  function removeProductLine(productId: string) {
    setProductLines(prev => prev.filter(l => l.product_id !== productId))
  }

  // ── Scan handlers — show preview instead of auto-add ─────────────────────

  const handleDeviceScan = useCallback((imei: string) => {
    setScanDevice(false)
    setTab('devices')
    const match = inStock.find(d => d.imei1 === imei || d.imei2 === imei)
    if (match) {
      if (deviceLines.find(l => l.device_id === match.id)) {
        showNotFound(`${match.brand_name} ${match.model_name} مضاف بالفعل`)
      } else {
        showPreview({ type: 'device', device: match })
      }
    } else {
      // Try as product too
      const productMatch = products.find(p =>
        p.is_active && p.stock_qty > 0 && (p.barcode === imei || p.sku === imei)
      )
      if (productMatch) {
        showPreview({ type: 'product', product: productMatch })
      } else {
        showNotFound(imei)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inStock, products, deviceLines])

  const handleProductScan = useCallback((code: string) => {
    setScanProduct(false)
    const productMatch = products.find(p =>
      p.is_active && p.stock_qty > 0 && (p.barcode === code || p.sku === code)
    )
    if (productMatch) {
      showPreview({ type: 'product', product: productMatch })
    } else {
      // Try as device IMEI
      const deviceMatch = inStock.find(d => d.imei1 === code || d.imei2 === code)
      if (deviceMatch) {
        showPreview({ type: 'device', device: deviceMatch })
      } else {
        showNotFound(code)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, inStock])

  // USB always-on — smart routing: tries both devices and products
  const handleUsbScan = useCallback((code: string) => {
    handleDeviceScan(code)
  }, [handleDeviceScan])

  useUsbScanner(handleUsbScan, !scanDevice && !scanProduct)

  // ── Confirm add from preview ──────────────────────────────────────────────

  function confirmAddFromPreview() {
    if (!scanPreview) return
    if (scanPreview.type === 'device' && scanPreview.device) {
      toggleDevice(scanPreview.device)
      setTab('devices')
    } else if (scanPreview.type === 'product' && scanPreview.product) {
      addProduct(scanPreview.product.id)
      setTab('products')
    }
    dismissPreview()
  }

  // ── Totals ────────────────────────────────────────────────────────────────

  const deviceTotal  = deviceLines .reduce((s, l) => s + l.actual_selling_price,    0)
  const productTotal = productLines.reduce((s, l) => s + l.unit_price * l.quantity, 0)
  const grandTotal   = deviceTotal + productTotal
  const afterDisc    = Math.max(0, grandTotal - (Number(discount) || 0))
  const remaining    = Math.max(0, afterDisc - (Number(paidAmount) || 0))

  // تحديث المدفوع تلقائياً = إجمالي الفاتورة (افتراضي نقدي)
  useEffect(() => {
    if (afterDisc > 0) setPaidAmount(String(afterDisc))
    else setPaidAmount('')
  }, [afterDisc])

  const salePayload = {
    customer_id:   customerId || '',
    invoice_date:  invoiceDate,
    paid_amount:   Number(paidAmount)  || 0,
    discount:      Number(discount)    || 0,
    notes,
    created_by:    profile?.id         ?? '',
    device_lines:  deviceLines,
    product_lines: productLines,
  }

  async function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!deviceLines.length && !productLines.length) {
      setError('أضف جهاز أو منتج واحد على الأقل')
      return
    }
    try {
      await createMutation.mutateAsync(salePayload)
      onClose()
    } catch (err) {
      const msg = err instanceof Error
        ? err.message
        : (err as Record<string,unknown>)?.['message']
          ? String((err as Record<string,unknown>)['message'])
          : (err as Record<string,unknown>)?.['details']
            ? String((err as Record<string,unknown>)['details'])
            : JSON.stringify(err)
      setError(msg)
    }
  }

  async function handleConfirmDirect(e: React.MouseEvent) {
    e.preventDefault()
    setError('')
    if (!deviceLines.length && !productLines.length) {
      setError('أضف جهاز أو منتج واحد على الأقل')
      return
    }
    try {
      const invoice = await createMutation.mutateAsync(salePayload)
      await confirmMutation.mutateAsync({
        id: invoice.id,
        customerId: customerId || null,
        soldById: profile?.id ?? '',
      })
      onClose()
      onSold?.(invoice.id)
    } catch (err) {
      const msg = err instanceof Error
        ? err.message
        : (err as Record<string,unknown>)?.['message']
          ? String((err as Record<string,unknown>)['message'])
          : (err as Record<string,unknown>)?.['details']
            ? String((err as Record<string,unknown>)['details'])
            : JSON.stringify(err)
      setError(msg)
    }
  }

  const inputCls = 'h-10 border border-line rounded-lg px-3 text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all w-full'
  const labelCls = 'text-sm font-semibold text-fg'

  return (
    <div className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-surface rounded-2xl w-full max-w-2xl shadow-2xl my-4">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-fg">فاتورة بيع جديدة</h2>
            <p className="text-xs text-muted mt-0.5">نقطة البيع</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 bg-success/10 border border-success/30 rounded-lg px-3 py-1.5">
              <Zap size={11} className="text-success" />
              <span className="text-xs text-success font-medium">USB جاهز</span>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        <form onSubmit={e => void handleSaveDraft(e)}>
          <div className="px-6 py-5 flex flex-col gap-5 max-h-[70vh] overflow-y-auto">

            {/* ── Scan Preview (أهم حاجة — فوق كل حاجة) ── */}
            {(scanPreview || notFoundCode) && (
              <div>
                {scanPreview && (
                  <ScanPreviewCard
                    preview={scanPreview}
                    onAdd={confirmAddFromPreview}
                    onDismiss={dismissPreview}
                  />
                )}
                {notFoundCode && (
                  <NotFoundCard code={notFoundCode} onDismiss={dismissPreview} />
                )}
              </div>
            )}

            {/* Header fields */}
            <div>
              <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">بيانات الفاتورة</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className={labelCls}>العميل</label>
                  <select value={customerId} onChange={e => setCustomerId(e.target.value)}
                    className={inputCls + ' cursor-pointer'}>
                    <option value="">عميل نقدي (بدون تسجيل)</option>
                    {customers.filter(c => c.is_active).map(c => (
                      <option key={c.id} value={c.id}>{c.name}{c.phone ? ` — ${c.phone}` : ''}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>تاريخ الفاتورة</label>
                  <DateInput value={invoiceDate} onChange={setInvoiceDate}
                    required className={inputCls} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>المبلغ المدفوع (ج.م)</label>
                  <input type="number" min="0" step="0.01" value={paidAmount}
                    onChange={e => setPaidAmount(e.target.value)} placeholder="0.00" className={inputCls} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>الخصم (ج.م)</label>
                  <input type="number" min="0" step="0.01" value={discount}
                    onChange={e => setDiscount(e.target.value)} placeholder="0.00" className={inputCls} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>ملاحظات</label>
                  <input value={notes} onChange={e => setNotes(e.target.value)}
                    placeholder="أي ملاحظات..." className={inputCls} />
                </div>
              </div>
            </div>

            {/* Items tabs */}
            <div>
              <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">بنود البيع</p>
              <div className="flex gap-1 bg-surface-2 rounded-lg p-1 mb-4">
                {([['devices', 'أجهزة', Smartphone], ['products', 'منتجات', Tag]] as const).map(([v, l, Icon]) => (
                  <button key={v} type="button" onClick={() => setTab(v)}
                    className={cn('flex-1 flex items-center justify-center gap-2 h-8 text-sm font-medium rounded-md transition-all',
                      tab === v
                        ? 'bg-surface text-fg shadow-sm'
                        : 'text-muted hover:text-fg')}>
                    <Icon size={14} /> {l}
                    {v === 'devices'  && deviceLines.length  > 0 && <span className="bg-accent text-on-accent text-xs rounded-full w-4 h-4 flex items-center justify-center">{deviceLines.length}</span>}
                    {v === 'products' && productLines.length > 0 && <span className="bg-accent text-on-accent text-xs rounded-full w-4 h-4 flex items-center justify-center">{productLines.length}</span>}
                  </button>
                ))}
              </div>

              {/* Devices tab */}
              {tab === 'devices' && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input value={deviceSearch} onChange={e => setDeviceSearch(e.target.value)}
                        placeholder="بحث بـ IMEI أو الماركة..."
                        className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
                    </div>
                    <button type="button" onClick={() => setScanDevice(true)}
                      className="h-9 w-9 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent transition-colors flex-shrink-0"
                      title="مسح IMEI بالكاميرا">
                      <ScanLine size={15} />
                    </button>
                  </div>
                  {filteredDevices.length === 0 ? (
                    <div className="py-6 text-center text-muted text-sm">
                      <Smartphone size={28} className="mx-auto mb-2 opacity-30" />
                      <p>لا توجد أجهزة في المخزون</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto">
                      {filteredDevices.map(d => {
                        const selected = deviceLines.find(l => l.device_id === d.id)
                        return (
                          <div key={d.id}
                            className={cn('flex items-center gap-3 rounded-lg border px-3 py-2 cursor-pointer transition-all',
                              selected
                                ? 'bg-accent/10 border-accent/30'
                                : 'bg-surface-2 border-line hover:border-line')}
                            onClick={() => toggleDevice(d)}>
                            <input type="checkbox" checked={!!selected} onChange={() => toggleDevice(d)}
                              className="accent-accent flex-shrink-0" onClick={e => e.stopPropagation()} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-fg">{d.brand_name} {d.model_name}</p>
                              <p className="text-xs text-muted font-mono">{d.imei1}{d.storage ? ` · ${d.storage}` : ''}</p>
                            </div>
                            {selected ? (
                              <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                                <span className="text-xs text-muted">سعر:</span>
                                <input type="number" min="0" step="0.01"
                                  value={selected.actual_selling_price}
                                  onChange={e => updateDevicePrice(d.id, Number(e.target.value))}
                                  className="w-24 h-8 border border-accent/30 rounded-lg px-2 text-sm bg-surface text-fg focus:outline-none focus:border-accent text-center" />
                                <span className="text-xs text-muted">ج</span>
                              </div>
                            ) : (
                              <div className="text-left flex-shrink-0">
                                <p className="text-sm font-bold text-fg whitespace-nowrap">{fmt(d.selling_price ?? d.cost_price)} ج</p>
                                <p className="text-xs text-muted">تكلفة: <Sensitive kind="cost">{fmt(d.cost_price)} ج</Sensitive></p>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Products tab */}
              {tab === 'products' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input value={productSearch} onChange={e => setProductSearch(e.target.value)}
                        placeholder="بحث بالاسم أو الباركود..."
                        className="w-full h-9 pr-9 pl-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all" />
                    </div>
                    <button type="button" onClick={() => setScanProduct(true)}
                      className="h-9 w-9 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-muted hover:bg-accent/10 hover:text-accent transition-colors flex-shrink-0"
                      title="مسح باركود المنتج بالكاميرا">
                      <ScanLine size={15} />
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1.5 border border-line rounded-xl p-2">
                    {products
                      .filter(p => p.is_active && p.stock_qty > 0 && !productLines.find(l => l.product_id === p.id))
                      .filter(p => !productSearch ||
                        p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                        (p.sku ?? '').toLowerCase().includes(productSearch.toLowerCase()) ||
                        (p.barcode ?? '').includes(productSearch))
                      .map(p => (
                        <button key={p.id} type="button"
                          onClick={() => { addProduct(p.id); setProductSearch('') }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-accent/10 hover:text-accent transition-colors text-right group">
                          <div className="text-right min-w-0">
                            <p className="text-sm font-semibold text-fg group-hover:text-accent truncate">{p.name}</p>
                            <p className="text-xs text-muted">{p.category_name} · {p.stock_qty} {p.unit} متاح{p.barcode ? ` · ${p.barcode}` : ''}</p>
                          </div>
                          <div className="text-left flex-shrink-0 mr-2">
                            <p className="text-sm font-bold text-accent">{fmt(p.selling_price)} ج</p>
                            <Plus size={14} className="mx-auto text-muted group-hover:text-accent mt-0.5" />
                          </div>
                        </button>
                      ))}
                    {products.filter(p => p.is_active && p.stock_qty > 0 && !productLines.find(l => l.product_id === p.id)).length === 0 && (
                      <p className="text-sm text-muted text-center py-3">لا توجد منتجات متاحة</p>
                    )}
                  </div>

                  {productLines.length === 0 ? (
                    <div className="py-4 text-center text-muted text-sm">لم تتم إضافة منتجات بعد</div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {productLines.map(line => {
                        const product = products.find(p => p.id === line.product_id)
                        return (
                          <div key={line.product_id} className="flex items-center gap-2 bg-surface-2 border border-line rounded-lg px-3 py-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-fg truncate">{product?.name}</p>
                              <p className="text-xs text-muted">متاح: {product?.stock_qty}</p>
                            </div>
                            <input type="number" min="1" max={product?.stock_qty} value={line.quantity}
                              onChange={e => updateProductLine(line.product_id, 'quantity', Number(e.target.value))}
                              className="w-14 h-8 border border-line rounded-lg px-2 text-sm bg-surface text-fg text-center focus:outline-none focus:border-accent" />
                            <span className="text-xs text-muted">×</span>
                            <input type="number" min="0" step="0.01" value={line.unit_price}
                              onChange={e => updateProductLine(line.product_id, 'unit_price', Number(e.target.value))}
                              className="w-20 h-8 border border-line rounded-lg px-2 text-sm bg-surface text-fg text-center focus:outline-none focus:border-accent" />
                            <span className="text-xs text-muted w-16 text-left whitespace-nowrap">
                              = {fmt(line.quantity * line.unit_price)} ج
                            </span>
                            <button type="button" onClick={() => removeProductLine(line.product_id)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-danger transition-colors">
                              <X size={13} />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Totals */}
            {(deviceLines.length > 0 || productLines.length > 0) && (
              <div className="bg-success/10 border border-success/30 rounded-xl p-4 space-y-2">
                <p className="text-xs font-bold text-success uppercase tracking-widest">ملخص الفاتورة</p>
                {[
                  ['أجهزة',      `${fmt(deviceTotal)} ج`],
                  ['منتجات',     `${fmt(productTotal)} ج`],
                  ['الإجمالي',   `${fmt(grandTotal)} ج`],
                  ['بعد الخصم', `${fmt(afterDisc)} ج`],
                  ['المتبقي',    `${fmt(remaining)} ج`],
                ].map(([l, v]) => (
                  <div key={l} className="flex items-center justify-between">
                    <span className="text-xs text-success">{l}</span>
                    <span className={cn('text-sm font-bold', l === 'المتبقي' && remaining > 0 ? 'text-danger' : 'text-success')}>{v}</span>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 text-sm text-danger flex items-center gap-2">
                <AlertCircle size={14} /> {error}
              </div>
            )}
          </div>

          <div className="flex gap-2 justify-end px-6 py-4 border-t border-line flex-wrap">
            <button type="button" onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors">
              إلغاء
            </button>
            <button type="submit" disabled={createMutation.isPending || confirmMutation.isPending}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 transition-colors flex items-center gap-2 disabled:opacity-50">
              {createMutation.isPending && <span className="w-3.5 h-3.5 border-2 border-line border-t-muted rounded-full animate-spin" />}
              <FileText size={13} /> مسودة
            </button>
            <button type="button" onClick={e => void handleConfirmDirect(e)}
              disabled={createMutation.isPending || confirmMutation.isPending}
              className="h-9 px-5 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-50 flex items-center gap-2">
              {confirmMutation.isPending && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
              <CheckCircle size={14} /> تأكيد الفاتورة
            </button>
          </div>
        </form>

        {scanProduct && (
          <BarcodeScanner
            title="مسح باركود المنتج"
            placeholder="باركود أو SKU..."
            onScan={handleProductScan}
            onClose={() => setScanProduct(false)}
          />
        )}
        {scanDevice && (
          <BarcodeScanner
            title="مسح IMEI أو باركود"
            placeholder="امسح الباركود..."
            onScan={handleDeviceScan}
            onClose={() => setScanDevice(false)}
          />
        )}
      </div>
    </div>
  )
}
