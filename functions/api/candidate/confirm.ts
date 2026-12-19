import { Env, json } from '../_shared';
import { LISTING_DAYS } from '../_freshness';

// The link in the reminder email. Opens a page in the app, which POSTs here
// (a plain GET could be triggered by email link scanners).
// { token, action: 'keep' | 'stop' }
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  let body: { token?: unknown; action?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const token = typeof body.token === 'string' ? body.token : '';
  if (!/^[0-9a-f]{48}$/.test(token)) return json({ error: 'This link is not valid' }, 400);

  const row = await env.DB.prepare(
    `SELECT c.member_id, m.name FROM candidate_profiles c JOIN members m ON m.id = c.member_id
     WHERE c.confirm_token = ? AND m.open_to_roles = 1`,
  ).bind(token).first<{ member_id: number; name: string | null }>();
  if (!row) return json({ error: 'This link has already been used or has expired.' }, 404);

  if (body.action === 'stop') {
    await env.DB.batch([
      env.DB.prepare(`UPDATE members SET open_to_roles = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(row.member_id),
      env.DB.prepare(`UPDATE candidate_profiles SET confirm_token = NULL, reminder_sent_at = NULL WHERE member_id = ?`).bind(row.member_id),
    ]);
    return json({ ok: true, listed: false });
  }

  await env.DB.prepare(
    `UPDATE candidate_profiles SET confirmed_at = CURRENT_TIMESTAMP, reminder_sent_at = NULL, confirm_token = NULL WHERE member_id = ?`,
  ).bind(row.member_id).run();
  const until = new Date(Date.now() + LISTING_DAYS * 86_400_000).toISOString();
  return json({ ok: true, listed: true, listed_until: until, name: row.name });
};
