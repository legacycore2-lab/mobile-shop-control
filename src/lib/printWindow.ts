// src/lib/printWindow.ts
// فتح نافذة الطباعة / حفظ PDF — ولو المتصفح منعها بنقول للمستخدم بدل ما الزرار يبان إنه مش شغال

const BLOCKED = 'المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة (Pop-ups) للموقع ده وجرّب تاني.'

/** لازم تتنادى جوه الضغطة نفسها قبل أي await، وإلا المتصفح بيمنعها */
export function openPrintWindow(): Window | null {
  const win = window.open('', '_blank')
  if (!win) window.alert(BLOCKED)
  return win
}

export function writePrintWindow(win: Window | null, html: string): void {
  if (!win || win.closed) return
  win.document.open()
  win.document.write(html)
  win.document.close()
}

export function printHtml(html: string): void {
  writePrintWindow(openPrintWindow(), html)
}
