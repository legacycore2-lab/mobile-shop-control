// src/components/shared/ScrollArea.tsx
// سكرول أفقي للجداول العريضة: تدرّج وسهم على الناحية اللي فيها أعمدة مستخبية، وبيختفوا لما توصل للآخر
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/** فرق البكسل المسموح عشان التقريب ما يسيبش السهم ظاهر عند الآخر */
const EDGE_PX = 4

export function ScrollArea({ children }: { children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ start: false, end: false })

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const update = () => {
      // في RTL الـ scrollLeft بيبقى سالب
      const pos = Math.abs(box.scrollLeft)
      const max = box.scrollWidth - box.clientWidth
      const start = pos > EDGE_PX
      const end   = pos < max - EDGE_PX
      setMore(m => (m.start === start && m.end === end ? m : { start, end }))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    if (box.firstElementChild) observer.observe(box.firstElementChild)
    box.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); box.removeEventListener('scroll', update) }
  }, [])

  /** end = ناحية الشمال (باقي الأعمدة)، start = رجوع ناحية اليمين */
  function move(side: 'start' | 'end') {
    const box = boxRef.current
    if (!box) return
    const step = box.clientWidth * 0.7
    box.scrollBy({ left: side === 'end' ? -step : step, behavior: 'smooth' })
  }

  const btn = 'pointer-events-auto absolute top-1.5 w-7 h-7 rounded-full bg-accent text-on-accent shadow-md flex items-center justify-center'

  return (
    <div className="relative">
      <div ref={boxRef} className="overflow-x-auto">{children}</div>
      {more.end && (
        <div className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-surface via-surface/80 to-transparent">
          <button type="button" aria-label="باقي الأعمدة" title="باقي الأعمدة" onClick={() => move('end')} className={`${btn} left-1.5`}>
            <ChevronLeft size={16} />
          </button>
        </div>
      )}
      {more.start && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-surface via-surface/80 to-transparent">
          <button type="button" aria-label="رجوع لأول الجدول" title="رجوع لأول الجدول" onClick={() => move('start')} className={`${btn} right-1.5`}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
