// src/pages/purchases/CreatePurchaseModal.tsx
// src/pages/purchases/CreatePurchaseModal.tsx
import { DateInput } from '@/components/ui/DateInput'
import { useState, useCallback, useEffect, useRef } from 'react'
import {
  Plus, X, Smartphone, Tag, AlertCircle, FileText, CheckCircle,
  Search, ScanLine, Zap, ChevronDown, ChevronUp,
} from 'lucide-react'
import { BarcodeScanner, useUsbScanner } from '@/components/shared/BarcodeScanner'
import { LabelPrintModal, type LabelData } from './LabelPrintModal'
import { useCreatePurchase, useConfirmPurchase, useCreatePurchaseShell, useFinalizePurchaseShell } from '@/hooks/usePurchases'
import { useSuppliers, useCreateSupplier, useIndividualSeller } from '@/hooks/useSuppliers'
import { useProducts } from '@/hooks/useProducts'
import { useBrands, useModelsByBrand, useCreateDevice, useCreateBrand, useCreateModel } from '@/hooks/useDevices'
import { useProductCategories, useCreateProduct, useCreateCategory } from '@/hooks/useProducts'
import type { DeviceFormData } from '@/services/devices.service'
import type { SupplierFormData } from '@/services/suppliers.service'
import type { ProductFormData } from '@/services/products.service'
import { AddDeviceInlineForm, type DraftInvoice } from './components/DeviceInlineForm'
import { SellerField, type PersonSeller, type SellerType } from './components/SellerField'
import { AddProductInlineForm } from './components/ProductInlineForm'
import { VoiceBar } from './components/VoiceBar'
import { VoiceDeviceList } from './components/VoiceDeviceList'
import {
  addHeardProducts, amount, findByName, missingProductFields, toVoiceDevice, type VoiceDevice,
} from './voiceInvoice'
import { usePermissions } from '@/hooks/usePermissions'
import type { HeardInvoice, VoiceBrand } from '@/lib/voice/types'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'
import { fmt } from '@/lib/fmt'
import type { InvoiceDeviceLine, InvoiceProductLine } from '@/repositories/purchases.repository'

type AddedDevice = InvoiceDeviceLine & { label: string }

export function CreatePurchaseModal({ onClose }: { onClose: () => void }) {
  const { profile }              = useAuth()
  const { data: parties = [] }   = useSuppliers()
  const suppliers = parties.filter(s => !s.is_individual)
  const { data: products  = [] } = useProducts()
  const createMutation   = useCreatePurchase()
  const shellMutation    = useCreatePurchaseShell()
  const finalizeMutation = useFinalizePurchaseShell()
  const [shellId, setShellId] = useState<string | null>(null)
  const confirmMutation  = useConfirmPurchase()

  const [supplierId,    setSupplierId]    = useState('')
  const [sellerType,    setSellerType]    = useState<SellerType>('supplier')
  const [person,        setPerson]        = useState<PersonSeller>({ name: '', phone: '' })
  const individualMutation = useIndividualSeller()
  const sellerReady = sellerType === 'supplier'
    ? !!supplierId
    : !!person.name.trim() && !!person.phone.trim()
  const [showAddSupplier, setShowAddSupplier] = useState(false)
  const [newSupName,      setNewSupName]      = useState('')
  const [newSupPhone,     setNewSupPhone]     = useState('')
  const [supSaving,       setSupSaving]       = useState(false)
  const [supError,        setSupError]        = useState('')
  const createSupplier = useCreateSupplier()
  const [invoiceDate,   setInvoiceDate]   = useState(new Date().toISOString().split('T')[0])
  const [paidAmount,    setPaidAmount]    = useState('')
  const [discount,      setDiscount]      = useState('0')
  const [notes,         setNotes]         = useState('')
  const [deviceLines,   setDeviceLines]   = useState<AddedDevice[]>([])
  const [productLines,  setProductLines]  = useState<InvoiceProductLine[]>([])
  const [error,         setError]         = useState('')
  const [tab,           setTab]           = useState<'devices' | 'products'>('devices')
  const [productSearch, setProductSearch] = useState('')
  const [labelData, setLabelData] = useState<LabelData | null>(null)
  const [scanProduct,   setScanProduct]   = useState(false)
  const [showAddDevice, setShowAddDevice] = useState(false)
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [scanFeedback,  setScanFeedback]  = useState<{ msg: string; ok: boolean } | null>(null)
  const { canCreate } = usePermissions()
  // heard by voice and still waiting for an IMEI, one form at a time
  const [voiceDevices, setVoiceDevices] = useState<VoiceDevice[]>([])
  const [voiceNotes,   setVoiceNotes]   = useState<string[]>([])
  /** the call running now */
  const [voiceCall,    setVoiceCall]    = useState<number | null>(null)
  const voiceLive = voiceCall !== null
  const [voiceUsed,    setVoiceUsed]    = useState(false)
  /** the paid amount the person pressed «confirm» on; typing another one asks again */
  const [confirmedPaid, setConfirmedPaid] = useState<string | null>(null)
  const paidField = useRef<HTMLDivElement>(null)
  /** two cards added at once must share one draft invoice */
  const shellRequest = useRef<Promise<DraftInvoice> | null>(null)
  /** what the invoice held before the call: each update is applied on top of it, so nothing repeats */
  const voiceBase = useRef({ call: 0, devices: [] as VoiceDevice[], lines: [] as InvoiceProductLine[], spokeProducts: false })
  const deviceArea = useRef<HTMLDivElement>(null)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function showFeedback(msg: string, ok: boolean) {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current)
    setScanFeedback({ msg, ok })
    feedbackTimer.current = setTimeout(() => setScanFeedback(null), 2500)
  }

  // ── Voice ─────────────────────────────────────────────────────────────────

  function startVoice() {
    const call = Date.now()
    voiceBase.current = { call, devices: voiceDevices, lines: productLines, spokeProducts: false }
    setVoiceCall(call)
  }

  /**
   * Fills the form with what was said so far; nothing is saved until the person presses a button.
   * Returns what is still missing, so the model asks about it.
   */
  function applyVoice(heard: HeardInvoice, brands: VoiceBrand[]) {
    const base = voiceBase.current
    const notes_: string[] = []
    // once a draft exists its devices belong to the chosen supplier
    if (heard.supplier && !shellId && sellerType === 'person') {
      setPerson(p => ({ ...p, name: heard.supplier ?? p.name }))
    } else if (heard.supplier && !shellId) {
      const supplier = findByName(suppliers.filter(s => s.is_active), heard.supplier)
      if (supplier) setSupplierId(supplier.id)
      else notes_.push(`المورد «${heard.supplier}» مش في القايمة، اختاره أو ضيفه`)
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(heard.date ?? '')) setInvoiceDate(heard.date!)
    // «ما دفعتش» is an answer too
    if (heard.paid === 0 || amount(heard.paid)) setPaidAmount(String(heard.paid))
    setVoiceUsed(true)
    if (amount(heard.discount)) setDiscount(amount(heard.discount))
    if (heard.notes?.trim())    setNotes(heard.notes.trim())

    const models = brands.flatMap(b => b.mobile_models)
    const devices = (heard.devices ?? []).map((d, i) => {
      const device = toVoiceDevice(d, brands, models, '')
      // a corrected value gives a new key, so the form is rebuilt with it
      return { ...device, key: `${base.call}-${i}-${JSON.stringify(device.form)}` }
    })
    if (heard.devices) setVoiceDevices([...base.devices, ...devices])
    if (devices.length) setShowAddDevice(false)

    const active = products.filter(p => p.is_active)
    const spoken = heard.products ?? []
    if (spoken.length || base.spokeProducts) {
      base.spokeProducts = true
      const added = addHeardProducts(base.lines, spoken, active)
      setProductLines(added.lines)
      for (const name of added.unknown) notes_.push(`المنتج «${name}» مش في القايمة، ضيفه بإيدك`)
    }
    const section = heard.section ?? (devices.length ? 'devices' : spoken.length ? 'products' : undefined)
    if (section) setTab(section)
    // «فاتورة أجهزة» with no details yet still shows the device form
    if (section === 'devices' && !devices.length) setShowAddDevice(true)
    const missingProducts = missingProductFields(spoken)
    setVoiceNotes([...notes_, ...missingProducts])
    const hasItems = devices.length > 0 || spoken.length > 0
    return [
      ...(hasItems && typeof heard.paid !== 'number' ? ['المبلغ المدفوع'] : []),
      ...devices.flatMap(d => (d.missing.length ? [`${d.title}: ${d.missing.join('، ')}`] : [])),
      ...missingProducts,
    ]
  }

  const deviceFormShown = showAddDevice || voiceDevices.length > 0

  // the empty form asked for by voice; heard cards scroll themselves
  useEffect(() => {
    if (voiceLive && showAddDevice && tab === 'devices')
      deviceArea.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [voiceLive, showAddDevice, tab])

  const removeVoiceDevice = (key: string) => setVoiceDevices(prev => prev.filter(d => d.key !== key))

  // ── Device lines ──────────────────────────────────────────────────────────

  async function handleCreateSupplier() {
    if (!newSupName.trim()) return setSupError('اسم المورد مطلوب')
    setSupSaving(true); setSupError('')
    try {
      const sup = await createSupplier.mutateAsync({
        name:            newSupName.trim(),
        phone:           newSupPhone.trim(),
        address:         '',
        opening_balance: 0,
        notes:           '',
        is_active:       true,
        created_by:      profile?.id ?? '',
      } satisfies SupplierFormData)
      setSupplierId(sup.id)
      setShowAddSupplier(false)
      setNewSupName(''); setNewSupPhone('')
    } catch (e) {
      setSupError(e instanceof Error ? e.message : 'حدث خطأ')
    } finally { setSupSaving(false) }
  }

  /** رقم الطرف اللي بنشتري منه؛ الشخص العادي يتسجل هنا أول مرة */
  async function resolveSellerId(): Promise<string> {
    if (sellerType === 'supplier') {
      if (!supplierId) throw new Error('اختر المورد أولاً')
      return supplierId
    }
    const seller = await individualMutation.mutateAsync({ ...person, created_by: profile?.id ?? '' })
    return seller.id
  }

  async function createShell(): Promise<DraftInvoice> {
    const sellerId = await resolveSellerId()
    const invoice  = await shellMutation.mutateAsync({ supplierId: sellerId, invoiceDate, createdBy: profile?.id ?? '' })
    setShellId(invoice.id)
    return { invoiceId: invoice.id, supplierId: sellerId }
  }

  /** ينشئ فاتورة المسودة أول مرة فقط */
  async function ensureInvoice(): Promise<DraftInvoice> {
    shellRequest.current ??= createShell().catch((e: unknown) => { shellRequest.current = null; throw e })
    const draft = await shellRequest.current
    // المورد ممكن يتغير بعد المسودة؛ الشخص بيتقفل
    return sellerType === 'supplier' && supplierId ? { ...draft, supplierId } : draft
  }

  async function savePurchase() {
    if (!deviceLines.length && !productLines.length)
      throw new Error('يجب إضافة جهاز أو منتج واحد على الأقل')
    const payload = {
      supplier_id:   await resolveSellerId(),
      invoice_date:  invoiceDate,
      paid_amount:   Number(paidAmount)  || 0,
      discount:      Number(discount)    || 0,
      notes,
      created_by:    profile?.id         ?? '',
      device_lines:  deviceLines.map(({ device_id, cost_price }) => ({ device_id, cost_price })),
      product_lines: productLines,
    }
    return shellId
      ? finalizeMutation.mutateAsync({ invoiceId: shellId, form: payload })
      : createMutation.mutateAsync(payload)
  }

  function handleDeviceAdded(line: AddedDevice) {
    setDeviceLines(prev => [...prev, line])
    setShowAddDevice(false)
    showFeedback(`✓ ${line.label} — تمت الإضافة`, true)
  }

  function handleProductAdded(line: InvoiceProductLine & { label: string }) {
    const { label, ...rest } = line
    setProductLines(prev => {
      const exists = prev.find(l => l.product_id === rest.product_id)
      if (exists) return prev.map(l => l.product_id === rest.product_id
        ? { ...l, quantity: l.quantity + rest.quantity } : l)
      return [...prev, rest]
    })
    setShowAddProduct(false)
    showFeedback(`✓ ${label} — تمت الإضافة`, true)
  }

  function updateDeviceCost(deviceId: string, cost: number) {
    setDeviceLines(prev => prev.map(l => l.device_id === deviceId ? { ...l, cost_price: cost } : l))
  }

  function removeDevice(deviceId: string) {
    setDeviceLines(prev => prev.filter(l => l.device_id !== deviceId))
  }

  // ── Product lines ─────────────────────────────────────────────────────────

  function addProduct(productId: string) {
    const product = products.find(p => p.id === productId)
    if (!product) return
    setProductLines(prev => {
      const exists = prev.find(l => l.product_id === productId)
      if (exists) return prev.map(l => l.product_id === productId ? { ...l, quantity: l.quantity + 1 } : l)
      return [...prev, { product_id: productId, quantity: 1, unit_price: product.cost_price, line_selling_price: product.selling_price }]
    })
  }

  function updateProductLine(productId: string, field: 'quantity' | 'unit_price' | 'line_selling_price', value: number) {
    setProductLines(prev => prev.map(l => l.product_id === productId ? { ...l, [field]: value } : l))
  }

  function removeProductLine(productId: string) {
    setProductLines(prev => prev.filter(l => l.product_id !== productId))
  }

  // ── Barcode scan ──────────────────────────────────────────────────────────

  const handleProductScan = useCallback((code: string) => {
    setScanProduct(false)
    const match = products.find(p => p.is_active && (p.barcode === code || p.sku === code))
    if (match) {
      addProduct(match.id)
      showFeedback(`✓ ${match.name} — تمت الإضافة`, true)
    } else {
      setProductSearch(code)
      showFeedback(`لم يُعثر على باركود: ${code}`, false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products])

  const handleUsbScan = useCallback((code: string) => {
    if (tab === 'products') handleProductScan(code)
  }, [tab, handleProductScan])

  useUsbScanner(handleUsbScan, !scanProduct)

  // ── Totals ────────────────────────────────────────────────────────────────

  const deviceTotal  = deviceLines .reduce((s, l) => s + l.cost_price,             0)
  const productTotal = productLines.reduce((s, l) => s + l.unit_price * l.quantity, 0)
  const grandTotal   = deviceTotal + productTotal
  const afterDisc    = Math.max(0, grandTotal - (Number(discount) || 0))
  const remaining    = Math.max(0, afterDisc - (Number(paidAmount) || 0))

  const paidUnconfirmed = voiceUsed && confirmedPaid !== paidAmount

  /** true when saving must wait for the paid amount to be confirmed */
  function holdForPaid() {
    if (!paidUnconfirmed) return false
    setError('أكد المبلغ المدفوع الأول')
    paidField.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return true
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (voiceLive) return setError('انهِ المكالمة الأول')
    if (voiceDevices.length) return setError('فيه أجهزة من الصوت لسه ما اتضافتش. سكان الـ IMEI وضيفها أو الغيها')
    if (holdForPaid()) return
    try {
      await savePurchase()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ')
    }
  }

  async function handleConfirmDirect(e: React.MouseEvent) {
    e.preventDefault()
    setError('')
    if (voiceLive) return setError('انهِ المكالمة الأول')
    if (voiceDevices.length) return setError('فيه أجهزة من الصوت لسه ما اتضافتش. سكان الـ IMEI وضيفها أو الغيها')
    if (holdForPaid()) return
    try {
      const inv = await savePurchase()
      if (inv?.id) {
        await confirmMutation.mutateAsync(inv.id)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ')
    }
  }

  const saving = createMutation.isPending || finalizeMutation.isPending || confirmMutation.isPending || individualMutation.isPending

  const inputCls = 'h-10 border border-gray-200 dark:border-gray-700 rounded-lg px-3 text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all w-full'
  const labelCls = 'text-sm font-semibold text-gray-700 dark:text-gray-300'

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-2xl shadow-2xl my-4">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">فاتورة شراء جديدة</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">أجهزة ومنتجات من مورد أو شخص عادي</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg px-3 py-1.5">
              <Zap size={11} className="text-blue-600 dark:text-blue-400" />
              <span className="text-xs text-blue-700 dark:text-blue-400 font-medium">USB جاهز</span>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        <form onSubmit={e => void handleSubmit(e)}>
          <div className="px-6 py-5 flex flex-col gap-5 max-h-[80vh] overflow-y-auto">

            {/* Scan feedback */}
            {scanFeedback && (
              <div className={cn(
                'rounded-lg px-4 py-2.5 flex items-center gap-2 text-sm font-medium',
                scanFeedback.ok
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400'
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'
              )}>
                {scanFeedback.msg}
              </div>
            )}

            {canCreate('purchases') && (
              <VoiceBar
                catalog={{
                  suppliers: suppliers.filter(s => s.is_active).map(s => s.name),
                  products:  products.filter(p => p.is_active).map(p => p.name),
                }}
                today={new Date().toLocaleDateString('en-CA')}
                onStart={startVoice}
                onHeard={applyVoice}
                onEnd={() => setVoiceCall(null)}
              />
            )}
            {voiceNotes.map(note => (
              <p key={note} className="text-sm text-amber-700 dark:text-amber-400">{note}</p>
            ))}
            {voiceDevices.length > 0 && (
              <div role="status" className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                <p>أجهزة من الصوت لسه محتاجة IMEI: {voiceDevices.length}{!sellerReady && ' (حدد المورد أو الشخص الأول)'}</p>
              </div>
            )}

            {/* Header fields */}
            <div>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">بيانات الفاتورة</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SellerField type={sellerType} onTypeChange={setSellerType}
                  person={person} onPersonChange={setPerson}
                  locked={!!shellId || shellMutation.isPending || individualMutation.isPending}
                  inputCls={inputCls} labelCls={labelCls}>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>المورد <span className="text-red-500">*</span></label>
                  <div className="flex gap-2">
                    <select value={supplierId} onChange={e => setSupplierId(e.target.value)}
                      required className={inputCls + ' cursor-pointer flex-1'}>
                      <option value="">اختر المورد</option>
                      {suppliers.filter(s => s.is_active).map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                    <button type="button"
                      onClick={() => { setShowAddSupplier(v => !v); setSupError('') }}
                      title="إضافة مورد جديد"
                      className="w-10 h-10 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors flex-shrink-0">
                      <Plus size={16} />
                    </button>
                  </div>

                  {/* Inline add supplier form */}
                  {showAddSupplier && (
                    <div className="mt-2 border border-blue-200 dark:border-blue-800 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 p-4 space-y-3">
                      <p className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                        <Plus size={11} /> مورد جديد
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        <input
                          value={newSupName}
                          onChange={e => setNewSupName(e.target.value)}
                          placeholder="اسم المورد *"
                          className={inputCls}
                          autoFocus
                        />
                        <input
                          value={newSupPhone}
                          onChange={e => setNewSupPhone(e.target.value)}
                          placeholder="رقم الهاتف (اختياري)"
                          dir="ltr"
                          className={inputCls + ' text-right'}
                        />
                      </div>
                      {supError && (
                        <p className="text-xs text-red-500 font-medium">{supError}</p>
                      )}
                      <div className="flex gap-2">
                        <button type="button"
                          onClick={() => { setShowAddSupplier(false); setNewSupName(''); setNewSupPhone(''); setSupError('') }}
                          className="flex-1 h-8 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          إلغاء
                        </button>
                        <button type="button"
                          onClick={() => void handleCreateSupplier()}
                          disabled={supSaving || !newSupName.trim()}
                          className="flex-1 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-1">
                          {supSaving
                            ? <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            : <Plus size={12} />}
                          إضافة
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                </SellerField>
                <div className="flex flex-col gap-1.5">
                  <label className={labelCls}>تاريخ الفاتورة <span className="text-red-500">*</span></label>
                  <DateInput value={invoiceDate} onChange={setInvoiceDate}
                    required className={inputCls} />
                </div>
                <div ref={paidField} className="flex flex-col gap-1.5">
                  <label className={labelCls}>المبلغ المدفوع (ج.م)</label>
                  <input type="number" min="0" step="0.01" value={paidAmount}
                    onChange={e => setPaidAmount(e.target.value)} placeholder="0.00" className={inputCls} />
                  {voiceUsed && !voiceLive && (paidUnconfirmed ? (
                    <div className="border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 space-y-2">
                      <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                        المدفوع <bdi>{fmt(Number(paidAmount) || 0)}</bdi> ج. صح؟
                      </p>
                      {Number(paidAmount) > afterDisc && voiceDevices.length === 0 && (
                        <p className="text-xs text-red-600 dark:text-red-400">
                          المدفوع أكبر من إجمالي الفاتورة <bdi>{fmt(afterDisc)}</bdi> ج
                        </p>
                      )}
                      <button type="button" onClick={() => { setConfirmedPaid(paidAmount); setError('') }}
                        className="h-8 px-4 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white">
                        تأكيد المبلغ
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-green-700 dark:text-green-400">المبلغ المدفوع متأكد ✓</p>
                  ))}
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
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">بنود الفاتورة</p>
              <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 mb-4">
                {([['devices', 'أجهزة', Smartphone], ['products', 'منتجات', Tag]] as const).map(([v, l, Icon]) => (
                  <button key={v} type="button" onClick={() => setTab(v)}
                    className={cn('flex-1 flex items-center justify-center gap-2 h-8 text-sm font-medium rounded-md transition-all',
                      tab === v
                        ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300')}>
                    <Icon size={14} /> {l}
                    {v === 'devices'  && deviceLines.length  > 0 && <span className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{deviceLines.length}</span>}
                    {v === 'products' && productLines.length > 0 && <span className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{productLines.length}</span>}
                  </button>
                ))}
              </div>

              {/* ── Devices tab ── */}
              {/* hidden, not removed: typed IMEIs survive a look at the other tab */}
                <div className={cn('space-y-3', tab !== 'devices' && 'hidden')}>
                  {!sellerReady && !deviceFormShown ? (
                    <div className="py-6 text-center text-gray-400 dark:text-gray-600 text-sm">
                      {sellerType === 'supplier' ? 'اختر المورد أولاً لإضافة الأجهزة' : 'اكتب اسم الشخص ورقم تليفونه أولاً لإضافة الأجهزة'}
                    </div>
                  ) : (
                    <>
                      {/* Added devices list */}
                      {deviceLines.length > 0 && (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {deviceLines.map(line => (
                            <div key={line.device_id}
                              className="flex items-center gap-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg px-3 py-2">
                              <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center flex-shrink-0">
                                <Smartphone size={14} className="text-blue-600 dark:text-blue-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{line.label}</p>
                              </div>
                              <input
                                type="number" min="0" step="0.01"
                                value={line.cost_price}
                                onChange={e => updateDeviceCost(line.device_id, Number(e.target.value))}
                                className="w-24 h-8 border border-blue-300 dark:border-blue-700 rounded-lg px-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:border-blue-500 text-center"
                              />
                              <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">ج</span>
                              <button type="button"
                                onClick={() => {
                                  const parts = line.label.split(' — ')
                                  const namePart = parts[0] ?? ''
                                  const imei = parts[1] ?? ''
                                  const brandModel = namePart.trim().split(' ')
                                  setLabelData({
                                    type: 'device',
                                    device_id: line.device_id,
                                    brand: brandModel[0] ?? '',
                                    model: brandModel.slice(1).join(' '),
                                    imei1: imei,
                                    condition: 'new',
                                    cost_price: line.cost_price,
                                    selling_price: 0,
                                  })
                                }}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors flex-shrink-0"
                                title="طباعة ليبل">
                                🏷️
                              </button>
                              <button type="button" onClick={() => removeDevice(line.device_id)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0">
                                <X size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add device form (inline) */}
                      {voiceDevices.length > 0 ? (
                        <VoiceDeviceList
                          devices={voiceDevices}
                          liveCall={voiceCall}
                          sellerReady={sellerReady}
                          userId={profile?.id ?? ''}
                          ensureInvoice={ensureInvoice}
                          onAdded={(key, line) => { handleDeviceAdded(line); removeVoiceDevice(key) }}
                          onCancel={removeVoiceDevice}
                        />
                      ) : showAddDevice ? (
                        // read-only while talking
                        <div ref={deviceArea} className="scroll-mt-32">
                          <fieldset disabled={voiceLive} className="min-w-0">
                            <AddDeviceInlineForm
                              sellerReady={sellerReady}
                              userId={profile?.id ?? ''}
                              ensureInvoice={ensureInvoice}
                              onAdded={handleDeviceAdded}
                              onCancel={() => setShowAddDevice(false)}
                            />
                          </fieldset>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowAddDevice(true)}
                          className="w-full h-10 flex items-center justify-center gap-2 border-2 border-dashed border-blue-300 dark:border-blue-700 rounded-xl text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        >
                          <Plus size={16} />
                          إضافة جهاز جديد للفاتورة
                          <ChevronDown size={14} />
                        </button>
                      )}

                      {deviceLines.length === 0 && !showAddDevice && (
                        <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-1">
                          اضغط الزر بالأعلى لإضافة جهاز جديد مباشرةً
                        </p>
                      )}
                    </>
                  )}
                </div>

              {/* ── Products tab ── */}
              {tab === 'products' && (
                <div className="space-y-3 min-h-[200px]">

                  {/* Add new product inline */}
                  {showAddProduct ? (
                    <AddProductInlineForm
                      supplierId={sellerType === 'supplier' ? supplierId : ''}
                      userId={profile?.id ?? ''}
                      onAdded={handleProductAdded}
                      onCancel={() => setShowAddProduct(false)}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowAddProduct(true)}
                        className="w-full h-10 flex items-center justify-center gap-2 border-2 border-dashed border-green-300 dark:border-green-700 rounded-xl text-sm font-medium text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                      >
                        <Plus size={16} />
                        إضافة منتج جديد للكاتالوج والفاتورة
                        <ChevronDown size={14} />
                      </button>

                      {/* Search existing products */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input
                            value={productSearch}
                            onChange={e => setProductSearch(e.target.value)}
                            placeholder="بحث بالاسم أو الباركود..."
                            className="w-full h-9 pr-9 pl-3 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all"
                          />
                        </div>
                        <button type="button" onClick={() => setScanProduct(true)}
                          className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex-shrink-0"
                          title="مسح باركود المنتج بالكاميرا">
                          <ScanLine size={15} />
                        </button>
                      </div>

                      {/* Catalog list */}
                      <div className="max-h-44 overflow-y-auto space-y-1.5 border border-gray-100 dark:border-gray-800 rounded-xl p-2">
                        {products
                          .filter(p => p.is_active && !productLines.find(l => l.product_id === p.id))
                          .filter(p => !productSearch ||
                            p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                            (p.sku ?? '').toLowerCase().includes(productSearch.toLowerCase()) ||
                            (p.barcode ?? '').includes(productSearch))
                          .map(p => (
                            <button key={p.id} type="button"
                              onClick={() => { addProduct(p.id); setProductSearch('') }}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-right group">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 truncate">{p.name}</p>
                                <p className="text-xs text-gray-400 dark:text-gray-600">{p.category_name}{p.barcode ? ` · ${p.barcode}` : ''}</p>
                              </div>
                              <div className="text-left flex-shrink-0 mr-2">
                                <p className="text-sm font-bold text-blue-600 dark:text-blue-400">{fmt(p.cost_price)} ج</p>
                                <Plus size={14} className="mx-auto text-gray-300 group-hover:text-blue-500 mt-0.5" />
                              </div>
                            </button>
                          ))
                        }
                        {products.filter(p => p.is_active).length === 0 && (
                          <p className="text-sm text-gray-400 dark:text-gray-600 text-center py-3">لا توجد منتجات — اضغط الزر بالأعلى لإضافة جديد</p>
                        )}
                      </div>

                      {/* Selected product lines */}
                      {productLines.length === 0 ? (
                        <div className="py-4 text-center text-gray-400 dark:text-gray-600 text-sm">لم تتم إضافة منتجات بعد</div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {productLines.map(line => {
                            const product = products.find(p => p.id === line.product_id)
                            return (
                              <div key={line.product_id} className="flex flex-wrap items-end gap-x-3 gap-y-2 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
                                <div className="flex-1 min-w-[8rem] self-center">
                                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{product?.name}</p>
                                </div>
                                <label className="flex flex-col gap-0.5">
                                  <span className="text-[10px] text-gray-400 dark:text-gray-500">الكمية</span>
                                  <input type="number" min="1" value={line.quantity}
                                    onChange={e => updateProductLine(line.product_id, 'quantity', Number(e.target.value))}
                                    className="w-16 h-8 border border-gray-200 dark:border-gray-700 rounded-lg px-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-center focus:outline-none focus:border-blue-500" />
                                </label>
                                <label className="flex flex-col gap-0.5">
                                  <span className="text-[10px] text-gray-400 dark:text-gray-500">سعر الشراء</span>
                                  <input type="number" min="0" step="0.01" value={line.unit_price}
                                    onChange={e => updateProductLine(line.product_id, 'unit_price', Number(e.target.value))}
                                    className="w-24 h-8 border border-gray-200 dark:border-gray-700 rounded-lg px-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-center focus:outline-none focus:border-blue-500" />
                                </label>
                                <label className="flex flex-col gap-0.5">
                                  <span className="text-[10px] text-green-600 dark:text-green-400">سعر البيع</span>
                                  <input type="number" min="0" step="0.01" value={line.line_selling_price}
                                    onChange={e => updateProductLine(line.product_id, 'line_selling_price', Number(e.target.value))}
                                    className="w-24 h-8 border border-green-300 dark:border-green-700 rounded-lg px-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-center focus:outline-none focus:border-green-500" />
                                </label>
                                <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap w-20 text-left self-center">
                                  = {fmt(line.quantity * line.unit_price)} ج
                                </span>
                                <button type="button"
                                  onClick={() => {
                                    if (product) setLabelData({
                                      type: 'product',
                                      product_id: product.id,
                                      name: product.name,
                                      category: product.category_name,
                                      sku: product.sku ?? undefined,
                                      barcode: product.barcode ?? undefined,
                                      cost_price: line.unit_price,
                                      selling_price: product.selling_price,
                                      quantity: line.quantity,
                                      unit: product.unit ?? 'قطعة',
                                    })
                                  }}
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors flex-shrink-0"
                                  title="طباعة ليبل">
                                  🏷️
                                </button>
                                <button type="button" onClick={() => removeProductLine(line.product_id)}
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0">
                                  <X size={13} />
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

            </div>

            {/* Totals summary */}
            {(deviceLines.length > 0 || productLines.length > 0) && (
              <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl p-4 space-y-2">
                <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">ملخص الفاتورة</p>
                {[
                  ['أجهزة',      `${deviceLines.length} جهاز — ${fmt(deviceTotal)} ج`],
                  ['منتجات',     `${fmt(productTotal)} ج`],
                  ['الإجمالي',   `${fmt(grandTotal)} ج`],
                  ['بعد الخصم', `${fmt(afterDisc)} ج`],
                  ['المتبقي',    `${fmt(remaining)} ج`],
                ].map(([l, v]) => (
                  <div key={l} className="flex items-center justify-between">
                    <span className="text-xs text-blue-700 dark:text-blue-400">{l}</span>
                    <span className={cn('text-sm font-bold',
                      l === 'المتبقي' && remaining > 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-blue-900 dark:text-blue-100')}>{v}</span>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-2.5 text-sm text-red-700 dark:text-red-400 flex items-center gap-2">
                <AlertCircle size={14} /> {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-3 justify-end px-6 py-4 border-t border-gray-100 dark:border-gray-800">
            <button type="button" onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              إلغاء
            </button>
            <button type="submit" disabled={saving}
              className="h-9 px-5 text-sm font-semibold rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 flex items-center gap-2">
              {createMutation.isPending && !confirmMutation.isPending && <span className="w-4 h-4 border-2 border-gray-400/30 border-t-gray-500 rounded-full animate-spin" />}
              <FileText size={14} /> مسودة
            </button>
            <button type="button" onClick={e => void handleConfirmDirect(e)}
              disabled={saving}
              className="h-9 px-5 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 flex items-center gap-2">
              {confirmMutation.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              <CheckCircle size={14} /> تأكيد الشراء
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
      </div>
    </div>
  )
}
