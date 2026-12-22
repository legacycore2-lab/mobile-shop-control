// src/pages/reports/components/ReportNav.tsx
import { cn } from '@/lib/cn'
import { useNumberVisibility } from '@/hooks/usePermissions'
import { visibleGroups, groupOfTab } from '../reportGroups'
import type { Tab } from '../types'

interface Props { tab: Tab; onChange: (tab: Tab) => void }

export function ReportNav({ tab, onChange }: Props) {
  const groups = visibleGroups(useNumberVisibility())
  const active = groups.find(g => g.id === groupOfTab(tab).id) ?? groups[0]
  if (!active) return null

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-surface border border-line rounded-xl p-1.5">
        {groups.map(g => {
          const Icon = g.icon
          const on   = g.id === active.id
          return (
            <button key={g.id} onClick={() => onChange(g.tabs[0].value)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-lg py-2 px-2 transition-colors',
                on ? 'bg-accent text-on-accent' : 'text-muted hover:bg-surface-2',
              )}>
              <span className="flex items-center gap-1.5 text-sm font-bold"><Icon size={15} /> {g.label}</span>
              <span className={cn('text-[11px]', on ? 'text-on-accent/70' : 'text-muted')}>{g.tabs.length} تقارير</span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pb-1 sm:flex sm:flex-wrap">
        {active.tabs.map(({ value, label, icon: Icon }) => (
          <button key={value} onClick={() => onChange(value)}
            className={cn(
              'flex items-center justify-center gap-1.5 h-8 px-2 sm:px-3.5 text-xs rounded-full border whitespace-nowrap transition-colors',
              tab === value
                ? 'bg-accent/15 border-accent text-accent font-bold'
                : 'bg-surface border-line text-muted hover:border-line',
            )}>
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>
    </div>
  )
}
