// src/lib/numberInputGuard.ts
// عجلة الماوس فوق خانة رقم مفتوحة بتنقص السعر قرش مع كل لفة (26,500 تبقى 26,499.81) من غير ما حد ياخد باله

export function guardNumberInputsFromWheel(): void {
  document.addEventListener('wheel', () => {
    const el = document.activeElement
    if (el instanceof HTMLInputElement && el.type === 'number') el.blur()
  }, { passive: true, capture: true })
}
