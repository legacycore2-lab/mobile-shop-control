// src/lib/fmt.ts
// Safe number formatter — handles string|number input from Supabase numeric columns

/**
 * Formats a number with thousands separator.
 * Uses Western digits for maximum cross-browser/font compatibility.
 * Always treats null/undefined/NaN as 0.
 */
export function fmt(value: number | string | null | undefined): string {
  const num = Number(value ?? 0)
  const safe = isNaN(num) ? 0 : num
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

/** مبلغ مقرّب لأقرب جنيه — لكروت إجمالي قيمة المخزون بس، التفاصيل بتفضل بالقروش */
export function fmtWhole(value: number | string | null | undefined): string {
  return fmt(Math.round(Number(value ?? 0)))
}

/**
 * Format as currency with ج suffix (مسافة غير قابلة للكسر عشان «ج» ما تنزلش سطر لوحدها)
 */
export function fmtCurrency(value: number | string | null | undefined): string {
  return `${fmt(value)}\u00A0ج`
}

/** بيلزق «ج» في المبلغ اللي قبلها عشان ما تنزلش سطر لوحدها */
export function keepCurrency(text: string): string {
  return text.replace(/(\d) ج(?![\u0600-\u06FF])/g, '$1\u00A0ج')
}

/**
 * سعر بالأرقام العربية (للواجهة العامة للكتالوج): ٣٤,٩٩٩ ج.م
 */
export function fmtPriceAr(value: number | string | null | undefined): string {
  const num = Number(value ?? 0)
  const safe = isNaN(num) ? 0 : num
  const digits = safe.toLocaleString('ar-EG', { maximumFractionDigits: 0 }).replace(/٬/g, ',')
  return `${digits} ج.م`
}
