import { Env, json } from '../_shared';
import { requireRecruiterAccess } from '../_recruiter';
import { introductionEmail, sendEmail } from '../_email';

const PER_DAY = 5;

// A recruiter asks to be introduced to a candidate. The member gets an email
// from the club with the recruiter's note; replies go straight to the recruiter.
// The recruiter never receives the member's email address from us.
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const { recruiter, err } = await requireRecruiterAccess(request, env);
  if (err) return err;
  const r = recruiter!;

  let body: { ref?: unknown; message?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const ref = typeof body.ref === 'string' ? body.ref.trim().toUpperCase() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!ref) return json({ error: 'Missing candidate' }, 400);
  if (message.length < 30) return json({ error: 'Please describe the role in a few sentences (at least 30 characters)' }, 400);
  if (message.length > 2000) return json({ error: 'Please keep the note under 2,000 characters' }, 400);

  // Must still be a listed candidate (open to roles, approved, consented)
  const listed = await env.DB.prepare('SELECT ref FROM recruiter_candidates WHERE ref = ?').bind(ref).first();
  if (!listed) return json({ error: 'This candidate is no longer available' }, 404);

  const member = await env.DB.prepare(
    `SELECT m.id, m.email, m.name, c.recruiter_visibility FROM candidate_profiles c
     JOIN members m ON m.id = c.member_id WHERE c.ref = ?`,
  ).bind(ref).first<{ id: number; email: string; name: string | null; recruiter_visibility: string }>();
  if (!member) return json({ error: 'This candidate is no longer available' }, 404);

  const recent = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN created_at > datetime('now', '-1 day') THEN 1 ELSE 0 END) AS today,
       SUM(CASE WHEN member_id = ? AND created_at > datetime('now', '-30 days') THEN 1 ELSE 0 END) AS this_candidate
     FROM introductions WHERE recruiter_id = ?`,
  ).bind(member.id, r.id).first<{ today: number | null; this_candidate: number | null }>();
  if ((recent?.this_candidate ?? 0) > 0) return json({ error: 'You have already asked for an introduction to this candidate in the last 30 days' }, 429);
  if ((recent?.today ?? 0) >= PER_DAY) return json({ error: `You can ask for up to ${PER_DAY} introductions a day. Please try again tomorrow.` }, 429);

  await env.DB.prepare('INSERT INTO introductions (recruiter_id, member_id, message) VALUES (?, ?, ?)').bind(r.id, member.id, message).run();

  await sendEmail(
    env,
    member.email,
    `Introduction request from ${r.name ?? 'a recruiter'}${r.agency ? `, ${r.agency}` : ''}`,
    introductionEmail(member.name, r, message, member.recruiter_visibility !== 'named'),
    // Copied to the club address for now, so Chris sees every introduction
    { replyTo: { email: r.email, ...(r.name && { name: r.name }) } },
  );

  return json({ ok: true });
};
