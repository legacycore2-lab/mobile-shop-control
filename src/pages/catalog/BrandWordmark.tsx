// src/pages/catalog/BrandWordmark.tsx
// شعار اسم المحل: خط كوفي + تدرّج ذهبي + سطر لاتيني متباعد
import { Store } from 'lucide-react'
import { cn } from '@/lib/cn'

const GOLD = 'bg-gradient-to-b from-accent-2 via-accent-2 to-accent-2 bg-clip-text text-transparent'

export function BrandWordmark({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark'
  return (
    <div className="flex items-center gap-3">
      <div className={cn(
        'w-11 h-11 rounded-xl flex items-center justify-center border',
        dark ? 'bg-on-accent/10 dark:bg-fg/5 border-accent-2' : 'bg-accent dark:bg-surface border-accent-2',
      )}>
        <Store size={20} className="text-accent-2" />
      </div>
      <div className="leading-none">
        <p
          className={cn('text-[26px] font-bold pb-1', GOLD)}
          style={{ fontFamily: "'Reem Kufi', 'Cairo', sans-serif" }}
        >
          الشافعي ستور
        </p>
        <p
          dir="ltr"
          className={cn(
            'text-[9px] font-semibold tracking-[0.42em] uppercase',
            dark ? 'text-on-accent/70 dark:text-muted' : 'text-muted',
          )}
        >
          Al-Shafei Store
        </p>
      </div>
    </div>
  )
}
