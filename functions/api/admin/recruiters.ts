import { Env, getSessionUser, json } from '../_shared';
import type { RecruiterRow } from '../_recruiter';
import { recruiterApprovedEmail, sendEmail } from '../_email';

const ADMIN_EMAIL = 'chris.weston@gmail.com';

async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  const user = await getSessionUser(request, env);
  if (!user) return json({ error: 'Unauthorized' }, 401);
  if (user.email !== ADMIN_EMAIL) return json({ error: 'Forbidden' }, 403);
  return null;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const denied = await requireAdmin(context.request, context.env);
  if (denied) return denied;
  const { results } = await context.env.DB.prepare(
    `SELECT r.*,
       (SELECT COUNT(*) FROM introductions i WHERE i.recruiter_id = r.id) AS introductions
     FROM recruiters r ORDER BY r.created_at DESC`,
  ).all<RecruiterRow & { introductions: number }>();
  return json({ recruiters: results ?? [] });
};

// { id, action: 'approve' | 'revoke', access_until?: 'YYYY-MM-DD' }
export const onRequestPatch: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let body: { id?: number; action?: string; access_until?: string | null };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const recruiter = body.id ? await env.DB.prepare('SELECT * FROM recruiters WHERE id = ?').bind(body.id).first<RecruiterRow>() : null;
  if (!recruiter) return json({ error: 'Recruiter not found' }, 404);

  if (body.action === 'approve') {
    // Access end date: as given, otherwise 12 months from now
    let accessUntil: string;
    if (typeof body.access_until === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.access_until)) {
      accessUntil = `${body.access_until} 23:59:59`;
    } else {
      const d = new Date();
      d.setUTCFullYear(d.getUTCFullYear() + 1);
      accessUntil = d.toISOString().slice(0, 19).replace('T', ' ');
    }
    await env.DB.prepare(
      `UPDATE recruiters SET status = 'approved', access_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    ).bind(accessUntil, recruiter.id).run();

    if (recruiter.status !== 'approved') {
      const siteUrl = new URL(request.url).origin;
      await sendEmail(env, recruiter.email, 'Your Midlands Tech Leaders recruiter access is approved', recruiterApprovedEmail(recruiter.name, siteUrl, accessUntil));
    }
    return json({ ok: true, access_until: accessUntil });
  }

  if (body.action === 'revoke') {
    await env.DB.batch([
      env.DB.prepare(`UPDATE recruiters SET status = 'revoked', updated_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(recruiter.id),
      env.DB.prepare('DELETE FROM recruiter_sessions WHERE recruiter_id = ?').bind(recruiter.id),
    ]);
    return json({ ok: true });
  }

  return json({ error: 'Unknown action' }, 400);
};

// { id } — removes the recruiter, their sessions and their introduction history
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let body: { id?: number };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  if (!body.id) return json({ error: 'Missing id' }, 400);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM recruiter_sessions WHERE recruiter_id = ?').bind(body.id),
    env.DB.prepare('DELETE FROM introductions WHERE recruiter_id = ?').bind(body.id),
    env.DB.prepare('DELETE FROM recruiters WHERE id = ?').bind(body.id),
  ]);
  return json({ ok: true });
};
