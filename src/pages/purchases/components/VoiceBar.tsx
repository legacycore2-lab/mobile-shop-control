// Voice button inside the new purchase invoice: the form below fills while the person talks.
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Mic, PhoneOff } from 'lucide-react'
import { useVoiceCall } from '@/hooks/useVoiceCall'
import { voiceRepository } from '@/repositories/voice.repository'
import { cn } from '@/lib/cn'
import type { HeardInvoice, VoiceBrand, VoiceCatalog } from '@/lib/voice/types'

export function VoiceBar({
  catalog,
  today,
  onStart,
  onHeard,
  onEnd,
}: {
  catalog: Omit<VoiceCatalog, 'models'>
  today: string
  onStart: () => void
  /** returns what is still missing */
  onHeard: (heard: HeardInvoice, brands: VoiceBrand[]) => string[]
  onEnd: () => void
}) {
  const [error, setError] = useState('')
  // loaded before the tap: an iPhone only opens the microphone if nothing is awaited first
  const brands = useQuery({ queryKey: ['voice-brands'], queryFn: voiceRepository.getBrands })
  const call = useVoiceCall(heard => onHeard(heard, brands.data ?? []), onEnd, setError)
  const calling = call.state !== 'off'

  function toggle() {
    if (calling) return call.stop()
    if (!brands.data) return
    setError('')
    onStart()
    const models = brands.data.map(b => ({ brand: b.name, models: b.mobile_models.map(m => m.name) }))
    void call.start(today, { ...catalog, models })
  }

  return (
    // stays on screen during the call while the form below scrolls
    <div className={cn('space-y-2', calling && 'sticky -top-5 z-10 bg-surface py-2')}>
      <button
        type="button"
        onClick={toggle}
        disabled={!calling && !brands.data}
        className={cn(
          'w-full h-11 rounded-xl text-sm font-bold text-on-accent flex items-center justify-center gap-2 transition-colors disabled:opacity-50',
          calling ? 'bg-danger hover:bg-danger/90' : 'bg-accent hover:bg-accent/90',
        )}
      >
        {calling ? <PhoneOff size={16} /> : <Mic size={16} />}
        {call.state === 'mic' ? 'بيفتح المايك...' : call.state === 'connecting' ? 'بيتصل...' : calling ? 'إنهاء المكالمة' : 'تسجيل الفاتورة بالصوت'}
      </button>
      {call.state === 'mic' && (
        <p role="status" className="text-sm text-accent-2-ink">
          لو المتصفح طلب إذن المايك، دوس «سماح» عشان نبدأ.
        </p>
      )}
      {call.state === 'on' && (
        <p role="status" className="text-sm text-accent">
          سامعك، والفاتورة بتتملي قدامك.{call.heard && ` «${call.heard}»`}
        </p>
      )}
      {calling && call.reply && <p className="text-sm text-fg">{call.reply}</p>}
      {brands.isError && <p className="text-sm text-danger">مقدرناش نحمّل القوايم، جرّب تاني</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  )
}
