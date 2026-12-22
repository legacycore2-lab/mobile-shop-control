// src/hooks/useVoiceCall.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { openAudio } from '@/lib/voice/liveAudio'
import { voiceRepository } from '@/repositories/voice.repository'
import type { HeardInvoice, VoiceCatalog, VoicePass } from '@/lib/voice/types'

const ADDRESS =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained'
/** A forgotten call would eat the free quota. */
const MAX_CALL_MS = 5 * 60_000
const CONNECT_MS = 20_000
/** الإذن ممكن يفضل معلّق من غير رد — من غير حد أقصى الزرار بيفضل واقف */
const MIC_MS = 30_000

type Message = {
  setupComplete?: unknown
  serverContent?: {
    modelTurn?: { parts?: { inlineData?: { data?: string } }[] }
    inputTranscription?: { text?: string }
    interrupted?: boolean
    turnComplete?: boolean
  }
  toolCall?: { functionCalls?: { id: string; name: string; args?: unknown }[] }
}

/** mic: مستنيين المستخدم يوافق على إذن المايك */
export type CallState = 'off' | 'mic' | 'connecting' | 'on'

/** What a call fills: the model's function name and where its one-use pass comes from. */
export interface VoiceSource<C> {
  tool:    string
  askPass: (today: string, context: C, fallback: boolean) => Promise<VoicePass>
}

const PURCHASE: VoiceSource<VoiceCatalog> = { tool: 'set_invoice', askPass: voiceRepository.askPass }

/** A live spoken conversation that fills a form. It never saves anything. */
export function useVoiceCall<T extends { reply?: string } = HeardInvoice, C = VoiceCatalog>(
  /** called every time the model sends the form, while the person is still talking */
  /** returns what is still missing, which goes back to the model */
  onInvoice: (heard: T) => string[],
  /** called once when the call ends */
  onEnd: () => void,
  onFail: (message: string) => void,
  source: VoiceSource<C> = PURCHASE as unknown as VoiceSource<C>,
) {
  const [state, setState] = useState<CallState>('off')
  const [heard, setHeard] = useState('')
  const [reply, setReply] = useState('')
  const hangUp = useRef<(() => void) | null>(null)
  const handlers = useRef({ onInvoice, onEnd, onFail })
  const sourceRef = useRef(source)
  useEffect(() => {
    handlers.current = { onInvoice, onEnd, onFail }
    sourceRef.current = source
  })

  const stop = useCallback(() => hangUp.current?.(), [])

  const start = useCallback(async (today: string, data: C) => {
    const { tool, askPass } = sourceRef.current
    if (hangUp.current) return
    let over = false
    let socket: WebSocket | null = null
    let audio: Awaited<ReturnType<typeof openAudio>> | null = null
    const timers: ReturnType<typeof setTimeout>[] = []
    const watch = setInterval(() => {
      audio?.check()
      if (audio?.isDead())
        end(
          `المايك مش بيطلّع صوت. اقفل أي مكالمة أو تطبيق بيستخدم المايك، واقفل التطبيق وافتحه تاني (${audio.describe()})`,
        )
    }, 500)
    const end = (message?: string) => {
      if (over) return
      over = true
      hangUp.current = null
      timers.forEach(clearTimeout)
      clearInterval(watch)
      socket?.close()
      audio?.close()
      setState('off')
      handlers.current.onEnd()
      if (message) handlers.current.onFail(message)
    }
    hangUp.current = () => end()
    setState('mic')
    setHeard('')
    setReply('')
    // the microphone and the pass are fetched together: the call starts as soon as the slower of the two is done
    const opening = openAudio().then(
      (opened) => (over ? opened.close() : (audio = opened), true),
      () => false,
    )
    const asking = askPass(today, data, false)
    const unanswered = setTimeout(() => end('المتصفح مستني إذن المايك ومفيش رد. دوس على علامة القفل جنب عنوان الموقع واسمح بالمايك، وجرّب تاني'), MIC_MS)
    timers.push(unanswered)
    const opened = await opening
    clearTimeout(unanswered)
    if (over) return
    if (!opened) return end('مقدرتش أفتح المايك. اسمح للتطبيق يستخدمه من إعدادات المتصفح')
    setState('connecting')
    const first = await asking
    if (over) return
    // a new sentence replaces the one shown, once the model finished answering the old one
    let fresh = true

    const connect = (session: typeof first, mayFallBack: boolean) => {
      if (!session.token) return end(session.error)
      const ws = new WebSocket(`${ADDRESS}?access_token=${encodeURIComponent(session.token)}`)
      socket = ws
      ws.binaryType = 'arraybuffer'
      const send = (message: unknown) => {
        if (ws.readyState !== WebSocket.OPEN) return false
        ws.send(JSON.stringify(message))
        return true
      }
      let ready = false
      /** The call never opened: try the older model once, then give up. */
      const failed = async (message: string) => {
        clearTimeout(waiting)
        ws.onclose = ws.onmessage = null
        ws.close()
        if (!mayFallBack) return end(message)
        const again = await askPass(today, data, true)
        if (!over) connect(again, false)
      }
      const waiting = setTimeout(() => void failed('المكالمة ما بدأتش، جرّب تاني'), CONNECT_MS)
      timers.push(waiting)

      ws.onopen = () => send({ setup: { model: `models/${session.model}` } })
      ws.onclose = (e) => {
        const message = `المكالمة اتقطعت (${e.code}${e.reason ? `: ${e.reason}` : ''})`
        if (ready) end(message)
        else if (!over) void failed(message)
      }
      ws.onmessage = (e: MessageEvent<ArrayBuffer | string>) => {
        const m = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)) as Message
        if (m.setupComplete) {
          ready = true
          clearTimeout(waiting)
          timers.push(setTimeout(() => end('المكالمة وصلت 5 دقايق وقفلت. ابدأ واحدة جديدة'), MAX_CALL_MS))
          audio
            ?.listen(data => {
              send({ realtimeInput: { audio: { data, mimeType: 'audio/pcm;rate=16000' } } })
            })
            .then(
              () => !over && setState('on'),
              () => end('المايك ما اشتغلش، جرّب تاني'),
            )
        }
        const content = m.serverContent
        if (content?.interrupted) audio?.hush()
        content?.modelTurn?.parts?.forEach((p) => p.inlineData?.data && audio?.play(p.inlineData.data))
        const text = content?.inputTranscription?.text
        if (text) {
          const restart = fresh
          fresh = false
          setHeard((before) => (restart ? text : before + text))
        }
        if (content?.turnComplete) fresh = true
        for (const call of m.toolCall?.functionCalls ?? []) {
          const ok = call.name === tool && Boolean(call.args)
          let missing: string[] = []
          if (ok) {
            const args = call.args as T
            missing = handlers.current.onInvoice(args)
            setReply(String(args.reply ?? ''))
          }
          send({
            toolResponse: {
              functionResponses: [{ id: call.id, name: call.name, response: { output: ok ? 'shown' : 'invalid', missing } }],
            },
          })
        }
      }
    }
    connect(first, true)
  }, [])

  useEffect(() => () => stop(), [stop])

  return { state, heard, reply, start, stop }
}
