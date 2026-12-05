// src/pages/debts/printStatement.ts
import { fmtCurrency } from '@/lib/fmt'
import { formatDateKeyAr, todayKey } from '@/lib/dateKey'
import { esc } from '@/pages/daily-close/printDailyClose'
import type { DebtStatement } from '@/types/debtStatement'
import { balanceText, lineLabel } from './statementText'

export function printStatement(statement: DebtStatement): void {
  const rows = statement.lines.map(l => `
    <tr>
      <td>${l.date}</td>
      <td>${lineLabel(l)}</td>
      <td>${esc(l.notes || '—')}</td>
      <td>${fmtCurrency(l.amount)}</td>
      <td>${balanceText(l.balance)}</td>
    </tr>`).join('')

  const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>كشف حساب — ${esc(statement.party)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Cairo', Tahoma, Arial, sans-serif; }
    body { padding: 24px; font-size: 13px; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    h1 { font-size: 20px; color: #064e3b; }
    header { border-bottom: 3px solid #064e3b; padding-bottom: 10px; margin-bottom: 16px; }
    .summary { display: flex; gap: 10px; margin-bottom: 16px; }
    .summary div { flex: 1; border: 1px solid #d1d5db; border-radius: 8px; padding: 8px 12px; }
    .summary b { display: block; font-size: 16px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: right; }
    th { background: #ecfdf5; }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  <header>
    <h1>كشف حساب — ${esc(statement.party)}</h1>
    <p>تاريخ الطباعة: ${formatDateKeyAr(todayKey())}</p>
  </header>
  <div class="summary">
    <div>المتبقي ليا<b>${fmtCurrency(statement.receivable)}</b></div>
    <div>المتبقي عليا<b>${fmtCurrency(statement.payable)}</b></div>
    <div>الصافي<b>${balanceText(statement.net)}</b></div>
  </div>
  <table>
    <thead><tr><th>التاريخ</th><th>الحركة</th><th>البيان</th><th>المبلغ</th><th>الرصيد</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <script>document.fonts.ready.then(() => window.print())</script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (win) { win.document.write(html); win.document.close() }
}
