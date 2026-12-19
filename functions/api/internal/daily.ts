import { Env, json } from '../_shared';
import { runFreshness } from '../_freshness';

// Daily housekeeping, called once a day by the mtl-dir-daily Worker's timer.
// Protected by a secret shared between the two.
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  if (!env.CRON_SECRET) return json({ error: 'Not configured' }, 503);

  const given = request.headers.get('X-Cron-Secret') ?? '';
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(env.CRON_SECRET);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) diff |= a[i] ^ b[i];
  if (diff !== 0) return json({ error: 'Forbidden' }, 403);

  const siteUrl = new URL(request.url).origin;
  const freshness = await runFreshness(env, siteUrl);

  // Tidy-ups
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM sessions WHERE expires_at <= datetime('now')`),
    env.DB.prepare(`DELETE FROM recruiter_sessions WHERE expires_at <= datetime('now')`),
    env.DB.prepare(`DELETE FROM recruiter_login_codes WHERE created_at < datetime('now', '-1 day')`),
  ]);

  return json({ ok: true, ...freshness });
};
