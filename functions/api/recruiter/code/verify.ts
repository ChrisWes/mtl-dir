import { Env, json } from '../../_shared';
import { hashCode, signInRecruiter } from '../../_recruiter';

// Step 2 of email sign-in: check the code. Each code allows 5 attempts.
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  let body: { email?: unknown; code?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body.code === 'string' ? body.code.replace(/\s/g, '') : '';
  if (!email || !/^\d{6}$/.test(code)) return json({ error: 'Please enter the 6-digit code from the email' }, 400);

  const row = await env.DB.prepare(
    `SELECT id, code_hash, attempts FROM recruiter_login_codes
     WHERE email = ? AND expires_at > datetime('now') AND code_hash != ''
     ORDER BY created_at DESC, id DESC LIMIT 1`,
  ).bind(email).first<{ id: number; code_hash: string; attempts: number }>();
  if (!row || row.attempts >= 5) return json({ error: 'This code has expired. Please ask for a new one.' }, 400);

  if ((await hashCode(email, code)) !== row.code_hash) {
    await env.DB.prepare('UPDATE recruiter_login_codes SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
    const left = 4 - row.attempts;
    return json({ error: left > 0 ? `That code isn't right. ${left} attempt${left === 1 ? '' : 's'} left.` : 'That code isn\'t right. Please ask for a new one.' }, 400);
  }

  // Used: remove every outstanding code for this address
  await env.DB.prepare(`DELETE FROM recruiter_login_codes WHERE email = ? AND code_hash != ''`).bind(email).run();
  return signInRecruiter(env, email, null, null);
};
