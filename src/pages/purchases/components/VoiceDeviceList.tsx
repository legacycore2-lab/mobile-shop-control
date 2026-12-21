// The devices heard by voice, one card under the other, with one button that adds them all.
import { useEffect, useRef, useState } from 'react'
import { CheckCheck } from 'lucide-react'
import { AddDeviceInlineForm, type DeviceCheck, type DeviceFormHandle, type DraftInvoice } from './DeviceInlineForm'
import type { VoiceDevice } from '../voiceInvoice'
import type { InvoiceDeviceLine } from '@/repositories/purchases.repository'

/** What stops «save all», card by card. */
function blockers(devices: VoiceDevice[], checks: Record<string, DeviceCheck>) {
  const imeis = devices.flatMap(d => checks[d.key]?.imeis ?? [])
  return devices.flatMap((d, i) => {
    const check = checks[d.key]
    if (!check) return []
    const problems = [...check.missing]
    if (check.imeis.some(x => imeis.indexOf(x) !== imeis.lastIndexOf(x))) problems.push('IMEI متكرر')
    return problems.length ? [`جهاز ${i + 1}: ناقص أو غلط ${problems.join('، ')}`] : []
  })
}

export function VoiceDeviceList({
  devices,
  liveCall,
  sellerReady,
  userId,
  ensureInvoice,
  onAdded,
  onCancel,
}: {
  devices: VoiceDevice[]
  /** the call running now: its cards are read-only until it ends */
  liveCall: number | null
  sellerReady: boolean
  userId: string
  ensureInvoice: () => Promise<DraftInvoice>
  onAdded: (key: string, line: InvoiceDeviceLine & { label: string }) => void
  onCancel: (key: string) => void
}) {
  const handles = useRef(new Map<string, DeviceFormHandle>())
  const newest  = useRef<HTMLDivElement>(null)
  const [checks, setChecks] = useState<Record<string, DeviceCheck>>({})
  const [saving, setSaving] = useState(false)
  const live = liveCall !== null

  useEffect(() => {
    if (live) newest.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [live, devices.length])

  // ready for the scanner as soon as the call ends
  useEffect(() => {
    if (!live) handles.current.get(devices[0]?.key ?? '')?.focus()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live])

  const problems = blockers(devices, checks)

  async function saveAll() {
    setSaving(true)
    try {
      // one after the other: they all go into the same draft invoice
      for (const key of devices.map(d => d.key)) {
        if (!(await handles.current.get(key)?.add())) break
      }
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-3">
      {devices.map((device, i) => (
        <div key={device.key} ref={i === devices.length - 1 ? newest : undefined} className="scroll-mt-32">
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">
            جهاز {i + 1}: <bdi>{device.title}</bdi>
          </p>
          <fieldset disabled={saving || (live && device.key.startsWith(`${liveCall}-`))} className="min-w-0">
            <AddDeviceInlineForm
              handle={h => {
                if (h) handles.current.set(device.key, h)
                else handles.current.delete(device.key)
              }}
              onCheck={check => setChecks(prev => ({ ...prev, [device.key]: check }))}
              initial={device.form}
              newModel={device.newModel}
              notSaid={device.missing}
              autoFocus={false}
              sellerReady={sellerReady}
              userId={userId}
              ensureInvoice={ensureInvoice}
              onAdded={line => onAdded(device.key, line)}
              onCancel={() => onCancel(device.key)}
            />
          </fieldset>
        </div>
      ))}

      {!live && devices.length > 1 && (
        <div className="space-y-2">
          {(!sellerReady || problems.length > 0) && (
            <div role="status" className="text-sm text-amber-700 dark:text-amber-400">
              <p className="font-semibold">عشان تحفظ الكل، كمّل الأول:</p>
              {!sellerReady && <p>حدد المورد أو الشخص</p>}
              {problems.map(p => <p key={p}>{p}</p>)}
            </div>
          )}
          <button type="button" onClick={() => void saveAll()}
            disabled={saving || !sellerReady || problems.length > 0}
            className="w-full h-11 rounded-xl text-sm font-bold text-white bg-green-600 hover:bg-green-700 flex items-center justify-center gap-2 transition-colors disabled:opacity-50">
            {saving
              ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <CheckCheck size={16} />}
            حفظ الكل ({devices.length})
          </button>
        </div>
      )}
    </div>
  )
}
