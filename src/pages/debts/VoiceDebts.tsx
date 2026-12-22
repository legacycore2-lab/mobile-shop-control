// src/pages/debts/VoiceDebts.tsx
// Add debts by voice: the list fills while the person talks, and is saved only after review.
import { useState } from 'react'
import { Mic, PhoneOff } from 'lucide-react'
import { useVoiceCall, type VoiceSource } from '@/hooks/useVoiceCall'
import { useSaveDebt } from '@/hooks/useDebts'
import { voiceRepository } from '@/repositories/voice.repository'
import { cn } from '@/lib/cn'
import { todayKey } from '@/lib/dateKey'
import { friendlyDbError } from '@/lib/errors'
import type { HeardDebts, VoiceDebt } from '@/types/debts'
import { toVoiceDebts } from './voiceDebt'
import { VoiceDebtCard } from './VoiceDebtCard'

const SOURCE: VoiceSource<null> = { tool: 'set_debts', askPass: voiceRepository.askDebtPass }

interface Draft extends VoiceDebt { key: string }

export function VoiceDebts() {
  const save = useSaveDebt()
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [batch, setBatch] = useState(0)
  const [error, setError] = useState('')

  const call = useVoiceCall<HeardDebts, null>(heard => {
    const next = toVoiceDebts(heard).map((d, i) => ({ ...d, key: `${batch}-${i}` }))
    // each update replaces this call's cards only, so earlier unsaved ones stay
    setDrafts(old => [...old.filter(d => !d.key.startsWith(`${batch}-`)), ...next])
    return next.flatMap(d => d.missing.map(m => `${d.form.party_name || 'مديونية'}: ${m}`))
  }, () => setBatch(b => b + 1), setError, SOURCE)

  const calling = call.state !== 'off'
  const drop = (key: string) => setDrafts(old => old.filter(d => d.key !== key))

  function toggle() {
    if (calling) return call.stop()
    setError('')
    save.reset()
    void call.start(todayKey(), null)
  }

  function confirm(draft: Draft) {
    if (!draft.direction) return
    setError('')
    save.mutate({ direction: draft.direction, debt: null, form: draft.form }, {
      onSuccess: () => drop(draft.key),
      onError:   err => setError(friendlyDbError(err)),
    })
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={toggle}
        className={cn('flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white',
          calling ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-700 hover:bg-emerald-800')}>
        {calling ? <PhoneOff size={16} /> : <Mic size={16} />}
        {call.state === 'mic' ? 'بيفتح المايك...' : call.state === 'connecting' ? 'بيتصل...' : calling ? 'إنهاء المكالمة' : 'إضافة بالصوت'}
      </button>
      {call.state === 'mic' && (
        <p role="status" className="text-sm text-amber-700 dark:text-amber-300">
          لو المتصفح طلب إذن المايك، دوس «سماح» عشان نبدأ.
        </p>
      )}
      {call.state === 'on' && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
          سامعك.{call.heard && ` «${call.heard}»`}
        </p>
      )}
      {calling && call.reply && <p className="text-sm text-gray-700 dark:text-gray-300">{call.reply}</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {drafts.map(d => (
        <VoiceDebtCard key={d.key} draft={d} disabled={calling || save.isPending}
          onChange={next => setDrafts(old => old.map(x => x.key === d.key ? { ...x, ...next } : x))}
          onSave={() => confirm(d)} onRemove={() => drop(d.key)} />
      ))}
    </div>
  )
}
