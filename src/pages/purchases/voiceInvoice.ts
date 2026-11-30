// src/pages/purchases/voiceInvoice.ts
// Turns what was heard into form values. Only exact names from the shop's own lists are accepted.
import type { HeardDevice, HeardProduct } from '@/lib/voice/types'

export const STORAGES = ['16GB', '32GB', '64GB', '128GB', '256GB', '512GB', '1TB']
const CONDITIONS = ['new', 'used', 'refurbished']

export interface VoiceDevice {
  key:   string
  /** shown while it waits for its IMEI */
  title: string
  /** fields that were not said, by their Arabic names */
  missing: string[]
  /** said, but not in the shop's list: added only after the person confirms */
  newModel?: { brand: string; model: string }
  form:  Partial<Record<
    'brand_id' | 'model_id' | 'storage' | 'color' | 'condition' | 'battery_health' |
    'cost_price' | 'selling_price' | 'warranty_months', string>>
}

type Named = { id: string; name: string }
// «iphone13» and «iPhone 13» are one name
const plain = (s: string) => s.replace(/\s/g, '').toLowerCase()
const same = (a: string, b: string) => plain(a) === plain(b)
export const findByName = <T extends { name: string }>(list: T[], name?: string) =>
  name ? list.find(x => same(x.name, name)) : undefined

/** A positive amount as the text an input holds; anything else is left for the person to type. */
export const amount = (v?: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? String(v) : '')

const DEVICE_FIELDS = {
  brand_id: 'الماركة', model_id: 'الموديل', storage: 'التخزين', color: 'اللون', condition: 'الحالة',
  battery_health: 'البطارية', cost_price: 'سعر الشراء', selling_price: 'سعر البيع', warranty_months: 'الضمان',
}

export function toVoiceDevice(
  heard: HeardDevice,
  brands: Named[],
  models: (Named & { brand_id: string })[],
  key: string,
): VoiceDevice {
  const brand = findByName(brands, heard.brand)
  const model = findByName(models.filter(m => m.brand_id === brand?.id), heard.model)
  const storage = STORAGES.find(s => same(s, (heard.storage ?? '').replace(/\s/g, ''))) ?? ''
  const battery = Number(heard.battery)
  const values = {
    brand_id:        brand?.id ?? '',
    model_id:        model?.id ?? '',
    storage,
    color:           heard.color?.trim() ?? '',
    condition:       CONDITIONS.includes(heard.condition ?? '') ? heard.condition! : '',
    battery_health:  battery > 0 && battery <= 100 ? String(battery) : '',
    cost_price:      amount(heard.cost),
    selling_price:   amount(heard.selling),
    warranty_months: amount(heard.warranty),
  }
  const brandName = brand?.name ?? heard.brand?.trim()
  const newModel = !model && brandName && heard.model?.trim()
    ? { brand: brandName, model: heard.model.trim() }
    : undefined
  const missing = (Object.keys(DEVICE_FIELDS) as (keyof typeof DEVICE_FIELDS)[])
    .filter(field => !values[field])
    // a new phone has no battery reading, and «من غير ضمان» is an answer
    .filter(field => !(field === 'battery_health' && values.condition === 'new'))
    .filter(field => !(field === 'warranty_months' && heard.warranty === 0))
    // an unlisted name was said: it waits for the confirm button, not for another question
    .filter(field => !(newModel && (field === 'brand_id' || field === 'model_id')))
    .map(field => DEVICE_FIELDS[field])
  return {
    key,
    missing,
    newModel,
    title: [heard.brand, heard.model, heard.storage, heard.color].filter(Boolean).join(' ') || 'جهاز',
    // empty values are dropped so the form keeps its own defaults
    form: Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '')),
  }
}

type Product = Named & { cost_price: number; selling_price: number }
type Line = { product_id: string; quantity: number; unit_price: number; line_selling_price: number }

/** Adds the heard products to the invoice lines; names not in the shop's list are returned to be shown. */
export function addHeardProducts(lines: Line[], heard: HeardProduct[], products: Product[]) {
  const next = [...lines]
  const unknown: string[] = []
  for (const h of heard) {
    const product = findByName(products, h.name)
    if (!product) {
      unknown.push(h.name || 'منتج بدون اسم')
      continue
    }
    const quantity = Math.max(1, Math.round(Number(h.quantity) || 1))
    const at = next.findIndex(l => l.product_id === product.id)
    const old = next[at]
    const line = {
      product_id:         product.id,
      quantity:           (old?.quantity ?? 0) + quantity,
      unit_price:         Number(amount(h.unit_price)) || old?.unit_price || product.cost_price,
      line_selling_price: Number(amount(h.selling_price)) || old?.line_selling_price || product.selling_price,
    }
    if (old) next[at] = line
    else next.push(line)
  }
  return { lines: next, unknown }
}

/** What was not said about each heard product. */
export const missingProductFields = (heard: HeardProduct[]) =>
  heard.flatMap(h => {
    const missing = [
      !h.name?.trim() && 'اسم المنتج',
      !amount(h.quantity) && 'الكمية',
      !amount(h.unit_price) && 'سعر الشراء',
      !amount(h.selling_price) && 'سعر البيع',
    ].filter(Boolean)
    return missing.length ? [`المنتج «${h.name || 'بدون اسم'}» ما اتقالش: ${missing.join('، ')}`] : []
  })

