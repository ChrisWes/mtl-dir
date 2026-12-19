import { Env, json } from '../../_shared';
import { hashCode, isMemberEmail } from '../../_recruiter';
import { loginCodeEmail, memberNotRecruiterEmail, sendEmail } from '../../_email';

// Step 1 of email sign-in: send a 6-digit code to the address.
// Limits: 3 codes per address and 10 per IP address in 15 minutes.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Please enter a valid email address' }, 400);

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const recent = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN email = ? THEN 1 ELSE 0 END) AS by_email,
       SUM(CASE WHEN ip = ? THEN 1 ELSE 0 END) AS by_ip
     FROM recruiter_login_codes WHERE created_at > datetime('now', '-15 minutes')`,
  ).bind(email, ip).first<{ by_email: number | null; by_ip: number | null }>();
  if ((recent?.by_email ?? 0) >= 3 || (recent?.by_ip ?? 0) >= 10) {
    return json({ error: 'Too many codes requested. Please wait 15 minutes and try again.' }, 429);
  }

  // Tidy up old codes
  await env.DB.prepare(`DELETE FROM recruiter_login_codes WHERE created_at < datetime('now', '-1 day')`).run();

  // Members can't be recruiters. Tell them by email rather than on screen,
  // so this page can't be used to find out who is a member.
  if (await isMemberEmail(env, email)) {
    await env.DB.prepare(
      `INSERT INTO recruiter_login_codes (email, code_hash, ip, attempts, expires_at) VALUES (?, '', ?, 99, datetime('now'))`,
    ).bind(email, ip).run();
    await sendEmail(env, email, 'Midlands Tech Leaders recruiter access', memberNotRecruiterEmail(), { copyClub: false });
    return json({ ok: true });
  }

  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  const code = String(n[0] % 1_000_000).padStart(6, '0');

  await env.DB.prepare(
    `INSERT INTO recruiter_login_codes (email, code_hash, ip, expires_at) VALUES (?, ?, ?, datetime('now', '+15 minutes'))`,
  ).bind(email, await hashCode(email, code), ip).run();

  // Not copied to the club address: a copy of a sign-in code would work as a sign-in
  await sendEmail(env, email, `Your Midlands Tech Leaders sign-in code: ${code}`, loginCodeEmail(code), { copyClub: false });
  return json({ ok: true });
};
