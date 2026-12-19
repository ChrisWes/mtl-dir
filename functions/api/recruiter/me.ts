import { Env, json } from '../_shared';
import { getRecruiter, publicRecruiter, type RecruiterRow } from '../_recruiter';
import { CLUB_EMAIL, recruiterSignupAlertEmail, sendEmail } from '../_email';

const LINKEDIN_RE = /^https:\/\/(www\.)?linkedin\.com\/in\/[^/?#\s]+\/?$/i;

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const recruiter = await getRecruiter(context.request, context.env);
  if (!recruiter) return json({ error: 'Unauthorized' }, 401);
  return json({ recruiter: publicRecruiter(recruiter) });
};

// Recruiter's own details, and accepting the recruiter terms
export const onRequestPut: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const recruiter = await getRecruiter(request, env);
  if (!recruiter) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  const agency = typeof body.agency === 'string' ? body.agency.trim().slice(0, 120) : '';
  const linkedin_raw = typeof body.linkedin_url === 'string' ? body.linkedin_url.trim().slice(0, 300) : '';
  if (!name) return json({ error: 'Please give your name' }, 400);
  if (!agency) return json({ error: 'Please give your agency or company' }, 400);
  if (linkedin_raw && !LINKEDIN_RE.test(linkedin_raw)) return json({ error: 'LinkedIn must be a linkedin.com/in/ profile address' }, 400);
  const linkedin_url = linkedin_raw || null;

  const acceptingNow = body.accept_terms === true && !recruiter.terms_accepted_at;
  if (!recruiter.terms_accepted_at && !acceptingNow) return json({ error: 'Please accept the recruiter terms' }, 400);

  await env.DB.prepare(
    `UPDATE recruiters SET name = ?, agency = ?, linkedin_url = ?,
       terms_accepted_at = COALESCE(terms_accepted_at, CASE WHEN ? THEN CURRENT_TIMESTAMP END),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
  ).bind(name, agency, linkedin_url, acceptingNow ? 1 : 0, recruiter.id).run();

  const updated = await env.DB.prepare('SELECT * FROM recruiters WHERE id = ?').bind(recruiter.id).first<RecruiterRow>();
  if (!updated) return json({ error: 'Failed to save' }, 500);

  // Tell the admin once, when sign-up is complete
  if (acceptingNow) {
    const siteUrl = new URL(request.url).origin;
    await sendEmail(env, CLUB_EMAIL, `Recruiter sign-up: ${name}, ${agency}`, recruiterSignupAlertEmail(updated, siteUrl), { copyClub: false });
  }

  return json({ recruiter: publicRecruiter(updated) });
};
