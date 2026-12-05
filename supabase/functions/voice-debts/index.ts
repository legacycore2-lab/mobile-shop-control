// Hands out a one-use token for a live call that fills debts ("ليا و عليا"). Owner and manager only. Never writes to the database.
// Secrets (shared with voice-purchase): GEMINI_API_KEY · VOICE_LIVE · GEMINI_LIVE_MODEL (optional).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { liveToken, OLD_MODEL } from './live.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'method' }, 405)

  const authorization = req.headers.get('Authorization') ?? ''
  const caller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
  })
  const { data: auth } = await caller.auth.getUser(authorization.replace(/^Bearer\s+/i, ''))
  if (!auth.user) return reply({ error: 'unauthorized' }, 401)
  const { data: me } = await caller.from('profiles').select('role,is_active').eq('id', auth.user.id).maybeSingle()
  if (!me?.is_active || !['owner', 'manager'].includes(me.role)) return reply({ error: 'forbidden' }, 403)

  const key = Deno.env.get('GEMINI_API_KEY')
  if (!key) return reply({ error: 'no_key' }, 503)
  if (Deno.env.get('VOICE_LIVE') !== 'true') return reply({ error: 'live_off' }, 503)

  let body: { fallback?: boolean; today?: string }
  try {
    body = await req.json()
  } catch {
    return reply({ error: 'bad_request' }, 400)
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.today ?? '')) return reply({ error: 'bad_request' }, 400)

  const model = body.fallback ? OLD_MODEL : Deno.env.get('GEMINI_LIVE_MODEL') || 'gemini-3.8-live'
  const session = await liveToken(model, key, body.today!)
  if (session.error) return reply(session, session.error === 'quota' ? 429 : 502)
  return reply(session)
})
