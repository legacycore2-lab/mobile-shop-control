// src/components/shared/KpiBody.tsx
// محتوى كارت الإحصائيات: على الموبايل القيمة بتاخد عرض الكارت كله تحت العنوان والأيقونة، ومن sm الأيقونة جنبها
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { keepCurrency } from '@/lib/fmt'
import { FitText } from './FitText'

interface Props {
  label:      string
  value:      string | number
  sub?:       string
  icon:       React.ElementType
  /** ألوان مربع الأيقونة */
  iconBox:    string
  iconClass?: string
  children?:  ReactNode
}

export function KpiBody({ label, value, sub, icon: Icon, iconBox, iconClass, children }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 sm:gap-x-3 gap-y-1 items-start">
      <p className="text-xs text-gray-500 dark:text-gray-400 self-center sm:self-start">{label}</p>
      <div className={cn('w-8 h-8 sm:w-10 sm:h-10 sm:row-span-2 rounded-xl flex items-center justify-center flex-shrink-0', iconBox)}>
        <Icon size={18} className={iconClass} />
      </div>
      <div className="col-span-2 sm:col-span-1 min-w-0">
        <FitText className="font-bold text-gray-900 dark:text-white">{value}</FitText>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{keepCurrency(sub)}</p>}
        {children}
      </div>
    </div>
  )
}
