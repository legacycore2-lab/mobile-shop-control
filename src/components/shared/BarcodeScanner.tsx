// src/components/shared/BarcodeScanner.tsx
// ── Universal Barcode Scanner ─────────────────────────────────────────────────

import { useState, useEffect, useRef, useCallback, useId } from 'react'
import { ScanLine, X, Camera, Usb, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ScannerMode = 'camera' | 'usb'

interface BarcodeScannerProps {
  onScan:       (code: string) => void
  onClose:      () => void
  title?:       string
  placeholder?: string
}

// الـ USB scanner بيكتب كأنه كيبورد — لو لغة الكيبورد عربي، e.key بيرجع حروف عربي.
// بنقرأ الحرف من المفتاح الفعلي (e.code) عشان الكود يتقرأ صح بأي لغة.
export function scannedChar(e: KeyboardEvent): string {
  const letter = /^Key([A-Z])$/.exec(e.code)
  if (letter) {
    const upper = e.shiftKey !== e.getModifierState('CapsLock')
    return upper ? letter[1] : letter[1].toLowerCase()
  }
  const digit = /^Digit(\d)$/.exec(e.code)
  if (digit && !e.shiftKey) return digit[1]
  if (e.code === 'Minus')  return e.shiftKey ? '_' : '-'
  if (e.code === 'Slash' && !e.shiftKey) return '/'
  if (e.code === 'Period' && !e.shiftKey) return '.'
  return e.key.length === 1 && e.key.charCodeAt(0) < 128 ? e.key : ''
}

// ── قارئ الكيبورد (USB scanner) — بيقبل الكود بـ Enter أو من غير Enter ─────────

const SCAN_IDLE_MS = 120   // بعد آخر حرف — لو السكانر مبعتش Enter نقفل الكود لوحدنا
const SCAN_MAX_GAP = 80    // متوسط الفرق بين حرفين (ms) — أبطأ من كده يبقى كتابة بإيد مش سكانر

export function createWedgeReader(onScan: (code: string) => void, minLength: number) {
  let buf = ''
  let last = 0
  let gaps = 0
  let timer: ReturnType<typeof setTimeout> | null = null

  function reset() { buf = ''; last = 0; gaps = 0 }
  function clear() { if (timer) { clearTimeout(timer); timer = null } }

  // السكانر اللي مش بيبعت Enter: نقفل الكود لما الحروف توقف، بس لو اتكتبت بسرعة السكانر
  function flush() {
    timer = null
    const fast = buf.length > 1 && gaps / (buf.length - 1) <= SCAN_MAX_GAP
    const code = buf.trim()
    reset()
    if (fast && code.length >= minLength) onScan(code)
  }

  function onKey(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    // السكانر مبيكررش مفتاح — التكرار معناه إن مفتاح ضاغط عليه، فنفضّي المخزن
    if (e.repeat) { clear(); reset(); return }
    if (e.key === 'Enter') {
      clear()
      const code = buf.trim()
      reset()
      if (code.length >= minLength) onScan(code)
      return
    }
    const ch = scannedChar(e)
    if (!ch) return
    const now = Date.now()
    if (buf) gaps += now - last
    last = now
    buf += ch
    clear()
    timer = setTimeout(flush, SCAN_IDLE_MS)
  }

  return { onKey, dispose: clear }
}

// ── USB hook (used both inside modal and externally) ──────────────────────────

export function useUsbScanner(onScan: (code: string) => void, active: boolean) {
  useEffect(() => {
    if (!active) return
    const reader = createWedgeReader(onScan, 4)
    window.addEventListener('keydown', reader.onKey)
    return () => {
      window.removeEventListener('keydown', reader.onKey)
      reader.dispose()
    }
  }, [active, onScan])
}

// ── Camera component ──────────────────────────────────────────────────────────

function CameraScanner({ divId, onScan, onError }: {
  divId:   string
  onScan:  (code: string) => void
  onError: (msg: string) => void
}) {
  const scannerRef  = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null)
  const stateRef    = useRef<'idle' | 'starting' | 'running' | 'stopping'>('idle')
  const mountedRef  = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    async function start() {
      if (stateRef.current !== 'idle') return
      stateRef.current = 'starting'

      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode')
        if (!mountedRef.current) return

        const scanner = new Html5Qrcode(divId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
          ],
          verbose: false,
        })

        scannerRef.current = scanner

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 160 } },
          (text) => { if (mountedRef.current) onScan(text) },
          () => { /* ignore frame errors */ }
        )

        if (!mountedRef.current) {
          stateRef.current = 'stopping'
          await scanner.stop().catch(() => {})
          scanner.clear()
          stateRef.current = 'idle'
          return
        }

        stateRef.current = 'running'
      } catch (err) {
        stateRef.current = 'idle'
        if (mountedRef.current) {
          const msg = err instanceof Error ? err.message : ''
          onError(
            msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')
              ? 'يرجى السماح للمتصفح بالوصول للكاميرا'
              : msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('no camera')
              ? 'لا توجد كاميرا متاحة'
              : 'تعذر تشغيل الكاميرا — جرب طريقة USB'
          )
        }
      }
    }

    void start()

    return () => {
      mountedRef.current = false
      if (stateRef.current === 'running' && scannerRef.current) {
        stateRef.current = 'stopping'
        scannerRef.current.stop()
          .catch(() => {})
          .finally(() => {
            scannerRef.current?.clear()
            stateRef.current = 'idle'
          })
      }
    }
  }, [divId, onScan, onError])

  return (
    <div className="relative rounded-xl overflow-hidden bg-scrim min-h-48">
      <div id={divId} className="w-full" />
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="border-2 border-accent rounded-xl w-56 h-36 opacity-70" />
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function BarcodeScanner({
  onScan, onClose,
  title = 'مسح الباركود',
  placeholder,
}: BarcodeScannerProps) {
  const uid         = useId().replace(/:/g, '')
  const divId       = `bcs-${uid}`
  const [mode, setMode]           = useState<ScannerMode>('camera')
  const [manual, setManual]       = useState('')
  const [error, setError]         = useState('')
  const [lastScan, setLastScan]   = useState('')
  const cooldown = useRef(false)

  const handleScan = useCallback((raw: string) => {
    if (cooldown.current) return
    const code = raw.trim()
    if (!code) return
    cooldown.current = true
    setLastScan(code)
    setError('')
    onScan(code)
    setTimeout(() => { cooldown.current = false }, 1500)
  }, [onScan])

  useUsbScanner(handleScan, mode === 'usb')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (manual.trim()) { handleScan(manual.trim()); setManual('') }
  }

  return (
    <div
      className="fixed inset-0 bg-scrim/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-surface w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <ScanLine size={18} className="text-accent" />
            <h2 className="text-base font-bold text-fg">{title}</h2>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-line">
          {([['camera', Camera, 'كاميرا'], ['usb', Usb, 'جهاز USB']] as const).map(([key, Icon, label]) => (
            <button key={key} onClick={() => { setMode(key); setError('') }}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors',
                mode === key
                  ? 'text-accent border-b-2 border-accent'
                  : 'text-muted hover:text-fg',
              )}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4">

          {mode === 'camera' && (
            <CameraScanner divId={divId} onScan={handleScan} onError={setError} />
          )}

          {mode === 'usb' && (
            <div className="bg-accent/10 border border-accent/30 rounded-xl p-6 text-center space-y-3">
              <div className="w-14 h-14 bg-accent/15 rounded-full flex items-center justify-center mx-auto">
                <Usb size={24} className="text-accent" />
              </div>
              <p className="text-sm font-bold text-accent">جهاز القارئ جاهز</p>
              <p className="text-xs text-accent">اضغط زناد الجهاز على أي باركود</p>
            </div>
          )}

          {lastScan && (
            <div className="bg-success/10 border border-success/30 rounded-lg px-4 py-2.5 flex items-center gap-2">
              <div className="w-2 h-2 bg-success rounded-full animate-pulse flex-shrink-0" />
              <p className="text-sm text-success font-mono truncate">{lastScan}</p>
            </div>
          )}

          {error && (
            <div className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-2.5 flex items-center gap-2">
              <AlertCircle size={14} className="text-danger flex-shrink-0" />
              <p className="text-sm text-danger">{error}</p>
            </div>
          )}

          <form onSubmit={submit} className="flex gap-2">
            <input
              value={manual}
              onChange={e => setManual(e.target.value)}
              placeholder={placeholder ?? 'أو أدخل الكود يدوياً...'}
              dir="ltr"
              className="flex-1 h-9 px-3 border border-line rounded-lg text-sm bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all font-mono"
            />
            <button type="submit" disabled={!manual.trim()}
              className="h-9 px-4 text-sm font-semibold rounded-lg bg-accent hover:bg-accent/90 text-on-accent transition-colors disabled:opacity-40">
              إدخال
            </button>
          </form>

        </div>
      </div>
    </div>
  )
}
