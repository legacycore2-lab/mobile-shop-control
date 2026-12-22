// src/components/shared/FitText.tsx
// رقم/مبلغ في سطر واحد: الخط بيصغر على قد عرض المكان بدل ما الرقم يتقص أو علامة «ج» تنزل سطر لوحدها
import { cn } from '@/lib/cn'

/** متوسط عرض الحرف بالنسبة لحجم الخط (Bold) — أوسع شوية من الفعلي للأمان */
const CHAR_EM = 0.62

interface Props {
  children:   string | number
  /** أقصى حجم خط بالـ rem — بيظهر بيه طالما المكان سامح */
  maxRem?:    number
  className?: string
}

export function FitText({ children, maxRem = 1.5, className }: Props) {
  const text = String(children)
  const cqi  = 100 / (Math.max(text.length, 1) * CHAR_EM)
  return (
    <span className="block w-full [container-type:inline-size]">
      <span className={cn('block whitespace-nowrap leading-tight', className)}
        style={{ fontSize: `min(${maxRem}rem, ${cqi.toFixed(2)}cqi)` }}>
        {text}
      </span>
    </span>
  )
}
