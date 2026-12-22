// src/components/shared/ImageField.tsx
import { useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { useImageUpload } from '@/hooks/useImageUpload'

interface Props {
  value:    string | null
  folder:   'products' | 'models' | 'devices'
  label:    string
  onChange: (url: string | null) => void
}

export function ImageField({ value, folder, label, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const upload   = useImageUpload(folder)
  const [error, setError] = useState('')

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    try {
      onChange(await upload.mutateAsync(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل رفع الصورة')
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-fg">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
          className="relative w-20 h-20 rounded-xl border-2 border-dashed border-line bg-surface-2 flex items-center justify-center overflow-hidden hover:border-accent transition-colors flex-shrink-0"
        >
          {upload.isPending
            ? <Loader2 size={20} className="animate-spin text-accent" />
            : value
              ? <img src={value} alt="" className="w-full h-full object-contain p-1" />
              : <ImagePlus size={22} className="text-muted" />}
        </button>
        <div className="flex flex-col gap-1.5 items-start">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={upload.isPending}
            className="text-sm font-semibold text-accent hover:underline disabled:opacity-50"
          >
            {value ? 'تغيير الصورة' : 'رفع صورة'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-xs text-danger hover:underline flex items-center gap-1"
            >
              <X size={12} /> إزالة
            </button>
          )}
          {error && <p className="text-xs text-danger">{error}</p>}
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => void handleFile(e)} />
    </div>
  )
}
