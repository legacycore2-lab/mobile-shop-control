// Voice button inside the new purchase invoice: talk, hang up, and the form below is filled to be checked.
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
  onHeard,
}: {
  catalog: Omit<VoiceCatalog, 'models'>
  today: string
  onHeard: (heard: HeardInvoice, brands: VoiceBrand[]) => void
}) {
  const [error, setError] = useState('')
  // loaded before the tap: an iPhone only opens the microphone if nothing is awaited first
  const brands = useQuery({ queryKey: ['voice-brands'], queryFn: voiceRepository.getBrands })
  const call = useVoiceCall(heard => onHeard(heard, brands.data ?? []), setError)
  const calling = call.state !== 'off'

  function toggle() {
    if (calling) return call.stop()
    if (!brands.data) return
    setError('')
    const models = brands.data.map(b => ({ brand: b.name, models: b.mobile_models.map(m => m.name) }))
    void call.start(today, { ...catalog, models })
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={toggle}
        disabled={!calling && !brands.data}
        className={cn(
          'w-full h-11 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50',
          calling ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700',
        )}
      >
        {calling ? <PhoneOff size={16} /> : <Mic size={16} />}
        {call.state === 'connecting' ? 'بيتصل...' : calling ? 'إنهاء المكالمة وملء الفاتورة' : 'تسجيل الفاتورة بالصوت'}
      </button>
      {call.state === 'on' && (
        <p role="status" className="text-sm text-blue-700 dark:text-blue-300">
          سامعك، اتكلم.{call.heard && ` «${call.heard}»`}
        </p>
      )}
      {calling && call.reply && <p className="text-sm text-gray-700 dark:text-gray-300">{call.reply}</p>}
      {brands.isError && <p className="text-sm text-red-600 dark:text-red-400">مقدرناش نحمّل القوايم، جرّب تاني</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}
