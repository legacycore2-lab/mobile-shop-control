// src/pages/permissions/PermissionsPage.tsx
import { useState, useEffect, useCallback } from 'react'
import {
  Save, RotateCcw, Check, X, AlertCircle, CheckCircle, Loader, ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  RESOURCES, PAGE_RESOURCES, NUMBER_RESOURCES, ACTIONS, RESOURCE_LABELS, ACTION_LABELS, ROLE_LABELS,
  type Resource, type Action, type RolePermission,
} from '@/lib/permissions'
import { useAllPermissions, useSavePermissions } from '@/hooks/usePermissions'
import type { UserRole } from '@/types/database'

const ROLES: UserRole[] = ['owner', 'manager', 'cashier', 'warehouse']

type LocalMatrix = Record<UserRole, Record<Resource, Record<Action, boolean>>>

function rowsToMatrix(rows: RolePermission[]): LocalMatrix {
  const m = {} as LocalMatrix
  for (const role of ROLES) {
    m[role] = {} as Record<Resource, Record<Action, boolean>>
    for (const res of RESOURCES) {
      m[role][res] = { view: false, create: false, edit: false, delete: false }
    }
  }
  for (const r of rows) {
    if (m[r.role as UserRole]?.[r.resource as Resource]) {
      m[r.role as UserRole][r.resource as Resource] = {
        view:   r.can_view,
        create: r.can_create,
        edit:   r.can_edit,
        delete: r.can_delete,
      }
    }
  }
  return m
}

function matrixToRows(matrix: LocalMatrix): RolePermission[] {
  const rows: RolePermission[] = []
  for (const role of ROLES) {
    for (const res of RESOURCES) {
      const p = matrix[role][res]
      rows.push({
        id: '',
        role:       role,
        resource:   res as Resource,
        can_view:   p.view,
        can_create: p.create,
        can_edit:   p.edit,
        can_delete: p.delete,
        updated_at: '',
      })
    }
  }
  return rows
}

type SaveStatus = 'idle' | 'saving' | 'success' | 'error'

export function PermissionsPage() {
  const { data: rows = [], isLoading } = useAllPermissions()
  const saveMut = useSavePermissions()

  const [matrix,     setMatrix]     = useState<LocalMatrix | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [errorMsg,   setErrorMsg]   = useState('')

  // populate matrix from DB
  useEffect(() => {
    if (rows.length > 0) setMatrix(rowsToMatrix(rows))
  }, [rows])

  const isDirty = matrix !== null && JSON.stringify(matrix) !== JSON.stringify(rowsToMatrix(rows))

  const reset = () => {
    setMatrix(rowsToMatrix(rows))
    setSaveStatus('idle')
    setErrorMsg('')
  }

  const toggle = useCallback((role: UserRole, res: Resource, action: Action) => {
    if (role === 'owner') return
    setMatrix(prev => {
      if (!prev) return prev
      const next: LocalMatrix = JSON.parse(JSON.stringify(prev))
      const current = next[role][res][action]
      next[role][res][action] = !current
      if (action === 'view' && current) {
        next[role][res].create = false
        next[role][res].edit   = false
        next[role][res].delete = false
      }
      if (action !== 'view' && !current) {
        next[role][res].view = true
      }
      return next
    })
  }, [])

  const toggleAllForRole = useCallback((role: UserRole) => {
    if (role === 'owner') return
    setMatrix(prev => {
      if (!prev) return prev
      const next: LocalMatrix = JSON.parse(JSON.stringify(prev))
      const allOn = PAGE_RESOURCES.every(res => ACTIONS.every(a => next[role][res][a]))
      for (const res of PAGE_RESOURCES) {
        for (const a of ACTIONS) next[role][res][a] = !allOn
      }
      return next
    })
  }, [])

  const toggleAllForResource = useCallback((role: UserRole, res: Resource) => {
    if (role === 'owner') return
    setMatrix(prev => {
      if (!prev) return prev
      const next: LocalMatrix = JSON.parse(JSON.stringify(prev))
      const allOn = ACTIONS.every(a => next[role][res][a])
      for (const a of ACTIONS) next[role][res][a] = !allOn
      return next
    })
  }, [])

  const save = useCallback(async () => {
    if (!matrix) return
    setSaveStatus('saving')
    setErrorMsg('')
    try {
      await saveMut.mutateAsync(matrixToRows(matrix))
      setSaveStatus('success')
      setTimeout(() => setSaveStatus('idle'), 3000)
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'حدث خطأ')
      setSaveStatus('error')
    }
  }, [matrix, saveMut])

  // حفظ تلقائي بعد نص ثانية من آخر تعديل — الصلاحيات بتوصل لكل المستخدمين لحظياً
  useEffect(() => {
    if (!isDirty || saveStatus === 'saving') return
    const timer = setTimeout(() => { void save() }, 500)
    return () => clearTimeout(timer)
  }, [isDirty, matrix, saveStatus, save])

  const ACTION_COLORS: Record<Action, string> = {
    view:   'bg-accent',
    create: 'bg-success',
    edit:   'bg-fg',
    delete: 'bg-danger',
  }
  const ACTION_RING: Record<Action, string> = {
    view:   'ring-accent',
    create: 'ring-success',
    edit:   'ring-fg',
    delete: 'ring-danger',
  }
  const ROLE_COLORS: Record<UserRole, string> = {
    owner:     'bg-accent/15 text-accent',
    manager:   'bg-accent/15   text-accent',
    cashier:   'bg-success/15  text-success',
    warehouse: 'bg-accent-2/15  text-accent-2-ink',
  }

  if (isLoading || !matrix) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader size={24} className="animate-spin text-muted" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-fg">إدارة الصلاحيات</h1>
          <p className="text-sm text-muted mt-0.5">
            تحكم في صلاحيات كل role — التغييرات فورية بدون deploy
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={reset} disabled={!isDirty}
            className="disabled:opacity-40 h-10 px-4 rounded-xl border border-line text-muted text-sm font-semibold flex items-center gap-2 hover:bg-surface-2 transition-colors">
            <RotateCcw size={15} /> إلغاء التغييرات
          </button>
          <button
            onClick={save}
            disabled={saveStatus === 'saving'}
            className={cn(
              'h-10 px-4 rounded-xl text-on-accent text-sm font-semibold flex items-center gap-2 transition-colors shadow-lg disabled:opacity-60',
              saveStatus === 'success' ? 'bg-success shadow-success/20'
              : saveStatus === 'error' ? 'bg-danger shadow-danger/20'
              : 'bg-accent hover:bg-accent/90 shadow-accent/20'
            )}
          >
            {saveStatus === 'saving'  && <Loader      size={15} className="animate-spin" />}
            {saveStatus === 'success' && <CheckCircle size={15} />}
            {saveStatus === 'error'   && <AlertCircle size={15} />}
            {saveStatus === 'idle'    && <Save        size={15} />}
            {saveStatus === 'saving'  ? 'جاري الحفظ...'
             : saveStatus === 'success' ? 'تم الحفظ ✓'
             : saveStatus === 'error'   ? 'فشل الحفظ'
             : 'حفظ'}
          </button>
        </div>
      </div>

      {/* Unsaved changes */}
      {isDirty && saveStatus !== 'saving' && (
        <div className="flex items-center justify-between gap-3 bg-accent-2/10 border border-accent-2/30 rounded-xl px-4 py-3 text-sm text-accent-2-ink">
          <span className="flex items-center gap-2"><AlertCircle size={15} /> جاري حفظ التغييرات تلقائياً...</span>
          <button onClick={save} className="h-8 px-4 rounded-lg bg-accent-2 hover:bg-accent-2/90 text-on-accent-2 text-xs font-semibold">حفظ الآن</button>
        </div>
      )}

      {/* Error */}
      {saveStatus === 'error' && errorMsg && (
        <div className="flex items-center gap-2 bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-sm text-danger">
          <AlertCircle size={15} /> {errorMsg}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-xs font-semibold text-muted">نوع الصلاحية:</span>
        {ACTIONS.map(a => (
          <span key={a} className="flex items-center gap-1.5 text-xs text-muted">
            <span className={cn('w-3 h-3 rounded-sm', ACTION_COLORS[a])} />
            {ACTION_LABELS[a]}
          </span>
        ))}
        <span className="text-xs text-muted mr-4">
          💡 اضغط على اسم الـ role لتفعيل/تعطيل كل صلاحياته دفعة واحدة
        </span>
      </div>

      {/* Table */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-line">
                <th className="px-4 py-3 text-right text-xs font-bold text-muted w-40">
                  الصفحة
                </th>
                {ROLES.map(role => (
                  <th key={role} className="px-2 py-3 text-center" colSpan={4}>
                    <button
                      onClick={() => toggleAllForRole(role)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                        role === 'owner'
                          ? cn(ROLE_COLORS[role], 'cursor-default')
                          : cn(ROLE_COLORS[role], 'hover:opacity-80 cursor-pointer')
                      )}
                    >
                      {ROLE_LABELS[role]}
                      {role === 'owner' && <span className="mr-1 opacity-50 text-[10px]">🔒</span>}
                    </button>
                    <div className="flex justify-center gap-1 mt-2">
                      {ACTIONS.map(a => (
                        <span key={a} className="text-[10px] text-muted w-7 text-center">
                          {ACTION_LABELS[a]}
                        </span>
                      ))}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PAGE_RESOURCES.map(res => (
                <tr key={res} className="hover:bg-surface-2 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-xs font-semibold text-fg">
                      {RESOURCE_LABELS[res]}
                    </span>
                  </td>
                  {ROLES.map(role => {
                    const isOwner = role === 'owner'
                    return (
                      <td key={role} className="px-2 py-2.5" colSpan={4}>
                        <div className="flex justify-center gap-1">
                          {ACTIONS.map(action => {
                            const checked = matrix[role][res][action]
                            return (
                              <button
                                key={action}
                                onClick={() => toggle(role, res, action)}
                                disabled={isOwner}
                                title={`${ROLE_LABELS[role]} — ${ACTION_LABELS[action]} — ${RESOURCE_LABELS[res]}`}
                                className={cn(
                                  'w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all',
                                  isOwner ? 'cursor-default opacity-60' : 'cursor-pointer hover:scale-110',
                                  checked
                                    ? cn(
                                        ACTION_COLORS[action],
                                        'border-transparent text-on-accent',
                                        !isOwner && 'ring-2 ring-offset-1 dark:ring-offset-surface ' + ACTION_RING[action]
                                      )
                                    : 'border-line bg-surface text-muted'
                                )}
                              >
                                {checked ? <Check size={12} /> : <X size={11} />}
                              </button>
                            )
                          })}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ظهور الأرقام */}
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-surface-2">
          <h2 className="text-sm font-bold text-fg">ظهور الأرقام</h2>
          <p className="text-xs text-muted mt-0.5">اختار مين يشوف الأرقام الحساسة — الرقم بيتخفى ويظهر مكانه •••</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="px-4 py-3 text-right text-xs font-bold text-muted">الرقم</th>
                {ROLES.map(role => (
                  <th key={role} className="px-2 py-3 text-center">
                    <span className={cn('px-3 py-1.5 rounded-lg text-xs font-bold', ROLE_COLORS[role])}>{ROLE_LABELS[role]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {NUMBER_RESOURCES.map(res => (
                <tr key={res}>
                  <td className="px-4 py-3 text-xs font-semibold text-fg">{RESOURCE_LABELS[res]}</td>
                  {ROLES.map(role => {
                    const isOwner = role === 'owner'
                    const checked = matrix[role][res].view
                    return (
                      <td key={role} className="px-2 py-2.5 text-center">
                        <button
                          onClick={() => toggle(role, res, 'view')}
                          disabled={isOwner}
                          title={`${ROLE_LABELS[role]} — ${RESOURCE_LABELS[res]}`}
                          className={cn(
                            'w-7 h-7 rounded-lg border-2 inline-flex items-center justify-center transition-all',
                            isOwner ? 'cursor-default opacity-60' : 'cursor-pointer hover:scale-110',
                            checked ? 'bg-accent border-transparent text-on-accent' : 'border-line bg-surface text-muted'
                          )}
                        >
                          {checked ? <Check size={12} /> : <X size={11} />}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-start gap-3 bg-accent/10 border border-accent/30 rounded-xl px-4 py-3">
        <ShieldCheck size={15} className="text-accent flex-shrink-0 mt-0.5" />
        <div className="text-xs text-accent space-y-1">
          <p className="font-semibold">ملاحظات:</p>
          <p>• الحفظ فوري — مفيش deploy</p>
          <p>• التغييرات بتتحفظ تلقائياً وبتوصل لكل المستخدمين لحظياً من غير refresh</p>
          <p>• المالك (owner) دايماً full access ومش ممكن يتغير</p>
        </div>
      </div>
    </div>
  )
}
