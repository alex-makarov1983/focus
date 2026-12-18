// Focus 1.23: invite someone to a shared list by email.
// The caller must own the list. The email is added as a member; if nobody has a Focus account with that
// email yet, Supabase sends an invitation that opens Focus already signed in (sign-ups stay closed to everyone else).
import { createClient } from 'npm:@supabase/supabase-js@2';

const APP = 'https://alex-makarov1983.github.io/focus/';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who, error: whoErr } = await admin.auth.getUser(jwt);
  if (whoErr || !who?.user) return reply(401, { error: 'Sign in first' });

  let body: { list_id?: string; email?: string; resend?: boolean } = {};
  try { body = await req.json(); } catch { return reply(400, { error: 'Bad request' }); }
  const email = String(body.email || '').trim().toLowerCase();
  const listId = String(body.list_id || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return reply(400, { error: 'Check the email address' });
  if (!/^[0-9a-f-]{36}$/i.test(listId)) return reply(400, { error: 'Unknown list' });

  const { data: list } = await admin.from('shared_lists').select('id, name, owner_id').eq('id', listId).maybeSingle();
  if (!list || list.owner_id !== who.user.id) return reply(403, { error: 'Only the owner of the list can invite' });
  if (email === (who.user.email || '').toLowerCase()) return reply(400, { error: 'That is your own email' });

  const { error: addErr } = await admin.from('shared_list_members').upsert({ list_id: listId, email }, { onConflict: 'list_id,email' });
  if (addErr) return reply(500, { error: 'Could not add the member' });

  // a new person gets an invitation email; someone who already has an account just sees the list after signing in
  const { error: invErr } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: APP,
    data: { invited_to_list: list.name },
  });
  if (!invErr) return reply(200, { ok: true, invited: true });
  const exists = /already|registered|exists/i.test(invErr.message || '');
  return reply(200, { ok: true, invited: false, existing: exists, note: exists ? '' : invErr.message });
});
