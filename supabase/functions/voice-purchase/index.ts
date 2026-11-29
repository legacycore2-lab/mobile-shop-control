// Hands out a one-use token for a live call that fills a purchase invoice. It never writes to the database.
// Secrets: GEMINI_API_KEY · VOICE_LIVE = "true" only once billing is on · GEMINI_LIVE_MODEL (optional).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { liveToken, OLD_MODEL } from './live.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const MAX_CONTEXT = 100_000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'method' }, 405)

  const authorization = req.headers.get('Authorization') ?? ''
  const caller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
  })
  // asks the auth server who the token belongs to, so the public anon key is never enough
  const { data: auth } = await caller.auth.getUser(authorization.replace(/^Bearer\s+/i, ''))
  if (!auth.user) return reply({ error: 'unauthorized' }, 401)
  const { data: me } = await caller.from('profiles').select('role,is_active').eq('id', auth.user.id).maybeSingle()
  if (!me?.is_active) return reply({ error: 'forbidden' }, 403)
  const { data: allowed } = await caller
    .from('role_permissions')
    .select('can_create')
    .eq('role', me.role)
    .eq('resource', 'purchases')
    .maybeSingle()
  if (!allowed?.can_create) return reply({ error: 'forbidden' }, 403)

  const key = Deno.env.get('GEMINI_API_KEY')
  if (!key) return reply({ error: 'no_key' }, 503)
  // real names go to Google only once billing is on
  if (Deno.env.get('VOICE_LIVE') !== 'true') return reply({ error: 'live_off' }, 503)

  let body: { fallback?: boolean; today?: string; context?: unknown }
  try {
    body = await req.json()
  } catch {
    return reply({ error: 'bad_request' }, 400)
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.today ?? '') || typeof body.context !== 'object' || !body.context)
    return reply({ error: 'bad_request' }, 400)
  if (JSON.stringify(body.context).length > MAX_CONTEXT) return reply({ error: 'too_long' }, 413)

  const model = body.fallback ? OLD_MODEL : Deno.env.get('GEMINI_LIVE_MODEL') || 'gemini-3.8-live'
  const session = await liveToken(model, key, body.today!, body.context)
  if (session.error) return reply(session, session.error === 'quota' ? 429 : 502)
  return reply(session)
})
