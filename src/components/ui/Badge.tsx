import { cn } from '@/lib/cn'

type Variant = 'success' | 'danger' | 'warning' | 'info' | 'neutral'

interface Props {
  variant?: Variant
  children: React.ReactNode
  className?: string
  dot?: boolean
}

const variants: Record<Variant, string> = {
  success: 'bg-success/10 text-success border-success/30',
  danger:  'bg-danger/10   text-danger   border-danger/30',
  warning: 'bg-accent-2/10 text-accent-2-ink border-accent-2/30',
  info:    'bg-accent/10  text-accent  border-accent/30',
  neutral: 'bg-surface-2     text-muted  border-line',
}

const dots: Record<Variant, string> = {
  success: 'bg-success',
  danger:  'bg-danger',
  warning: 'bg-accent-2',
  info:    'bg-accent',
  neutral: 'bg-muted',
}

export function Badge({ variant = 'neutral', children, className, dot }: Props) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border',
      variants[variant],
      className,
    )}>
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', dots[variant])} />}
      {children}
    </span>
  )
}
