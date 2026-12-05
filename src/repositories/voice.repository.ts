// src/repositories/voice.repository.ts
import { supabase } from '@/lib/supabase'
import type { VoiceBrand, VoiceCatalog, VoicePass } from '@/lib/voice/types'

const ERRORS: Record<string, string> = {
  forbidden: 'حسابك مالوش صلاحية إضافة مشتريات',
  no_key:    'الصوت لسه مش متظبط: مفتاح GEMINI_API_KEY مش موجود على السيرفر',
  live_off:  'الصوت لسه مقفول: لازم سر VOICE_LIVE يبقى true على السيرفر',
  quota:     'خدمة الصوت وصلت للحد المسموح. جرّب بعد شوية',
  busy:      'خدمة الصوت مشغولة. جرّب تاني',
}

async function requestPass(fn: string, body: object, forbidden = ERRORS.forbidden): Promise<VoicePass> {
  const res = await supabase.functions.invoke<{ token?: string; model?: string }>(fn, { body })
  const { token, model } = res.data ?? {}
  if (!res.error && token && model) return { token, model, error: undefined }
  let code = ''
  try {
    const response = (res.error as { context?: Response } | null)?.context
    code = ((await response?.json()) as { error?: string } | undefined)?.error ?? ''
  } catch {
    code = ''
  }
  const error = code === 'forbidden' ? forbidden : ERRORS[code] ?? 'ما قدرتش أبدأ المكالمة، جرّب تاني'
  return { token: undefined, model: undefined, error }
}

export const voiceRepository = {
  /** Brands with their models: the model copies the names, the app turns them back into ids. */
  getBrands: async (): Promise<VoiceBrand[]> => {
    const { data, error } = await supabase
      .from('mobile_brands')
      .select('id, name, mobile_models ( id, name, brand_id )')
      .order('name')
    if (error) throw error
    return (data ?? []) as unknown as VoiceBrand[]
  },

  /** A one-use pass for a live call. */
  askPass: (today: string, context: VoiceCatalog, fallback: boolean) =>
    requestPass('voice-purchase', { today, context, fallback }),

  /** Same, for "ليا و عليا": no names or balances are sent with the request. */
  askDebtPass: (today: string, _context: null, fallback: boolean) =>
    requestPass('voice-debts', { today, fallback }, 'الإضافة بالصوت هنا للمالك والمدير بس'),
}
