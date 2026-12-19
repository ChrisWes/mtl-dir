import type { Env } from './_shared';
import { listingHiddenEmail, sendEmail, stillLookingReminderEmail } from './_email';

// "Open to new roles" lapses LISTING_DAYS after the member last confirmed it.
// A reminder goes out REMIND_DAYS after confirming.
export const LISTING_DAYS = 90;
export const REMIND_DAYS = 80;
const BATCH = 50; // per run, to stay well inside Worker limits

interface DueRow {
  member_id: number;
  email: string;
  name: string | null;
  confirmed_at: string;
}

function newConfirmToken(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

const sqliteDate = (s: string) => new Date(s.replace(' ', 'T') + (s.endsWith('Z') ? '' : 'Z'));

export async function runFreshness(env: Env, siteUrl: string): Promise<{ hidden: number; reminded: number }> {
  // 1. Hide listings that have run out
  const { results: expired } = await env.DB.prepare(
    `SELECT m.id AS member_id, m.email, m.name, c.confirmed_at
     FROM candidate_profiles c JOIN members m ON m.id = c.member_id
     WHERE m.open_to_roles = 1 AND c.confirmed_at <= datetime('now', ?)
     LIMIT ?`,
  ).bind(`-${LISTING_DAYS} days`, BATCH).all<DueRow>();

  for (const r of expired ?? []) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE members SET open_to_roles = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(r.member_id),
      env.DB.prepare(`UPDATE candidate_profiles SET confirm_token = NULL, reminder_sent_at = NULL WHERE member_id = ?`).bind(r.member_id),
    ]);
    await sendEmail(env, r.email, 'Your listing is now hidden from recruiters', listingHiddenEmail(r.name, siteUrl));
  }

  // 2. Remind members whose listing is due to run out
  const { results: due } = await env.DB.prepare(
    `SELECT m.id AS member_id, m.email, m.name, c.confirmed_at
     FROM candidate_profiles c JOIN members m ON m.id = c.member_id
     WHERE m.open_to_roles = 1 AND c.reminder_sent_at IS NULL
       AND c.confirmed_at <= datetime('now', ?)
     LIMIT ?`,
  ).bind(`-${REMIND_DAYS} days`, BATCH).all<DueRow>();

  for (const r of due ?? []) {
    const token = newConfirmToken();
    await env.DB.prepare(
      `UPDATE candidate_profiles SET confirm_token = ?, reminder_sent_at = CURRENT_TIMESTAMP WHERE member_id = ?`,
    ).bind(token, r.member_id).run();
    const hideOn = new Date(sqliteDate(r.confirmed_at).getTime() + LISTING_DAYS * 86_400_000);
    await sendEmail(env, r.email, 'Still open to new roles?', stillLookingReminderEmail(r.name, `${siteUrl}/#/still-looking/${token}`, hideOn));
  }

  return { hidden: expired?.length ?? 0, reminded: due?.length ?? 0 };
}
