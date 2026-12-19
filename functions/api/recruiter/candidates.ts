import { Env, json } from '../_shared';
import { requireRecruiterAccess } from '../_recruiter';

// Candidates for recruiters. Reads only the recruiter_candidates view, which
// decides what recruiters may see (see schema.sql).

interface CandidateViewRow {
  ref: string;
  recruiter_visibility: string;
  roles_sought: string | null;
  work_types: string;
  work_arrangements: string;
  work_locations: string;
  notice_period: string | null;
  salary_min: number | null;
  salary_max: number | null;
  day_rate_min: number | null;
  day_rate_max: number | null;
  outside_ir35_only: number;
  updated_at: string | null;
  name: string | null;
  current_role: string | null;
  company: string | null;
  location: string | null;
  linkedin_url: string | null;
  contact_email: string | null;
}

const list = (raw: string | null): string[] => {
  try { const v = JSON.parse(raw ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const { recruiter, err } = await requireRecruiterAccess(request, env);
  if (err) return err;

  const [{ results }, asked] = await Promise.all([
    env.DB.prepare('SELECT * FROM recruiter_candidates ORDER BY updated_at DESC').all<CandidateViewRow>(),
    // Candidates this recruiter has asked to be introduced to in the last 30 days
    env.DB.prepare(
      `SELECT c.ref FROM introductions i JOIN candidate_profiles c ON c.member_id = i.member_id
       WHERE i.recruiter_id = ? AND i.created_at > datetime('now', '-30 days')`,
    ).bind(recruiter!.id).all<{ ref: string }>(),
  ]);
  const askedRefs = new Set((asked.results ?? []).map((r) => r.ref));

  const candidates = (results ?? []).map((c) => ({
    ref: c.ref,
    named: c.recruiter_visibility === 'named',
    roles_sought: c.roles_sought,
    work_types: list(c.work_types),
    work_arrangements: list(c.work_arrangements),
    work_locations: list(c.work_locations),
    notice_period: c.notice_period,
    salary_min: c.salary_min,
    salary_max: c.salary_max,
    day_rate_min: c.day_rate_min,
    day_rate_max: c.day_rate_max,
    outside_ir35_only: !!c.outside_ir35_only,
    updated_at: c.updated_at,
    name: c.name,
    current_role: c.current_role,
    company: c.company,
    location: c.location,
    linkedin_url: c.linkedin_url,
    contact_email: c.contact_email,
    introduction_requested: askedRefs.has(c.ref),
  }));

  return json({ candidates });
};
