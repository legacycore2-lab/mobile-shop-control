// src/pages/purchases/components/DeviceInlineForm.tsx
// Inline form to add a new device within a purchase invoice
// src/pages/purchases/CreatePurchaseModal.tsx
import { useState, useCallback, useRef } from 'react'
import {
  Plus, X, Smartphone, Tag, AlertCircle, FileText,
  Search, ScanLine, Zap, ChevronDown, ChevronUp, Camera, Info,
} from 'lucide-react'
import { BarcodeScanner, useUsbScanner } from '@/components/shared/BarcodeScanner'
import { ColorInput } from '@/components/shared/ColorInput'
import { LabelPrintModal, type LabelData } from '../LabelPrintModal'
import { useCreatePurchase } from '@/hooks/usePurchases'
import { useSuppliers } from '@/hooks/useSuppliers'
import { useProducts } from '@/hooks/useProducts'
import { useBrands, useModelsByBrand, useCreateDevice, useCreateBrand, useCreateModel, useDeviceByImei } from '@/hooks/useDevices'
import { useProductCategories, useCreateProduct, useCreateCategory } from '@/hooks/useProducts'
import type { DeviceFormData } from '@/services/devices.service'
import type { ProductFormData } from '@/services/products.service'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import { validate } from '@/lib/validate'
import { STORAGES, type VoiceDevice } from '../voiceInvoice'
import { friendlyDbError } from '@/lib/errors'
import type { InvoiceDeviceLine, InvoiceProductLine } from '@/repositories/purchases.repository'

// ── New Device Form (inline inside modal) ─────────────────────────────────────

interface NewDeviceForm {
  brand_id:        string
  model_id:        string
  imei1:           string
  imei2:           string
  storage:         string
  color:           string
  condition:       string
  battery_health:  string
  cost_price:      string
  selling_price:   string
  warranty_months: string
  notes:           string
}

const BLANK_DEVICE: NewDeviceForm = {
  brand_id: '', model_id: '', imei1: '', imei2: '',
  storage: '', color: '', condition: 'new', battery_health: '',
  cost_price: '', selling_price: '', warranty_months: '12', notes: '',
}

const CONDITIONS = [
  { value: 'new',         label: 'جديد'    },
  { value: 'used',        label: 'مستعمل'  },
  { value: 'refurbished', label: 'مجدد'    },
]

export function AddDeviceInlineForm({
  supplierId,
  onAdded,
  onCancel,
  userId,
  ensureInvoiceId,
  initial,
}: {
  supplierId: string
  onAdded: (line: InvoiceDeviceLine & { label: string }) => void
  onCancel: () => void
  userId: string
  /** ينشئ فاتورة المسودة عند الحاجة ويعيد رقمها — الجهاز لا يُنشأ بدونها */
  ensureInvoiceId: () => Promise<string>
  /** values heard by voice; the IMEI is still scanned here */
  initial?: VoiceDevice['form']
}) {
  const { data: brands = [] } = useBrands()
  const [form, setForm]       = useState<NewDeviceForm>({ ...BLANK_DEVICE, ...initial })
  const [error, setError]     = useState('')
  const [saving, setSaving]   = useState(false)
  const createDevice          = useCreateDevice()
  const createBrand           = useCreateBrand()
  const createModel           = useCreateModel()

  const { data: models = [] } = useModelsByBrand(form.brand_id)

  // الجهاز اتباع من عندنا قبل كده؟ (تنبيه بس — مش بيمنع التسجيل)
  const { data: imeiLookup } = useDeviceByImei(form.imei1)
  const previousSale = imeiLookup?.device?.status === 'sold' ? imeiLookup.device : null
  const previousSaleDate = previousSale?.sold_at
    ? new Date(previousSale.sold_at).toLocaleDateString('en-GB')
    : null

  const [newBrandName, setNewBrandName] = useState('')
  const [showNewBrand, setShowNewBrand] = useState(false)
  const [newModelName, setNewModelName] = useState('')
  const [showNewModel, setShowNewModel] = useState(false)
  const [showImeiScanner, setShowImeiScanner] = useState(false)
  const [imeiTarget,      setImeiTarget]      = useState<1|2>(1)

  function openCamera(target: 1|2) {
    setImeiTarget(target)
    // نستنى React تحدث الـ state الأول قبل ما نفتح الـ modal
    setTimeout(() => setShowImeiScanner(true), 0)
  }
  const imeiInputRef  = useRef<HTMLInputElement>(null)
  const imei2Ref      = useRef<HTMLInputElement>(null)

  async function handleAddBrand() {
    if (!newBrandName.trim()) return
    try {
      const brand = await createBrand.mutateAsync(newBrandName.trim())
      set('brand_id', brand.id)
      set('model_id', '')
      setNewBrandName('')
      setShowNewBrand(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ في إضافة الماركة')
    }
  }

  async function handleAddModel() {
    if (!newModelName.trim() || !form.brand_id) return
    try {
      const model = await createModel.mutateAsync({ brandId: form.brand_id, name: newModelName.trim() })
      set('model_id', model.id)
      setNewModelName('')
      setShowNewModel(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ في إضافة الموديل')
    }
  }

  function set(field: keyof NewDeviceForm, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleAdd() {
    setError('')
    const err = validate.first(
      validate.required(form.brand_id,   'الماركة'),
      validate.required(form.model_id,   'الموديل'),
      validate.imei(form.imei1),
      validate.positive(form.cost_price, 'سعر الشراء'),
      !supplierId ? 'اختر المورد أولاً' : null,
    )
    if (err) return setError(err)

    setSaving(true)
    try {
      const deviceForm: DeviceFormData = {
        imei1:           form.imei1.trim(),
        imei2:           form.imei2.trim(),
        serial_number:   '',
        brand_id:        form.brand_id,
        model_id:        form.model_id,
        storage:         form.storage,
        color:           form.color.trim(),
        condition:       form.condition,
        battery_health:  form.battery_health ? Number(form.battery_health) : null,
        supplier_id:     supplierId,
        purchase_date:   new Date().toISOString().split('T')[0],
        cost_price:      Number(form.cost_price),
        selling_price:   form.selling_price ? Number(form.selling_price) : 0,
        warranty_months: Number(form.warranty_months) || 12,
        location:        '',
        notes:           form.notes.trim(),
        added_by:        userId,
        purchase_invoice_id: await ensureInvoiceId(),
      }
      const device = await createDevice.mutateAsync(deviceForm)

      const brand = brands.find(b => b.id === form.brand_id)
      const model = models.find(m => m.id === form.model_id)
      const label = `${brand?.name ?? ''} ${model?.name ?? ''} — ${form.imei1}`

      onAdded({ device_id: device.id, cost_price: Number(form.cost_price), label })
    } catch (err) {
      setError(friendlyDbError(err))
    } finally {
      setSaving(false)
    }
  }

  const inp = 'h-9 border border-gray-200 dark:border-gray-700 rounded-lg px-3 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all w-full'

  return (
    <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-3">
      <p className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-widest">إضافة جهاز جديد</p>

      {/* Brand */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">الماركة *</label>
          <button type="button" onClick={() => { setShowNewBrand(v => !v); setShowNewModel(false) }}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5">
            <Plus size={11} /> ماركة جديدة
          </button>
        </div>
        {showNewBrand ? (
          <div className="flex gap-2">
            <input value={newBrandName} onChange={e => setNewBrandName(e.target.value)}
              placeholder="اسم الماركة..." className={inp}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void handleAddBrand() } }} />
            <button type="button" onClick={() => void handleAddBrand()} disabled={createBrand.isPending}
              className="h-9 px-3 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 whitespace-nowrap flex-shrink-0">
              {createBrand.isPending ? '...' : 'إضافة'}
            </button>
            <button type="button" onClick={() => setShowNewBrand(false)}
              className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-gray-600 flex-shrink-0">
              <X size={13} />
            </button>
          </div>
        ) : (
          <select value={form.brand_id} onChange={e => { set('brand_id', e.target.value); set('model_id', '') }} className={inp + ' cursor-pointer'}>
            <option value="">اختر الماركة</option>
            {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
      </div>

      {/* Model */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">الموديل *</label>
          {form.brand_id && (
            <button type="button" onClick={() => { setShowNewModel(v => !v); setShowNewBrand(false) }}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5">
              <Plus size={11} /> موديل جديد
            </button>
          )}
        </div>
        {showNewModel ? (
          <div className="flex gap-2">
            <input value={newModelName} onChange={e => setNewModelName(e.target.value)}
              placeholder="اسم الموديل..." className={inp}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void handleAddModel() } }} />
            <button type="button" onClick={() => void handleAddModel()} disabled={createModel.isPending}
              className="h-9 px-3 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 whitespace-nowrap flex-shrink-0">
              {createModel.isPending ? '...' : 'إضافة'}
            </button>
            <button type="button" onClick={() => setShowNewModel(false)}
              className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-gray-600 flex-shrink-0">
              <X size={13} />
            </button>
          </div>
        ) : (
          <select value={form.model_id} onChange={e => set('model_id', e.target.value)} disabled={!form.brand_id} className={inp + ' cursor-pointer disabled:opacity-50'}>
            <option value="">اختر الموديل</option>
            {models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        )}
      </div>

      {/* IMEI — حقل سكان واحد + زر كاميرا */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
          IMEI * <span className="text-gray-400 dark:text-gray-500 font-normal">(سكان الأول ثم الثاني)</span>
        </label>
        {/* IMEI 1 */}
        <div className="flex gap-2">
          <input
            ref={imeiInputRef}
            autoFocus
            value={form.imei1}
            onChange={e => {
              const strip = (s: string) => s.replace(/^0\d\//, '').trim()
              const clean = strip(e.target.value)
              set('imei1', clean)
              // انتقل لـ IMEI 2 تلقائياً بس لما IMEI 1 يكتمل (15 رقم)
              if (clean.length >= 15) {
                setTimeout(() => imei2Ref.current?.focus(), 50)
              }
            }}
            placeholder="سكان IMEI 1..."
            className={inp}
            maxLength={15}
          />
          <button
            type="button"
            onClick={() => openCamera(1)}
            title="سكان بالكاميرا"
            className="h-9 w-9 flex-shrink-0 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:border-blue-400 transition-colors"
          >
            <Camera size={15} />
          </button>
        </div>
        {/* IMEI 2 — يظهر بعد ما IMEI 1 يتملى */}
        {form.imei1 && (
          <div className="flex gap-2">
            <input
              ref={imei2Ref}
              value={form.imei2}
              onChange={e => {
                const strip = (s: string) => s.replace(/^0\d\//, '').trim()
                set('imei2', strip(e.target.value))
              }}
              placeholder="سكان IMEI 2... (اختياري)"
              className={inp}
              maxLength={15}
            />
            <button
              type="button"
              onClick={() => openCamera(2)}
              title="سكان بالكاميرا"
              className="h-9 w-9 flex-shrink-0 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:border-blue-400 transition-colors"
            >
              <Camera size={15} />
            </button>
          </div>
        )}
        {previousSale && (
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 flex items-start gap-1.5">
            <Info size={13} className="flex-shrink-0 mt-0.5" />
            <span>
              الجهاز ده كان مباع من عندنا قبل كده
              {previousSaleDate ? ` بتاريخ ${previousSaleDate}` : ''}
              {previousSale.customer_name ? ` للعميل ${previousSale.customer_name}` : ''}
              {' '}— هيتسجل كجهاز جديد في المخزون
            <br />
            آخر سعر شراء: <b>{fmt(previousSale.cost_price)} ج</b>
            {previousSale.actual_selling_price != null && (
              <>{' '}— آخر سعر بيع: <b>{fmt(previousSale.actual_selling_price)} ج</b></>
            )}
            </span>
          </p>
        )}
      </div>

      {/* Camera Scanner Modal */}
      {showImeiScanner && (
        <BarcodeScanner
          title="سكان IMEI بالكاميرا"
          placeholder="أو أدخل الـ IMEI يدوياً..."
          onScan={code => {
            const strip = (s: string) => s.replace(/^0\d\//, '').trim()
            const clean = strip(code)
            if (imeiTarget === 1) {
              set('imei1', clean)
              setShowImeiScanner(false)
              setTimeout(() => imei2Ref.current?.focus(), 100)
            } else {
              set('imei2', clean)
              setShowImeiScanner(false)
              setTimeout(() => imeiInputRef.current?.focus(), 100)
            }
          }}
          onClose={() => {
            setShowImeiScanner(false)
            setTimeout(() => imeiInputRef.current?.focus(), 100)
          }}
        />
      )}

      {/* Storage + Color + Condition */}
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">التخزين</label>
          <select value={form.storage} onChange={e => set('storage', e.target.value)} className={inp + ' cursor-pointer'}>
            <option value="">—</option>
            {STORAGES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">اللون</label>
          <ColorInput
            value={form.color}
            onChange={v => set('color', v)}
            brandName={brands.find(b => b.id === form.brand_id)?.name}
            modelName={models.find(m => m.id === form.model_id)?.name}
            modelId={form.model_id}
            className={inp}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">الحالة</label>
          <select value={form.condition} onChange={e => set('condition', e.target.value)} className={inp + ' cursor-pointer'}>
            {CONDITIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
      </div>

      {/* Battery Health */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
          البطارية (%) <span className="text-gray-400 font-normal">اختياري</span>
        </label>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min="0"
            max="100"
            value={form.battery_health}
            onChange={e => {
              const v = e.target.value
              if (v === '' || (Number(v) >= 0 && Number(v) <= 100)) set('battery_health', v)
            }}
            placeholder="مثال: 85"
            className={inp + ' w-28'}
          />
          {form.battery_health && (
            <div className="flex items-center gap-2 flex-1">
              <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    Number(form.battery_health) >= 80 ? 'bg-green-500' :
                    Number(form.battery_health) >= 50 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${form.battery_health}%` }}
                />
              </div>
              <span className={`text-xs font-bold ${
                Number(form.battery_health) >= 80 ? 'text-green-600 dark:text-green-400' :
                Number(form.battery_health) >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {form.battery_health}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Cost + Selling + Warranty */}
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">سعر الشراء * (ج)</label>
          <input type="number" min="0" step="0.01" value={form.cost_price}
            onChange={e => set('cost_price', e.target.value)} placeholder="0.00" className={inp} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">سعر البيع (ج)</label>
          <input type="number" min="0" step="0.01" value={form.selling_price}
            onChange={e => set('selling_price', e.target.value)} placeholder="0.00" className={inp} />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">الضمان (شهر)</label>
          <input type="number" min="0" value={form.warranty_months}
            onChange={e => set('warranty_months', e.target.value)} className={inp} />
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle size={12} /> {error}
        </p>
      )}

      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel}
          className="h-8 px-3 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
          إلغاء
        </button>
        <button type="button" onClick={() => void handleAdd()} disabled={saving}
          className="h-8 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 flex items-center gap-1.5">
          {saving && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          <Plus size={12} /> إضافة الجهاز
        </button>
      </div>
    </div>
  )
}

// ── Add Product Inline Form ───────────────────────────────────────────────────

interface NewProductForm {
  category_id:   string
  name:          string
  sku:           string
  barcode:       string
  cost_price:    string
  selling_price: string
  stock_qty:     string
  reorder_level: string
  unit:          string
  notes:         string
}
