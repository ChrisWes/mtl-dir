import type { Env } from './_shared';

// Optional "open to new roles" details a member can add to their profile.
//
// Who sees what:
// - The member themself: everything (ownerView).
// - Other members: roles sought, type of work, working arrangements and
//   locations only (memberView). Never pay or notice period.
// - Recruiters: only through the recruiter_candidates database view, which
//   applies recruiter_visibility (see schema.sql).

export const WORK_TYPES = ['Permanent', 'Interim', 'Fractional', 'Contract'] as const;
export const WORK_ARRANGEMENTS = ['Remote', 'Hybrid', 'On-site'] as const;
export const NOTICE_PERIODS = ['Immediately', '1 month', '3 months', '6 months+'] as const;
export const RECRUITER_VISIBILITY = ['anonymous', 'named'] as const;

export interface CandidateRow {
  member_id: number;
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
  recruiter_visibility: string;
  confirmed_at: string | null;
  updated_at: string | null;
}

function parseList(raw: string | null | undefined): string[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function ownerView(row: CandidateRow | null) {
  return {
    roles_sought: row?.roles_sought ?? null,
    work_types: parseList(row?.work_types),
    work_arrangements: parseList(row?.work_arrangements),
    work_locations: parseList(row?.work_locations),
    notice_period: row?.notice_period ?? null,
    salary_min: row?.salary_min ?? null,
    salary_max: row?.salary_max ?? null,
    day_rate_min: row?.day_rate_min ?? null,
    day_rate_max: row?.day_rate_max ?? null,
    outside_ir35_only: !!row?.outside_ir35_only,
    recruiter_visibility: row?.recruiter_visibility ?? 'anonymous',
    confirmed_at: row?.confirmed_at ?? null,
  };
}

// What other members may see. Keep pay and notice period out of this.
export function memberView(row: Pick<CandidateRow, 'roles_sought' | 'work_types' | 'work_arrangements' | 'work_locations'>) {
  return {
    roles_sought: row.roles_sought ?? null,
    work_types: parseList(row.work_types),
    work_arrangements: parseList(row.work_arrangements),
    work_locations: parseList(row.work_locations),
  };
}

export async function getCandidate(env: Env, memberId: number): Promise<CandidateRow | null> {
  return env.DB.prepare('SELECT * FROM candidate_profiles WHERE member_id = ?').bind(memberId).first<CandidateRow>();
}

function pickList(raw: unknown, allowed: readonly string[]): string {
  const list = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string' && allowed.includes(x)) : [];
  return JSON.stringify([...new Set(list)]);
}

function freeList(raw: unknown, max: number, maxLen: number): string {
  const list = Array.isArray(raw)
    ? raw.filter((x): x is string => typeof x === 'string').map((s) => s.trim().slice(0, maxLen)).filter(Boolean)
    : [];
  return JSON.stringify([...new Set(list)].slice(0, max));
}

// Whole pounds, 0 to 10 million; anything else is treated as not given
function money(raw: unknown): number | null {
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw.replace(/[£,\s]/g, '')) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? Math.round(n) : null;
}

// Reference code shown to recruiters instead of the member ID (8 hex characters)
function newRef(): string {
  const b = new Uint8Array(4);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}

// Validate the candidate details sent from the edit-profile form and save them.
export async function saveCandidate(env: Env, memberId: number, raw: Record<string, unknown>, confirm: boolean): Promise<string | null> {
  const roles_sought = typeof raw.roles_sought === 'string' ? raw.roles_sought.trim().slice(0, 200) || null : null;
  const notice_period = typeof raw.notice_period === 'string' && (NOTICE_PERIODS as readonly string[]).includes(raw.notice_period)
    ? raw.notice_period
    : null;
  const recruiter_visibility = raw.recruiter_visibility === 'named' ? 'named' : 'anonymous';
  const outside_ir35_only = raw.outside_ir35_only === true ? 1 : 0;

  const salary_min = money(raw.salary_min);
  const salary_max = money(raw.salary_max);
  const day_rate_min = money(raw.day_rate_min);
  const day_rate_max = money(raw.day_rate_max);
  if (salary_min !== null && salary_max !== null && salary_min > salary_max) return 'The lowest salary is more than the highest';
  if (day_rate_min !== null && day_rate_max !== null && day_rate_min > day_rate_max) return 'The lowest day rate is more than the highest';

  await env.DB.prepare(
    `INSERT INTO candidate_profiles (
       member_id, roles_sought, work_types, work_arrangements, work_locations, notice_period,
       salary_min, salary_max, day_rate_min, day_rate_max, outside_ir35_only, recruiter_visibility, confirmed_at, updated_at, ref
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? THEN CURRENT_TIMESTAMP END, CURRENT_TIMESTAMP, ?)
     ON CONFLICT(member_id) DO UPDATE SET
       roles_sought = excluded.roles_sought,
       work_types = excluded.work_types,
       work_arrangements = excluded.work_arrangements,
       work_locations = excluded.work_locations,
       notice_period = excluded.notice_period,
       salary_min = excluded.salary_min,
       salary_max = excluded.salary_max,
       day_rate_min = excluded.day_rate_min,
       day_rate_max = excluded.day_rate_max,
       outside_ir35_only = excluded.outside_ir35_only,
       recruiter_visibility = excluded.recruiter_visibility,
       confirmed_at = COALESCE(excluded.confirmed_at, candidate_profiles.confirmed_at),
       -- Confirming restarts the 90 days, so any outstanding reminder no longer applies
       reminder_sent_at = CASE WHEN excluded.confirmed_at IS NOT NULL THEN NULL ELSE candidate_profiles.reminder_sent_at END,
       confirm_token = CASE WHEN excluded.confirmed_at IS NOT NULL THEN NULL ELSE candidate_profiles.confirm_token END,
       ref = COALESCE(candidate_profiles.ref, excluded.ref),
       updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(
      memberId,
      roles_sought,
      pickList(raw.work_types, WORK_TYPES),
      pickList(raw.work_arrangements, WORK_ARRANGEMENTS),
      freeList(raw.work_locations, 10, 60),
      notice_period,
      salary_min,
      salary_max,
      day_rate_min,
      day_rate_max,
      outside_ir35_only,
      recruiter_visibility,
      confirm ? 1 : 0,
      newRef(),
    )
    .run();
  return null;
}
