// src/pages/import/ImportPage.tsx
import { useCallback, useRef, useState } from 'react'
import {
  Upload, FileSpreadsheet, CheckCircle, XCircle, AlertTriangle,
  ArrowRight, Download, RefreshCw, Loader2, Package, Smartphone,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useBuildImportTemplate, useParseImportFile, useRunImport } from '@/hooks/useImport'
import type { ImportKind, ParsedImport } from '@/services/import.service'
import type { ImportResult } from '@/repositories/import.repository'
import { cn } from '@/lib/cn'
import { downloadBlob } from '@/lib/exportUtils'
import { KIND_META } from './constants'
import { StepBar, type ImportStep } from './components/StepBar'
import { ProgressBar } from './components/ProgressBar'
import { ProductPreviewTable } from './components/ProductPreviewTable'
import { DevicePreviewTable } from './components/DevicePreviewTable'
import { ImportResultCard } from './components/ImportResultCard'

function SummaryCard({ label, value, tone }: { label: string; value: number; tone: 'neutral' | 'good' | 'bad' }) {
  const palette = {
    neutral: { box: 'border-line', icon: 'bg-surface-2', text: 'text-fg' },
    good:    { box: 'border-success/30', icon: 'bg-success/10', text: 'text-success' },
    bad:     { box: 'border-danger/30', icon: 'bg-danger/10', text: 'text-danger' },
  }[tone]
  const Icon = tone === 'bad' ? XCircle : tone === 'good' ? CheckCircle : FileSpreadsheet
  return (
    <div className={cn('bg-surface border rounded-xl p-4 flex items-center gap-3', palette.box)}>
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', palette.icon)}>
        <Icon size={18} className={palette.text} />
      </div>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className={cn('text-xl font-bold', palette.text)}>{value}</p>
      </div>
    </div>
  )
}

const KIND_ICON: Record<ImportKind, typeof Package> = {
  products: Package,
  devices:  Smartphone,
}

const KINDS: ImportKind[] = ['products', 'devices']

export function ImportPage() {
  const { profile } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { mutateAsync: parseFile, isPending: parsing } = useParseImportFile()
  const { mutateAsync: runImport, isPending: running }  = useRunImport()
  const { mutateAsync: buildTemplate, isPending: buildingTemplate } = useBuildImportTemplate()

  const [kind,     setKind]     = useState<ImportKind>('products')
  const [step,     setStep]     = useState<ImportStep>('upload')
  const [plan,     setPlan]     = useState<ParsedImport | null>(null)
  const [result,   setResult]   = useState<ImportResult | null>(null)
  const [error,    setError]    = useState<string | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [dragOver, setDragOver] = useState(false)
  const [templateError, setTemplateError] = useState<string | null>(null)

  const meta = KIND_META[kind]

  const switchKind = (next: ImportKind) => {
    setKind(next)
    setError(null)
    setTemplateError(null)
  }

  const handleTemplateDownload = async () => {
    setTemplateError(null)
    try {
      downloadBlob(await buildTemplate(kind), meta.templateFile)
    } catch (err) {
      setTemplateError(err instanceof Error ? err.message : 'تعذّر تجهيز القالب')
    }
  }

  const handleFile = useCallback(async (file: File) => {
    setError(null)
    try {
      setPlan(await parseFile({ file, kind }))
      setStep('preview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل قراءة الملف')
    }
  }, [parseFile, kind])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) void handleFile(file)
  }, [handleFile])

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void handleFile(file)
    e.target.value = ''
  }, [handleFile])

  const validCount   = plan?.sheet.valid ?? 0
  const invalidCount = plan?.sheet.invalid ?? 0

  const handleImport = async () => {
    if (!plan || !profile || validCount === 0) return
    setError(null)
    setStep('importing')
    setProgress({ done: 0, total: validCount })
    try {
      setResult(await runImport({
        plan,
        userId:     profile.id,
        onProgress: (done, total) => setProgress({ done, total }),
      }))
      setStep('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل الاستيراد')
      setStep('preview')
    }
  }

  const reset = () => {
    setStep('upload')
    setPlan(null)
    setResult(null)
    setError(null)
    setProgress({ done: 0, total: 0 })
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5" dir="rtl">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">استيراد البيانات</h1>
          <p className="text-sm text-muted mt-0.5">ارفع ملف Excel لإضافة {meta.title} دفعة واحدة</p>
        </div>
        <button
          onClick={() => void handleTemplateDownload()}
          disabled={buildingTemplate}
          className="flex items-center gap-2 h-9 px-4 rounded-lg border border-success/30 bg-success/10 text-success text-sm font-semibold hover:bg-success/15 disabled:opacity-60 disabled:cursor-wait transition-colors"
        >
          {buildingTemplate ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          {buildingTemplate ? 'جاري تجهيز القالب...' : meta.templateLabel}
        </button>
      </div>

      {templateError && (
        <div className="flex items-center gap-3 p-4 bg-danger/10 border border-danger/30 rounded-xl text-danger">
          <XCircle size={18} className="flex-shrink-0" />
          <p className="text-sm font-medium">{templateError}</p>
        </div>
      )}

      {/* Kind tabs — بيتبدّلوا قبل رفع الملف فقط */}
      <div className="inline-flex p-1 rounded-xl bg-surface-2 gap-1">
        {KINDS.map(k => {
          const Icon   = KIND_ICON[k]
          const active = k === kind
          return (
            <button
              key={k}
              onClick={() => switchKind(k)}
              disabled={step !== 'upload'}
              className={cn(
                'flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-semibold transition-colors',
                active
                  ? 'bg-surface text-accent shadow-sm'
                  : 'text-muted hover:text-fg',
                step !== 'upload' && !active && 'opacity-40',
                step !== 'upload' && 'cursor-not-allowed',
              )}
            >
              <Icon size={15} />
              {KIND_META[k].tabLabel}
            </button>
          )
        })}
      </div>

      <StepBar step={step} />

      {/* ── UPLOAD ────────────────────────────────────────────────────────── */}
      {step === 'upload' && (
        <div className="space-y-4">
          <div
            onDrop={onDrop}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'border-2 border-dashed rounded-2xl p-8 sm:p-12 flex flex-col items-center gap-4 cursor-pointer transition-all',
              dragOver
                ? 'border-accent bg-accent/10'
                : 'border-line hover:border-accent hover:bg-surface-2',
            )}
          >
            {parsing ? (
              <>
                <Loader2 size={40} className="text-accent animate-spin" />
                <p className="text-muted font-medium">جاري قراءة الملف...</p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center border border-accent/30">
                  <FileSpreadsheet size={32} className="text-accent" />
                </div>
                <div className="text-center">
                  <p className="text-base font-semibold text-fg">اسحب ملف {meta.title} هنا أو اضغط للاختيار</p>
                  <p className="text-sm text-muted mt-1">صيغة .xlsx فقط — أقصى حجم 10 MB</p>
                </div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={onFileChange}
          />

          {error && (
            <div className="flex items-center gap-3 p-4 bg-danger/10 border border-danger/30 rounded-xl text-danger">
              <XCircle size={18} className="flex-shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <div className="bg-surface border border-line rounded-xl p-5">
            <h3 className="text-sm font-bold text-fg mb-4 flex items-center gap-2">
              <Upload size={15} className="text-accent" />
              كيفية الاستخدام
            </h3>
            <ol className="space-y-3">
              {meta.instructions.map((text, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted">
                  <span className="w-6 h-6 rounded-full bg-accent/15 text-accent text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  {text}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* ── PREVIEW ───────────────────────────────────────────────────────── */}
      {step === 'preview' && plan && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SummaryCard label="إجمالي الصفوف" value={plan.sheet.total} tone="neutral" />
            <SummaryCard label="صحيح — جاهز للاستيراد" value={validCount} tone="good" />
            <SummaryCard label="به أخطاء" value={invalidCount} tone={invalidCount > 0 ? 'bad' : 'neutral'} />
          </div>

          {invalidCount > 0 && (
            <div className="flex items-start gap-3 p-4 bg-accent-2/10 border border-accent-2/30 rounded-xl">
              <AlertTriangle size={16} className="text-accent-2-ink flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-accent-2-ink">
                  {invalidCount} صف به أخطاء — لن يتم استيراده
                </p>
                <p className="text-xs text-accent-2-ink mt-0.5">
                  سيتم استيراد {validCount} صف صحيح فقط. عدّل الملف وأعد الرفع لو عايز تستورد الكل.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-3 p-4 bg-danger/10 border border-danger/30 rounded-xl text-danger">
              <XCircle size={18} className="flex-shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {plan.kind === 'products'
            ? <ProductPreviewTable sheet={plan.sheet} />
            : <DevicePreviewTable  sheet={plan.sheet} />}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button onClick={reset}
              className="flex items-center gap-2 h-10 px-4 rounded-xl border border-line text-muted text-sm font-semibold hover:bg-surface-2 transition-colors">
              <ArrowRight size={15} /> رفع ملف تاني
            </button>
            <button
              onClick={() => void handleImport()}
              disabled={validCount === 0 || running}
              className="flex items-center gap-2 h-10 px-6 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-accent/25"
            >
              <Upload size={15} />
              استيراد {validCount} {meta.unit}
            </button>
          </div>
        </div>
      )}

      {/* ── IMPORTING ─────────────────────────────────────────────────────── */}
      {step === 'importing' && (
        <div className="bg-surface border border-line rounded-2xl p-10 flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center">
            <Loader2 size={32} className="text-accent animate-spin" />
          </div>
          <div className="w-full max-w-md">
            <ProgressBar done={progress.done} total={progress.total} />
          </div>
          <p className="text-sm text-muted">يرجى الانتظار — لا تغلق الصفحة</p>
        </div>
      )}

      {/* ── DONE ──────────────────────────────────────────────────────────── */}
      {step === 'done' && result && (
        <div className="space-y-5">
          <ImportResultCard
            title={result.failed === 0 ? `اكتمل استيراد ${meta.title} بنجاح` : `اكتمل استيراد ${meta.title} مع بعض الأخطاء`}
            unit={meta.unit}
            result={result}
          />
          <div className="flex items-center justify-center gap-3">
            <button onClick={reset}
              className="flex items-center gap-2 h-10 px-6 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-semibold transition-colors">
              <RefreshCw size={15} /> استيراد ملف جديد
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
