// src/pages/stock-reconcile/DeviceTable.tsx
import { ShoppingCart } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DEVICE_STATUS_MAP } from '@/constants/statusMaps'
import { fmt } from '@/lib/fmt'
import type { ReconcileDevice } from '@/types/stockReconcile'

interface Props {
  devices:    ReconcileDevice[]
  showStatus?: boolean
  showCost:   boolean
  onSell?:    (device: ReconcileDevice) => void   // لو موجود بيظهر زرار «بيع» لكل جهاز
}

export function DeviceTable({ devices, showStatus = false, showCost, onSell }: Props) {
  const heads = [
    '#', 'الجهاز', 'IMEI 1', 'IMEI 2', 'تخزين', 'لون',
    ...(showStatus ? ['الحالة في النظام'] : []),
    ...(showCost ? ['سعر الشراء'] : []),
    'سعر البيع', 'تاريخ الشراء',
    ...(onSell ? [''] : []),
  ]

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-2 border-y border-line">
            {heads.map(h => (
              <th key={h} className="px-3 py-2.5 text-right text-xs font-bold text-muted whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {devices.map((d, i) => {
            const st = DEVICE_STATUS_MAP[d.status]
            return (
              <tr key={d.id}>
                <td className="px-3 py-2.5 text-xs text-muted">{i + 1}</td>
                <td className="px-3 py-2.5 font-semibold text-fg whitespace-nowrap">{d.brand_name} {d.model_name}</td>
                <td className="px-3 py-2.5 font-mono text-xs text-muted whitespace-nowrap">{d.imei1}</td>
                <td className="px-3 py-2.5 font-mono text-xs text-muted whitespace-nowrap">{d.imei2 || '—'}</td>
                <td className="px-3 py-2.5 text-muted whitespace-nowrap">{d.storage || '—'}</td>
                <td className="px-3 py-2.5 text-muted whitespace-nowrap">{d.color || '—'}</td>
                {showStatus && (
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Badge variant={st.variant} dot>{st.label}</Badge>
                  </td>
                )}
                {showCost && <td className="px-3 py-2.5 font-semibold text-danger whitespace-nowrap">{fmt(d.cost_price)} ج</td>}
                <td className="px-3 py-2.5 font-semibold text-success whitespace-nowrap">
                  {d.selling_price == null ? '—' : `${fmt(d.selling_price)} ج`}
                </td>
                <td className="px-3 py-2.5 text-xs text-muted whitespace-nowrap">{d.purchase_date}</td>
                {onSell && (
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Button size="sm" variant="primary" icon={<ShoppingCart size={14} />} onClick={() => onSell(d)}>بيع</Button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
