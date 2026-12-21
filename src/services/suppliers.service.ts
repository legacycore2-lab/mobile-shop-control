import { suppliersRepository } from '@/repositories/suppliers.repository'
import type { Supplier } from '@/types/database'

export interface SupplierFormData {
  name: string
  phone: string
  address: string
  opening_balance: number
  notes: string
  is_active: boolean
  created_by: string
}

export interface SupplierStats {
  total: number
  active: number
  inactive: number
  totalBalance: number
}

const toLatinDigits = (text: string) =>
  text.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))

/** اسم ورقم الشخص بعد التنضيف، أو خطأ لو ناقصين */
function cleanIndividual(name: string, phone: string): { name: string; phone: string } {
  const cleanName  = name.trim().replace(/\s+/g, ' ')
  const cleanPhone = toLatinDigits(phone).replace(/[\s-]/g, '')
  if (!cleanName)                        throw new Error('اسم الشخص مطلوب')
  if (!cleanPhone)                       throw new Error('رقم تليفون الشخص مطلوب')
  if (!/^\+?\d{8,15}$/.test(cleanPhone)) throw new Error('رقم تليفون الشخص غير صحيح')
  return { name: cleanName, phone: cleanPhone }
}

export const suppliersService = {

  getAll: () => suppliersRepository.getAll(),

  getById: (id: string) => suppliersRepository.getById(id),

  getStats: async (): Promise<SupplierStats> => {
    const suppliers = (await suppliersRepository.getAll()).filter(s => !s.is_individual)
    return {
      total:        suppliers.length,
      active:       suppliers.filter(s => s.is_active).length,
      inactive:     suppliers.filter(s => !s.is_active).length,
      totalBalance: suppliers.reduce((sum, s) => sum + (s.opening_balance ?? 0), 0),
    }
  },

  create: async (form: SupplierFormData): Promise<Supplier> => {
    if (!form.name?.trim()) throw new Error('اسم المورد مطلوب')
    return suppliersRepository.create({
      name:             form.name.trim(),
      phone:            form.phone?.trim() || null,
      address:          form.address?.trim() || null,
      opening_balance:  Number(form.opening_balance) || 0,
      notes:            form.notes?.trim() || null,
      is_active:        form.is_active ?? true,
      is_individual:    false,
      created_by:       form.created_by,
    })
  },

  /** نفس الاسم والرقم يرجع نفس الشخص، فمشترياته كلها تفضل في حساب واحد */
  findOrCreateIndividual: async (form: { name: string; phone: string; created_by: string }): Promise<Supplier> => {
    const person = cleanIndividual(form.name, form.phone)
    return await suppliersRepository.findIndividual(person.name, person.phone)
      ?? suppliersRepository.create({
        ...person,
        address:         null,
        opening_balance: 0,
        notes:           null,
        is_active:       true,
        is_individual:   true,
        created_by:      form.created_by,
      })
  },

  update: async (id: string, form: Partial<SupplierFormData>): Promise<Supplier> => {
    if (form.name !== undefined && !form.name?.trim()) throw new Error('اسم المورد مطلوب')
    return suppliersRepository.update(id, {
      ...(form.name            !== undefined && { name: form.name.trim() }),
      ...(form.phone           !== undefined && { phone: form.phone?.trim() || null }),
      ...(form.address         !== undefined && { address: form.address?.trim() || null }),
      ...(form.opening_balance !== undefined && { opening_balance: Number(form.opening_balance) || 0 }),
      ...(form.notes           !== undefined && { notes: form.notes?.trim() || null }),
      ...(form.is_active       !== undefined && { is_active: form.is_active }),
    })
  },

  remove: (id: string) => suppliersRepository.remove(id),
}
