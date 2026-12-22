// src/components/ui/DateInput.tsx
// حقل تاريخ بيعرض يوم/شهر/سنة دايماً (الحقل الأصلي بيتبع لغة المتصفح وبيطلع mm/dd/yyyy)
// القيمة الداخلة والخارجة YYYY-MM-DD زي <input type="date"> بالظبط
import { useState } from 'react'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/cn'
import { formatDate, parseDateInput } from '@/lib/dateKey'

interface Props {
  value:         string
  onChange:      (value: string) => void
  className?:    string
  max?:          string
  required?:     boolean
  'aria-label'?: string
}

export function DateInput({ value, onChange, className, max, required, 'aria-label': ariaLabel = 'التاريخ' }: Props) {
  // النص اللي بيتكتب دلوقتي — null يعني اعرض القيمة المحفوظة
  const [draft, setDraft] = useState<string | null>(null)

  function commit(text: string) {
    setDraft(null)
    if (!text.trim()) { if (!required) onChange(''); return }
    const key = parseDateInput(text)
    if (key && (!max || key <= max)) onChange(key)
  }

  return (
    <span className="relative block">
      <input
        type="text" inputMode="numeric" dir="ltr" autoComplete="off"
        aria-label={ariaLabel} required={required} placeholder="يوم/شهر/سنة"
        value={draft ?? (value ? formatDate(value) : '')}
        onChange={e => setDraft(e.target.value)}
        onBlur={e => { if (draft !== null) commit(e.target.value) }}
        onKeyDown={e => { if (e.key === 'Enter' && draft !== null) commit(e.currentTarget.value) }}
        className={cn(className, 'text-right pl-7')}
      />
      <Calendar size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      {/* الحقل الأصلي شفاف: زرار التقويم على الكمبيوتر، والحقل كله على شاشات اللمس */}
      <input
        type="date" tabIndex={-1} aria-hidden="true" value={value} max={max}
        onChange={e => { if (e.target.value || !required) { setDraft(null); onChange(e.target.value) } }}
        onClick={e => { try { e.currentTarget.showPicker() } catch { /* المتصفح بيفتحه لوحده */ } }}
        className="absolute inset-y-0 left-0 w-8 pointer-coarse:w-full h-full opacity-0 cursor-pointer"
      />
    </span>
  )
}
