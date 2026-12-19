import { json, type Env } from './_shared';

// Recruiters are a separate system: their own table and their own sessions.
// A recruiter session token is never in the members' sessions table, so every
// member endpoint rejects it without needing to know recruiters exist.

export interface RecruiterRow {
  id: number;
  email: string;
  name: string | null;
  avatar_url: string | null;
  agency: string | null;
  linkedin_url: string | null;
  status: 'pending' | 'approved' | 'revoked';
  terms_accepted_at: string | null;
  access_until: string | null;
  created_at: string;
  updated_at: string;
}

export function newToken(bytes = 32): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function bearer(request: Request): string | null {
  const auth = request.headers.get('Authorization');
  return auth?.startsWith('Bearer ') ? auth.slice(7) : null;
}

export async function getRecruiter(request: Request, env: Env): Promise<RecruiterRow | null> {
  const token = bearer(request);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT r.* FROM recruiter_sessions s
     JOIN recruiters r ON r.id = s.recruiter_id
     WHERE s.id = ? AND s.expires_at > datetime('now')`,
  ).bind(token).first<RecruiterRow>();
}

// Approved, has accepted the terms, and access hasn't run out
export function hasAccess(r: RecruiterRow): boolean {
  if (r.status !== 'approved' || !r.terms_accepted_at) return false;
  return !r.access_until || new Date(r.access_until.replace(' ', 'T') + (r.access_until.endsWith('Z') ? '' : 'Z')) > new Date();
}

// For endpoints that need a signed-in recruiter with current access
export async function requireRecruiterAccess(request: Request, env: Env): Promise<{ recruiter: RecruiterRow | null; err: Response | null }> {
  const recruiter = await getRecruiter(request, env);
  if (!recruiter) return { recruiter: null, err: json({ error: 'Unauthorized' }, 401) };
  if (!hasAccess(recruiter)) return { recruiter: null, err: json({ error: 'Your recruiter access is not active' }, 403) };
  return { recruiter, err: null };
}

// What the recruiter app is told about the signed-in recruiter
export function publicRecruiter(r: RecruiterRow) {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    avatar_url: r.avatar_url,
    agency: r.agency,
    linkedin_url: r.linkedin_url,
    status: r.status,
    terms_accepted: !!r.terms_accepted_at,
    access_until: r.access_until,
    has_access: hasAccess(r),
  };
}

// How long a recruiter stays signed in on one browser
export const SESSION_DAYS = 28;

export const MEMBER_ACCOUNT_ERROR =
  'This email address belongs to a Midlands Tech Leaders member. Recruiter access needs a separate account, such as your work email.';

export async function isMemberEmail(env: Env, email: string): Promise<boolean> {
  return !!(await env.DB.prepare('SELECT id FROM members WHERE lower(email) = lower(?)').bind(email).first());
}

// Shared by every recruiter sign-in method: refuses member emails, creates
// the recruiter on first sign-in, and starts a session lasting SESSION_DAYS.
export async function signInRecruiter(
  env: Env,
  email: string,
  name: string | null,
  avatarUrl: string | null,
): Promise<Response> {
  email = email.trim().toLowerCase();
  if (await isMemberEmail(env, email)) return json({ error: MEMBER_ACCOUNT_ERROR }, 403);

  await env.DB.prepare(
    `INSERT INTO recruiters (email, name, avatar_url) VALUES (?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       name = COALESCE(recruiters.name, excluded.name),
       avatar_url = COALESCE(excluded.avatar_url, recruiters.avatar_url),
       updated_at = CURRENT_TIMESTAMP`,
  ).bind(email, name, avatarUrl).run();

  const recruiter = await env.DB.prepare('SELECT * FROM recruiters WHERE email = ?').bind(email).first<RecruiterRow>();
  if (!recruiter) return json({ error: 'Failed to create account' }, 500);

  const sessionToken = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO recruiter_sessions (id, recruiter_id, expires_at) VALUES (?, ?, ?)').bind(sessionToken, recruiter.id, expiresAt),
    env.DB.prepare(`DELETE FROM recruiter_sessions WHERE recruiter_id = ? AND expires_at <= datetime('now')`).bind(recruiter.id),
  ]);
  return json({ sessionToken, recruiter: publicRecruiter(recruiter) });
}

// Sign-in codes are stored only as a hash, salted with the email address
export async function hashCode(email: string, code: string): Promise<string> {
  const data = new TextEncoder().encode(`${email}:${code}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
