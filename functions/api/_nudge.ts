import type { Env } from './_shared';
import { CLUB_EMAIL, nudgeSummaryEmail, profileNudgeEmail, sendEmail, sendEmails } from './_email';

// Monthly "finish your profile" nudge, sent on the first Monday of the month
// (UK time) by the daily job. Goes to approved members with a gap in their
// profile, never to restricted members, and not to anyone who joined in the
// last 7 days.

const EMPTY = (col: string) => `(${col} IS NULL OR trim(${col}) = '')`;

// What a complete profile has. The email lists these generically.
const CHECKS: [string, string][] = [
  ['Role', EMPTY('role')],
  ['Organisation', EMPTY('company')],
  ['Location', EMPTY('location')],
  ['Bio', EMPTY('bio')],
  ['LinkedIn', EMPTY('linkedin_url')],
  ['Ask me about', `(ask_me_about IS NULL OR ask_me_about IN ('', '[]'))`],
  ['Employment status', EMPTY('employment_status')],
];

// First Monday of the month, by the date in the UK
export function isFirstMonday(now: Date): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric' }).formatToParts(now);
  const weekday = parts.find((x) => x.type === 'weekday')?.value;
  const day = Number(parts.find((x) => x.type === 'day')?.value);
  return weekday === 'Mon' && day <= 7;
}

export async function runProfileNudge(env: Env, siteUrl: string, now: Date): Promise<number | 'not today'> {
  if (!isFirstMonday(now)) return 'not today';

  const missingCols = CHECKS.map(([label, cond]) => `${cond} AS "${label}"`).join(', ');
  const { results } = await env.DB.prepare(
    `SELECT id, email, name, ${missingCols} FROM members
     WHERE status = 'approved' AND consent_given = 1 AND access_restricted = 0
       AND created_at <= datetime('now', '-7 days')
       -- Guards against sending twice in one month if the job runs again
       AND (nudge_sent_at IS NULL OR nudge_sent_at <= datetime('now', '-20 days'))
       AND (${CHECKS.map(([, c]) => c).join(' OR ')})
     LIMIT 500`,
  ).all<Record<string, unknown> & { id: number; email: string; name: string | null }>();
  const members = results ?? [];
  if (members.length === 0) return 0;

  const firstName = (n: string | null) => n?.trim().split(/\s+/)[0] || null;
  const sent = await sendEmails(env, members.map((m) => ({
    to: m.email,
    subject: 'A quick nudge: finish your Midlands Tech Leaders profile',
    html: profileNudgeEmail(firstName(m.name), siteUrl),
  })));

  // Record the nudge (in chunks, to keep each statement small)
  for (let i = 0; i < members.length; i += 90) {
    const ids = members.slice(i, i + 90).map((m) => m.id);
    await env.DB.prepare(`UPDATE members SET nudge_sent_at = CURRENT_TIMESTAMP WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).run();
  }

  // One summary to Chris rather than a copy of every email
  const missing = CHECKS.map(([label]) => [label, members.filter((m) => m[label] === 1).length] as [string, number]);
  await sendEmail(env, CLUB_EMAIL, `Monthly profile nudge: sent to ${sent} members`, nudgeSummaryEmail(sent, missing), { copyClub: false });

  return sent;
}
