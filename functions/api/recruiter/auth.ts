import { Env, json, verifyGoogleJWT } from '../_shared';
import { newToken, publicRecruiter, type RecruiterRow } from '../_recruiter';

// Recruiter sign-in with Google. Creates a pending recruiter on first sign-in.
// Member accounts can't be recruiters, so their Google accounts are refused here.
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  let body: { credential?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  if (!body.credential) return json({ error: 'Missing credential' }, 400);
  if (!env.GOOGLE_CLIENT_ID) return json({ error: 'Server misconfigured: missing GOOGLE_CLIENT_ID' }, 500);

  const payload = await verifyGoogleJWT(body.credential, env.GOOGLE_CLIENT_ID);
  if (!payload) return json({ error: 'Invalid or expired Google token' }, 401);
  const { email, name, picture } = payload;

  const member = await env.DB.prepare('SELECT id FROM members WHERE email = ?').bind(email).first();
  if (member) {
    return json({ error: 'This Google account belongs to a Midlands Tech Leaders member. Recruiter access needs a separate account, such as your work Google account.' }, 403);
  }

  await env.DB.prepare(
    `INSERT INTO recruiters (email, name, avatar_url) VALUES (?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       name = COALESCE(recruiters.name, excluded.name),
       avatar_url = COALESCE(excluded.avatar_url, recruiters.avatar_url),
       updated_at = CURRENT_TIMESTAMP`,
  ).bind(email, name ?? null, picture ?? null).run();

  const recruiter = await env.DB.prepare('SELECT * FROM recruiters WHERE email = ?').bind(email).first<RecruiterRow>();
  if (!recruiter) return json({ error: 'Failed to create account' }, 500);

  const sessionToken = newToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO recruiter_sessions (id, recruiter_id, expires_at) VALUES (?, ?, ?)').bind(sessionToken, recruiter.id, expiresAt),
    env.DB.prepare(`DELETE FROM recruiter_sessions WHERE recruiter_id = ? AND expires_at <= datetime('now')`).bind(recruiter.id),
  ]);

  return json({ sessionToken, recruiter: publicRecruiter(recruiter) });
};
