// The live call: the app talks to Google directly with a one-use token, so the real key never leaves here.
import { INSTRUCTIONS, INVOICE_SCHEMA } from './prompt.ts'

const inMinutes = (n: number) => new Date(Date.now() + n * 60_000).toISOString()

/** The older live model: kept as the way back when the newer one doesn't open a call. */
export const OLD_MODEL = 'gemini-3.1-flash-live-preview'
/** How long a silence ends the person's turn (Google's own default is about 800ms, and under 500 cuts sentences). */
const SILENCE_MS = 500

function tokenRequest(model: string, today: string, context: object) {
  const text = `${INSTRUCTIONS}\nالبيانات:\n${JSON.stringify({ today, ...context })}`
  // newer models call functions without waiting unless told to; the app answers them one at a time
  const behavior = model === OLD_MODEL ? {} : { behavior: 'BLOCKING' }
  return {
    uses: 1,
    expireTime: inMinutes(10),
    newSessionExpireTime: inMinutes(2),
    bidiGenerateContentSetup: {
      model: `models/${model}`,
      generationConfig: { responseModalities: ['AUDIO'] },
      systemInstruction: { parts: [{ text }] },
      tools: [
        {
          functionDeclarations: [
            { ...behavior, name: 'set_invoice', description: 'يملا فاتورة الشراء على الشاشة', parameters: INVOICE_SCHEMA },
          ],
        },
      ],
      realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: SILENCE_MS } },
      inputAudioTranscription: {},
    },
  }
}

export async function liveToken(model: string, key: string, today: string, context: object) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(tokenRequest(model, today, context)),
    signal: AbortSignal.timeout(15_000),
  }).catch((e) => {
    console.error('gemini live token', 'no answer', String(e))
    return null
  })
  if (!res) return { error: 'busy' as const }
  if (!res.ok) {
    console.error('gemini live token', model, res.status, (await res.text()).slice(0, 500))
    return { error: res.status === 429 ? ('quota' as const) : ('ai_failed' as const) }
  }
  const { name } = await res.json()
  return typeof name === 'string' ? { token: name, model } : { error: 'ai_failed' as const }
}
