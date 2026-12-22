// src/lib/dateKey.ts
// تاريخ اليوم بصيغة YYYY-MM-DD بالتوقيت المحلي (مش UTC)

export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayKey(): string {
  return toDateKey(new Date())
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return toDateKey(new Date(y, m - 1, d + days))
}

// ── صيغة العرض الموحدة في النظام كله: يوم/شهر/سنة بأرقام غربية زي المبالغ ──────

/** YYYY-MM-DD بيتقري كتاريخ محلي (مش UTC) عشان اليوم ما يتغيرش */
function toLocalDate(value: string | Date): Date {
  if (value instanceof Date) return value
  const key = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return key ? new Date(Number(key[1]), Number(key[2]) - 1, Number(key[3])) : new Date(value)
}

/** 22/12/2026 */
export function formatDate(value: string | Date): string {
  const d = toLocalDate(value)
  if (isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

/** 22/12 — لمحاور الرسومات الضيقة */
export function formatDayMonth(value: string | Date): string {
  return formatDate(value).slice(0, 5)
}

/** الثلاثاء 22/12/2026 */
export function formatDateWithDay(value: string | Date): string {
  const d = toLocalDate(value)
  return `${d.toLocaleDateString('ar-EG', { weekday: 'long' })} ${formatDate(d)}`
}

/** 2:37 م */
export function formatClock(d: Date): string {
  const h24 = d.getHours()
  return `${h24 % 12 === 0 ? 12 : h24 % 12}:${String(d.getMinutes()).padStart(2, '0')} ${h24 < 12 ? 'ص' : 'م'}`
}

/** 22/12/2026 2:37 م */
export function formatDateTime(value: string | Date): string {
  const d = toLocalDate(value)
  return isNaN(d.getTime()) ? '—' : `${formatDate(d)} ${formatClock(d)}`
}

/** بيقرا يوم/شهر/سنة (أرقام عربية أو غربية) ويرجع YYYY-MM-DD، أو null لو مش تاريخ صحيح */
export function parseDateInput(text: string): string | null {
  const western = text.replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x0660))
  const m = /^\s*(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})\s*$/.exec(western)
  if (!m) return null
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(year, month - 1, day)
  return d.getMonth() === month - 1 && d.getDate() === day ? toDateKey(d) : null
}
