// src/components/shared/StatCard.tsx
import { KpiBody } from '@/components/shared/KpiBody'
import { cn } from '@/lib/cn'

// ── Color presets (used by Purchases, POS) ────────────────────────────────────

export type StatCardColor =
  | 'blue' | 'green' | 'amber' | 'red'
  | 'purple' | 'teal' | 'gray' | 'indigo'

const COLOR_MAP: Record<StatCardColor, { bg: string; icon: string }> = {
  blue:   { bg: 'bg-accent/10',   icon: 'text-accent'   },
  green:  { bg: 'bg-success/10',  icon: 'text-success'  },
  amber:  { bg: 'bg-accent-2/10',  icon: 'text-accent-2-ink'  },
  red:    { bg: 'bg-danger/10',    icon: 'text-danger'    },
  purple: { bg: 'bg-accent/10', icon: 'text-accent' },
  teal:   { bg: 'bg-accent/10',   icon: 'text-accent'   },
  gray:   { bg: 'bg-surface-2',      icon: 'text-muted'   },
  indigo: { bg: 'bg-accent/10', icon: 'text-accent' },
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface StatCardProps {
  label:    string
  value:    string | number
  sub?:     string
  icon:     React.ElementType
  onClick?: () => void

  // Option A: use a named color preset
  color?: StatCardColor

  // Option B: pass raw Tailwind classes directly
  bgClass?:    string
  colorClass?: string
}

// ── Component ─────────────────────────────────────────────────────────────────

export function StatCard({
  label, value, sub, icon, onClick,
  color, bgClass, colorClass,
}: StatCardProps) {
  const resolved = color
    ? COLOR_MAP[color]
    : { bg: bgClass ?? '', icon: colorClass ?? '' }

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-surface border border-line rounded-xl p-4',
        onClick && 'cursor-pointer hover:shadow-md hover:border-line transition-all',
      )}
    >
      <KpiBody label={label} value={value} sub={sub} icon={icon} iconBox={resolved.bg} iconClass={resolved.icon} />
    </div>
  )
}
