// src/pages/attendance/ManualAttendanceModal.tsx
import { useState } from 'react'
import { X, ClipboardList, AlertCircle, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useSaveManualAttendance } from '@/hooks/useAttendance'
import type { Employee, AttendanceRecordView, AttendanceStatus } from '@/types/database'

interface Props {
  employee:  Employee
  date:      string
  existing?: AttendanceRecordView | null
  onClose:   () => void
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; style: string }[] = [
  { value: 'present',  label: 'حضور',   style: 'border-success/30  bg-success/10  text-success'  },
  { value: 'late',     label: 'متأخر',  style: 'border-accent-2/30  bg-accent-2/10  text-accent-2-ink'  },
  { value: 'absent',   label: 'غياب',   style: 'border-danger/30    bg-danger/10    text-danger'    },
  { value: 'half_day', label: 'نص يوم', style: 'border-accent/30   bg-accent/10   text-accent'   },
  { value: 'holiday',  label: 'إجازة',  style: 'border-accent/30 bg-accent/10 text-accent' },
]

export function ManualAttendanceModal({ employee, date, existing, onClose }: Props) {
  const [status,   setStatus]   = useState<AttendanceStatus>(existing?.status ?? 'present')
  const [checkIn,  setCheckIn]  = useState(
    existing?.check_in_at ? new Date(existing.check_in_at).toTimeString().slice(0, 5) : '09:00'
  )
  const [checkOut, setCheckOut] = useState(
    existing?.check_out_at ? new Date(existing.check_out_at).toTimeString().slice(0, 5) : '17:00'
  )
  const [notes,   setNotes]     = useState(existing?.notes ?? '')
  const [error,   setError]     = useState('')
  const [saving,  setSaving]    = useState(false)

  const save = useSaveManualAttendance()

  const inp = 'h-10 w-full border border-line rounded-xl px-3 text-sm bg-surface text-fg placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all'
  const lbl = 'text-xs font-semibold text-muted mb-1 block'

  const toDatetime = (time: string) => time ? `${date}T${time}:00` : null
  const showTimes  = status !== 'absent' && status !== 'holiday'

  async function handleSave() {
    setError('')
    setSaving(true)
    try {
      await save.mutateAsync({
        employeeId: employee.id,
        recordDate: date,
        status,
        checkInAt:  showTimes ? toDatetime(checkIn)  : null,
        checkOutAt: showTimes ? toDatetime(checkOut) : null,
        notes:      notes || null,
      })
      onClose()
    } catch (e) { setError(e instanceof Error ? e.message : 'حدث خطأ') }
    finally { setSaving(false) }
  }

  return (
    <div
      className="fixed inset-0 bg-scrim/50 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-surface rounded-2xl w-full max-w-sm shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
              <ClipboardList size={15} className="text-accent" />
            </div>
            <div>
              <p className="text-sm font-bold text-fg">تسجيل يدوي</p>
              <p className="text-xs text-muted">{employee.name} — {date}</p>
            </div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg border border-line flex items-center justify-center text-muted hover:text-muted transition-colors">
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">

          {/* Status buttons */}
          <div>
            <label className={lbl}>الحالة</label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={cn(
                    'py-2 px-1 rounded-xl border text-xs font-semibold transition-all',
                    status === opt.value
                      ? opt.style + ' border-2 shadow-sm'
                      : 'border-line text-muted hover:bg-surface-2'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Times */}
          {showTimes && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={lbl}>وقت الحضور</label>
                <input type="time" value={checkIn} onChange={e => setCheckIn(e.target.value)} className={inp} />
              </div>
              <div>
                <label className={lbl}>وقت الانصراف</label>
                <input type="time" value={checkOut} onChange={e => setCheckOut(e.target.value)} className={inp} />
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className={lbl}>ملاحظات</label>
            <input value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="اختياري..." className={inp} />
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-danger/10 border border-danger/30 rounded-xl px-3 py-2.5 text-sm text-danger">
              <AlertCircle size={14} /> {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-0 border-t border-line">
          <button onClick={() => void handleSave()} disabled={saving}
            className="w-full h-11 rounded-xl bg-accent hover:bg-accent/90 text-on-accent text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-4">
            {saving && <span className="w-4 h-4 border-2 border-on-accent/30 border-t-on-accent rounded-full animate-spin" />}
            <CheckCircle size={15} />
            حفظ
          </button>
        </div>
      </div>
    </div>
  )
}
