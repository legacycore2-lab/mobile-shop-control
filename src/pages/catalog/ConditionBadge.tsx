// src/pages/catalog/ConditionBadge.tsx
// شارة حالة الجهاز (جديد / مستعمل / مجدد)
import { cn } from '@/lib/cn'
import { CONDITION_MAP } from '@/constants/statusMaps'

const STYLE: Record<string, string> = {
  new:         'bg-accent/15 text-accent',
  used:        'bg-accent-2/15 text-accent-2-ink',
  refurbished: 'bg-accent/15 text-accent',
}

export function ConditionBadge({ condition }: { condition: string }) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold', STYLE[condition] ?? STYLE['used'])}>
      {CONDITION_MAP[condition] ?? condition}
    </span>
  )
}
