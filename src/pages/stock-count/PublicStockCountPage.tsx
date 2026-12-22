// src/pages/stock-count/PublicStockCountPage.tsx
// شاشة خارجية بعيدة عن النظام — بتفتح بالرابط (token) من غير تسجيل دخول
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, ClipboardCheck, LinkIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { usePublicStockCount, useSubmitStockCount } from '@/hooks/useStockCount'
import { friendlyDbError } from '@/lib/errors'
import { canSubmit, summarize } from '@/services/stockCount.service'
import type { AnswerDraft, PublicStockCount } from '@/types/stockCount'
import { AnswerRow } from './AnswerRow'
import { ItemResultRow } from './ItemResultRow'

const EMPTY_DRAFT: AnswerDraft = { isCorrect: null, countedQty: '' }

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-xl mx-auto px-4 py-6 space-y-4">{children}</div>
    </div>
  )
}

function Notice({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted">
      {icon}
      <p className="text-sm font-semibold text-center">{text}</p>
    </div>
  )
}

function SubmittedView({ session }: { session: PublicStockCount }) {
  const summary = summarize(session.items)
  return (
    <>
      <div className="bg-success/10 border border-success/30 rounded-xl p-4 flex items-center gap-3">
        <CheckCircle2 size={22} className="text-success flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-success">تم إرسال الجرد، شكراً</p>
          <p className="text-xs text-success mt-0.5">صح {summary.correct} · غلط {summary.wrong}</p>
        </div>
      </div>
      <div className="bg-surface rounded-xl border border-line px-4 divide-y divide-line">
        {session.items.map(item => <ItemResultRow key={item.id} item={item} />)}
      </div>
    </>
  )
}

function PendingForm({ token, session }: { token: string; session: PublicStockCount }) {
  const [drafts, setDrafts] = useState<Record<string, AnswerDraft>>({})
  const [error,  setError]  = useState<string | null>(null)
  const submit = useSubmitStockCount(token)

  const answered = session.items.filter(i => drafts[i.id]?.isCorrect != null).length
  const ready    = canSubmit(session.items, drafts)

  async function handleSubmit() {
    setError(null)
    try {
      await submit.mutateAsync({ items: session.items, drafts })
    } catch (err) {
      setError(friendlyDbError(err))
    }
  }

  return (
    <>
      <p className="text-sm text-muted">
        علّم كل صنف <span className="font-semibold">صح</span> لو العدد مطابق، أو{' '}
        <span className="font-semibold">غلط</span> واكتب العدد الصحيح.
      </p>

      {session.items.map(item => (
        <AnswerRow key={item.id} item={item} draft={drafts[item.id] ?? EMPTY_DRAFT}
          onChange={d => setDrafts(prev => ({ ...prev, [item.id]: d }))} />
      ))}

      <div className="sticky bottom-0 -mx-4 px-4 py-3 bg-bg backdrop-blur border-t border-line space-y-2">
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button variant="primary" size="lg" className="w-full" loading={submit.isPending}
          disabled={!ready} onClick={() => void handleSubmit()}>
          إرسال الجرد ({answered}/{session.items.length})
        </Button>
      </div>
    </>
  )
}

export function PublicStockCountPage() {
  const { token = '' } = useParams<{ token: string }>()
  const { data: session, isLoading, isError } = usePublicStockCount(token)

  return (
    <Shell>
      <div className="flex items-center gap-2">
        <ClipboardCheck size={22} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold text-fg">جرد اليوم</h1>
          {session && (
            <p className="text-xs text-muted">{session.employee_name} · {session.count_date}</p>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="flex justify-center py-16">
          <div className="w-7 h-7 border-4 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {isError && <Notice icon={<LinkIcon size={32} className="opacity-40" />} text="حصلت مشكلة في تحميل الجرد — حاول تاني" />}

      {!isLoading && !isError && !session && (
        <Notice icon={<LinkIcon size={32} className="opacity-40" />} text="الرابط ده غير صحيح أو منتهي" />
      )}

      {session?.status === 'submitted' && <SubmittedView session={session} />}
      {session?.status === 'pending' && <PendingForm token={token} session={session} />}
    </Shell>
  )
}
