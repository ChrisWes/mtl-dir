import { Env, getSessionUser, json, parseTechStack } from './_shared';
import { getCandidate, ownerView, saveCandidate } from './_candidate';

const LINKEDIN_RE = /^https?:\/\/(www\.)?linkedin\.com\/in\//i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  if (!user) return json({ error: 'Unauthorized' }, 401);

  return json({
    user: {
      ...user,
      tech_stack: parseTechStack(user.tech_stack),
      ask_me_about: parseTechStack(user.ask_me_about),
    },
    candidate: ownerView(await getCandidate(env, user.id)),
  });
};

export const onRequestPut: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  if (!user) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const name = typeof body.name === 'string' ? body.name.slice(0, 120) : null;
  const bio = typeof body.bio === 'string' ? body.bio.slice(0, 500) : null;
  const location = typeof body.location === 'string' ? body.location.slice(0, 100) : null;
  const company = typeof body.company === 'string' ? body.company.slice(0, 100) : null;
  // Role: only change it when the client sends it, so older clients don't clear it
  const role = typeof body.role === 'string' ? (body.role.trim().slice(0, 100) || null) : user.role;
  const linkedin_url = typeof body.linkedin_url === 'string' ? body.linkedin_url.slice(0, 300) : null;

  const contact_email_raw = typeof body.contact_email === 'string' ? body.contact_email.trim().slice(0, 200) : null;
  if (contact_email_raw && !EMAIL_RE.test(contact_email_raw)) {
    return json({ error: 'Invalid contact email address' }, 400);
  }
  const contact_email = contact_email_raw || null;

  const secondary_email_raw = typeof body.secondary_email === 'string' ? body.secondary_email.trim().slice(0, 200) : null;
  if (secondary_email_raw && !EMAIL_RE.test(secondary_email_raw)) {
    return json({ error: 'Invalid secondary email address' }, 400);
  }
  const secondary_email = secondary_email_raw || null;

  if (linkedin_url && !LINKEDIN_RE.test(linkedin_url)) {
    return json({ error: 'Invalid LinkedIn URL — must start with linkedin.com/in/' }, 400);
  }

  const high_contrast = body.high_contrast === true ? 1 : 0;

  // Only change is_public when the client sends it, so older clients don't reset it
  const is_public = typeof body.is_public === 'boolean' ? (body.is_public ? 1 : 0) : user.is_public;

  // Open to new roles: only change it when the client sends it, so older clients don't reset it
  const open_to_roles = typeof body.open_to_roles === 'boolean' ? (body.open_to_roles ? 1 : 0) : user.open_to_roles;

  // Newsletter: only change it when the client sends it
  const newsletter = typeof body.newsletter === 'boolean' ? (body.newsletter ? 1 : 0) : user.newsletter;

  const ALLOWED_STATUSES = ['Employed', 'Self-Employed', 'Open to Work', 'Resting'];
  const employment_status = typeof body.employment_status === 'string' && ALLOWED_STATUSES.includes(body.employment_status)
    ? body.employment_status
    : null;

  const rawTags = Array.isArray(body.ask_me_about) ? body.ask_me_about : [];
  const ask_me_about = JSON.stringify(
    rawTags.filter((t): t is string => typeof t === 'string').slice(0, 20).map((s) => s.slice(0, 60)),
  );

  // avatar_url: accept base64 data URLs or existing https:// URLs; reject anything else
  let avatar_url: string | null = user.avatar_url; // default: keep existing
  if (Object.prototype.hasOwnProperty.call(body, 'avatar_url')) {
    const raw = body.avatar_url;
    if (raw === null || raw === '') {
      avatar_url = null;
    } else if (typeof raw === 'string') {
      if (!raw.startsWith('data:image/') && !raw.startsWith('https://')) {
        return json({ error: 'Invalid avatar URL' }, 400);
      }
      if (raw.length > 250_000) {
        return json({ error: 'Avatar image too large — please use a smaller photo' }, 400);
      }
      avatar_url = raw;
    }
  }

  // Candidate details first, so a validation error leaves the profile untouched.
  // Saving while open to roles counts as reconfirming (for the 90-day expiry in step 3).
  if (body.candidate && typeof body.candidate === 'object') {
    const err = await saveCandidate(env, user.id, body.candidate as Record<string, unknown>, open_to_roles === 1);
    if (err) return json({ error: err }, 400);
  }

  await env.DB.prepare(
    `UPDATE members SET
      name = ?, bio = ?, location = ?, company = ?, role = ?,
      contact_email = ?, secondary_email = ?, linkedin_url = ?, ask_me_about = ?,
      avatar_url = ?, high_contrast = ?, is_public = ?, employment_status = ?, open_to_roles = ?, newsletter = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
  )
    .bind(name, bio, location, company, role, contact_email, secondary_email, linkedin_url, ask_me_about, avatar_url, high_contrast, is_public, employment_status, open_to_roles, newsletter, user.id)
    .run();

  const updated = await env.DB.prepare('SELECT * FROM members WHERE id = ?')
    .bind(user.id)
    .first<{ tech_stack: string; ask_me_about: string } & Record<string, unknown>>();

  if (!updated) return json({ error: 'Failed to fetch updated profile' }, 500);

  return json({
    user: {
      ...updated,
      tech_stack: parseTechStack(updated.tech_stack),
      ask_me_about: parseTechStack(updated.ask_me_about),
    },
    candidate: ownerView(await getCandidate(env, user.id)),
  });
};
