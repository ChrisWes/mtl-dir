import { Env, json } from '../_shared';

// The personal unsubscribe link in newsletter emails opens #/unsubscribe/<token>,
// which POSTs here (a plain GET could be triggered by email link scanners).
// The token stays valid, so the link keeps working if clicked again.
// { token, action?: 'unsubscribe' | 'resubscribe' }
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  let body: { token?: unknown; action?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const token = typeof body.token === 'string' ? body.token : '';
  if (!/^[0-9a-f]{48}$/.test(token)) return json({ error: 'This link is not valid.' }, 400);

  const member = await env.DB.prepare('SELECT id FROM members WHERE newsletter_token = ?')
    .bind(token).first<{ id: number }>();
  if (!member) return json({ error: 'This link is not valid.' }, 404);

  const subscribed = body.action === 'resubscribe' ? 1 : 0;
  await env.DB.prepare('UPDATE members SET newsletter = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .bind(subscribed, member.id).run();
  return json({ ok: true, subscribed: subscribed === 1 });
};
