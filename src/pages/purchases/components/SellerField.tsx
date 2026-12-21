// Who the shop is buying from: a regular supplier, or an ordinary person (name + phone).
import type { ReactNode } from 'react'
import { Truck, User } from 'lucide-react'
import { cn } from '@/lib/cn'

export type SellerType = 'supplier' | 'person'
export interface PersonSeller { name: string; phone: string }

const TYPES = [['supplier', 'مورد', Truck], ['person', 'شخص عادي', User]] as const

export function SellerField({ type, onTypeChange, person, onPersonChange, locked, inputCls, labelCls, children }: {
  type: SellerType
  onTypeChange: (type: SellerType) => void
  person: PersonSeller
  onPersonChange: (person: PersonSeller) => void
  /** a draft with devices already belongs to this seller */
  locked: boolean
  inputCls: string
  labelCls: string
  /** the supplier picker */
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:col-span-2">
      <div role="group" aria-label="الشراء من" className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
        {TYPES.map(([value, label, Icon]) => (
          <button key={value} type="button" aria-pressed={type === value}
            disabled={locked && type !== value} onClick={() => onTypeChange(value)}
            className={cn('flex-1 flex items-center justify-center gap-2 h-8 text-sm font-medium rounded-md transition-all disabled:opacity-40',
              type === value
                ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300')}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {type === 'supplier' ? children : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="seller-name" className={labelCls}>اسم الشخص <span className="text-red-500">*</span></label>
            <input id="seller-name" value={person.name} required disabled={locked}
              onChange={e => onPersonChange({ ...person, name: e.target.value })}
              placeholder="الاسم" className={inputCls + ' disabled:opacity-60'} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="seller-phone" className={labelCls}>رقم التليفون <span className="text-red-500">*</span></label>
            <input id="seller-phone" type="tel" value={person.phone} required disabled={locked} dir="ltr"
              onChange={e => onPersonChange({ ...person, phone: e.target.value })}
              placeholder="01XXXXXXXXX" className={inputCls + ' text-right disabled:opacity-60'} />
          </div>
        </div>
      )}
    </div>
  )
}
