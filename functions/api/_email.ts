import type { Env } from './_shared';

// Mailjet REST API — uses the same credentials as their SMTP relay:
//   SMTP_USERNAME = Mailjet API key
//   SMTP_PASSWORD = Mailjet secret key
// Mirrors the Python smtplib pattern: errors are logged but never rethrown.

export const CLUB_EMAIL = 'chris@midlandstechleaders.co.uk';

interface SendOptions {
  // Who replies go to (default: the club address)
  replyTo?: { email: string; name?: string };
  // Copy the club address (default: true)
  copyClub?: boolean;
}

export async function sendEmail(
  env: Env,
  to: string,
  subject: string,
  html: string,
  options: SendOptions = {},
): Promise<void> {
  const replyTo = options.replyTo ?? { email: CLUB_EMAIL, name: 'Midlands Tech Leaders' };
  const copyClub = options.copyClub ?? true;
  if (!env.SMTP_USERNAME || !env.SMTP_PASSWORD || !env.EMAIL_FROM) {
    console.log('[email] Skipping — SMTP_USERNAME / SMTP_PASSWORD / EMAIL_FROM not configured');
    return;
  }

  try {
    const auth = btoa(`${env.SMTP_USERNAME}:${env.SMTP_PASSWORD}`);
    const res = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        Messages: [{
          From: { Email: env.EMAIL_FROM, Name: 'Midlands Tech Leaders' },
          // Replies and the admin copy go to the club address, which forwards to Chris
          ReplyTo: { Email: replyTo.email, ...(replyTo.name && { Name: replyTo.name }) },
          To: [{ Email: to }],
          ...(copyClub && { Bcc: [{ Email: CLUB_EMAIL }] }),
          Subject: subject,
          HTMLPart: html,
        }],
      }),
    });

    if (!res.ok) {
      console.error(`[email] SMTPException: failed to send "${subject}" to ${to} — ${res.status} ${await res.text()}`);
    }
  } catch (e) {
    console.error(`[email] SMTPException: exception sending "${subject}" to ${to}:`, e);
  }
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
}

// Send many emails in as few requests as possible (Mailjet takes up to 50 per
// request). Not copied to the club address. Returns how many Mailjet accepted.
export async function sendEmails(env: Env, emails: OutgoingEmail[]): Promise<number> {
  if (!env.SMTP_USERNAME || !env.SMTP_PASSWORD || !env.EMAIL_FROM) {
    console.log(`[email] Skipping ${emails.length} emails — not configured`);
    return 0;
  }
  const auth = btoa(`${env.SMTP_USERNAME}:${env.SMTP_PASSWORD}`);
  let sent = 0;
  for (let i = 0; i < emails.length; i += 50) {
    const chunk = emails.slice(i, i + 50);
    try {
      const res = await fetch('https://api.mailjet.com/v3.1/send', {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Messages: chunk.map((e) => ({
            From: { Email: env.EMAIL_FROM, Name: 'Midlands Tech Leaders' },
            ReplyTo: { Email: CLUB_EMAIL, Name: 'Midlands Tech Leaders' },
            To: [{ Email: e.to }],
            Subject: e.subject,
            HTMLPart: e.html,
          })),
        }),
      });
      const data = await res.json().catch(() => null) as { Messages?: { Status: string }[] } | null;
      const ok = data?.Messages?.filter((m) => m.Status === 'success').length ?? 0;
      sent += ok;
      if (ok < chunk.length) console.error(`[email] Batch: ${ok} of ${chunk.length} accepted — ${res.status}`);
    } catch (e) {
      console.error('[email] Batch send failed:', e);
    }
  }
  return sent;
}

// Emails use the light design of midlandstechleaders.co.uk. Email clients need
// inline styles and table layout; web fonts are not reliable, so Inter falls
// back to the system font.
const LOGO_URL = 'https://midlandstechleaders.co.uk/mtl-light-icon.png';
const FONT = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const p = (html: string) =>
  `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#3E4A59;">${html}</p>`;

function layout(heading: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en-GB">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:32px 16px;background:#F5F7FB;font-family:${FONT};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;">
    <tr><td style="background:#FFFFFF;border:1px solid #E6EAF0;border-radius:24px;overflow:hidden;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="background:#EEF7F4;padding:24px 32px;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="vertical-align:middle;"><img src="${LOGO_URL}" width="44" height="44" alt="" style="display:block;border:0;"></td>
            <td style="vertical-align:middle;padding-left:12px;font-size:17px;font-weight:700;color:#12202C;">Midlands Tech Leaders</td>
          </tr></table>
        </td></tr>
        <tr><td style="padding:32px;">
          <h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;font-weight:800;color:#12202C;">${heading}</h1>
          ${body}
          <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid #E6EAF0;font-size:14px;color:#5B6675;">Built for the community, for the community.</p>
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:16px 8px 0;text-align:center;font-size:13px;color:#5B6675;">
      <a href="https://midlandstechleaders.co.uk" style="color:#0B6E5B;text-decoration:none;">midlandstechleaders.co.uk</a>
    </td></tr>
  </table>
</body>
</html>`;
}

export function welcomeEmail(name: string | null): string {
  const displayName = escapeHtml(name ?? 'there');
  return layout(
    `Thanks for signing up, ${displayName}!`,
    p(`Your account has been created and is currently <strong style="color:#12202C;">pending approval</strong>. We'll review it shortly.`) +
    p(`Once approved, please update your details as much as you can as that makes this more valuable to the community at large. You can do this by clicking/pressing your name or pic at the top right of the app.`) +
    p(`We'll send you another email as soon as you're in.`),
  );
}

export function approvedEmail(name: string | null, siteUrl: string): string {
  const displayName = escapeHtml(name ?? 'there');
  return layout(
    `You're approved, ${displayName}! 🎉`,
    p(`Great news — your Midlands Tech Leaders account has been approved. You now have access to the full member directory.`) +
    p(`To see members' full details, you'll need to add your <strong style="color:#12202C;">company</strong> and <strong style="color:#12202C;">location</strong> to your profile. You can do this by clicking/pressing your name or pic at the top right of the app. The more you fill in, the easier it is for other members to find and connect with you.`) +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;"><tr>
      <td style="background:#0B6E5B;border-radius:999px;">
        <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">Access the directory →</a>
      </td>
    </tr></table>`,
  );
}

// ── Recruiter emails ─────────────────────────────────────────────────────────

export function recruiterSignupAlertEmail(r: { name: string | null; email: string; agency: string | null; linkedin_url: string | null }, siteUrl: string): string {
  const rows = [
    ['Name', r.name ?? '(none)'],
    ['Email', r.email],
    ['Agency', r.agency ?? '(none)'],
    ['LinkedIn', r.linkedin_url ?? '(none)'],
  ].map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#5B6675;font-size:15px;">${k}</td><td style="padding:4px 0;color:#12202C;font-size:15px;">${escapeHtml(v)}</td></tr>`).join('');
  return layout(
    'A recruiter has signed up',
    p('A recruiter has accepted the terms and is waiting for approval.') +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">${rows}</table>` +
    p(`Approve or decline them on the <a href="${escapeHtml(siteUrl)}/#/admin" style="color:#0B6E5B;">admin screen</a>.`),
  );
}

export function recruiterApprovedEmail(name: string | null, siteUrl: string, accessUntil: string | null): string {
  const until = accessUntil
    ? ` Your access runs until ${new Date(accessUntil.replace(' ', 'T') + (accessUntil.endsWith('Z') ? '' : 'Z')).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`
    : '';
  return layout(
    `You're approved, ${escapeHtml(name ?? 'there')}`,
    p(`Your recruiter access to Midlands Tech Leaders has been approved. You can now see members who are open to new roles and ask for introductions.${until}`) +
    p('Please keep to the recruiter terms: contact candidates only through introductions, and keep the list to yourself.') +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;"><tr>
      <td style="background:#0B6E5B;border-radius:999px;">
        <a href="${escapeHtml(siteUrl)}/#/recruiters" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">See candidates →</a>
      </td>
    </tr></table>`,
  );
}

export function introductionEmail(
  memberName: string | null,
  r: { name: string | null; email: string; agency: string | null; linkedin_url: string | null },
  message: string,
  anonymous: boolean,
): string {
  const who = escapeHtml(r.name ?? r.email) + (r.agency ? ` from ${escapeHtml(r.agency)}` : '');
  const linkedin = r.linkedin_url
    ? ` <a href="${escapeHtml(r.linkedin_url)}" style="color:#0B6E5B;">LinkedIn profile</a>.`
    : '';
  const quoted = escapeHtml(message).replace(/\n/g, '<br>');
  return layout(
    `A recruiter would like an introduction`,
    p(`Hi ${escapeHtml(memberName ?? 'there')}, ${who} saw your candidate profile on Midlands Tech Leaders and would like to talk to you about a role.${linkedin}`) +
    `<div style="margin:0 0 20px;padding:16px 20px;background:#F5F7FB;border-left:4px solid #0B6E5B;border-radius:8px;font-size:15px;line-height:1.6;color:#17202B;">${quoted}</div>` +
    p(`${anonymous ? `<strong style="color:#12202C;">They don't have your name or email address.</strong> ` : ''}If you're interested, just reply to this email and it goes straight to them. If not, you don't need to do anything.`) +
    p(`You can change what recruiters see, or switch off "Open to new roles", in Edit profile on the member directory.`),
  );
}

export function loginCodeEmail(code: string): string {
  return layout(
    'Your sign-in code',
    p('Use this code to sign in to Midlands Tech Leaders recruiter access. The code works once and must be used within 15 minutes. Once you\'re signed in, you stay signed in on that browser for 28 days.') +
    `<p style="margin:8px 0 24px;font-size:34px;font-weight:700;letter-spacing:8px;color:#12202C;font-family:Consolas,Menlo,monospace;">${escapeHtml(code)}</p>` +
    p("If you didn't ask for this code, you can ignore this email."),
  );
}

export function memberNotRecruiterEmail(): string {
  return layout(
    'Recruiter access',
    p('Someone asked for a recruiter sign-in code for this email address. This address belongs to a Midlands Tech Leaders member account, and member accounts can\'t also be recruiter accounts.') +
    p('If you want recruiter access, please use a different email address, such as your work address. If you didn\'t ask for this, you can ignore this email.'),
  );
}

// ── Open to new roles: 90-day freshness ─────────────────────────────────────

const ukLongDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

export function stillLookingReminderEmail(name: string | null, link: string, hideOn: Date): string {
  return layout(
    'Still open to new roles?',
    p(`Hi ${escapeHtml(name ?? 'there')}, you're listed as open to new roles on Midlands Tech Leaders, so vetted recruiters can see the candidate details you chose to share.`) +
    p(`To keep the list fresh, listings are hidden after 90 days unless the member confirms. <strong style="color:#12202C;">Yours will be hidden on ${ukLongDate(hideOn)}.</strong>`) +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr>
      <td style="background:#0B6E5B;border-radius:999px;">
        <a href="${escapeHtml(link)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">Yes, keep me listed →</a>
      </td>
    </tr></table>` +
    p(`If you've found something or aren't looking any more, you don't need to do anything. The same link also lets you switch it off now. Saving your profile in the member directory also keeps you listed.`),
  );
}

export function listingHiddenEmail(name: string | null, siteUrl: string): string {
  return layout(
    'Your listing is now hidden from recruiters',
    p(`Hi ${escapeHtml(name ?? 'there')}, your "Open to new roles" listing on Midlands Tech Leaders wasn't confirmed within 90 days, so we've switched it off. Recruiters can no longer see you.`) +
    p(`Your details are saved. If you're still looking, switch "Open to new roles" back on in Edit profile on the <a href="${escapeHtml(siteUrl)}" style="color:#0B6E5B;">member directory</a>.`),
  );
}

// ── Monthly "finish your profile" nudge ─────────────────────────────────────

const li = (html: string) => `<li style="margin:0 0 8px;font-size:16px;line-height:1.5;color:#3E4A59;">${html}</li>`;
const ul = (items: string[]) => `<ul style="margin:0 0 20px;padding-left:22px;">${items.map(li).join('')}</ul>`;
const h2 = (text: string) => `<p style="margin:24px 0 10px;font-size:17px;font-weight:700;color:#12202C;">${text}</p>`;

export function profileNudgeEmail(firstName: string | null, siteUrl: string): string {
  return layout(
    'Finish your profile?',
    p(`Hi ${escapeHtml(firstName ?? 'there')}, a quick, friendly nudge: your Midlands Tech Leaders profile still has a few gaps. Filling them in only takes a couple of minutes.`) +
    h2('A complete profile has') +
    ul([
      'Your role and organisation',
      'Where you\'re based',
      'A short bio',
      'Your LinkedIn profile',
      '"Ask me about": the topics you\'re happy to help other members with',
      'Your employment status',
    ]) +
    h2('Why it\'s worth it') +
    ul([
      'Members can find you when they search the directory by role, organisation, location or expertise.',
      '"Ask me about" lets people know what to come to you for, so the right conversations find you.',
      'A bio and LinkedIn profile make it easy for members to know who they\'re talking to and connect.',
    ]) +
    `<div style="margin:0 0 24px;padding:16px 20px;background:#EEF7F4;border-radius:12px;font-size:15px;line-height:1.6;color:#17202B;">
      <strong style="color:#12202C;">Looking for a change?</strong> Remember to set your employment status to "Open to Work". That also switches on "Open to new roles", so vetted recruiters can see the details you choose to share (anonymously, unless you say otherwise).
    </div>` +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;"><tr>
      <td style="background:#0B6E5B;border-radius:999px;">
        <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">Update my profile →</a>
      </td>
    </tr></table>` +
    `<p style="margin:0;font-size:13px;line-height:1.5;color:#5B6675;">Sign in, then choose Edit profile from the menu with your name. We send this reminder on the first Monday of the month while a profile has gaps. Reply to this email if you'd rather not get it.</p>`,
  );
}

export function nudgeSummaryEmail(sent: number, missing: [string, number][]): string {
  const rows = missing
    .map(([k, n]) => `<tr><td style="padding:3px 16px 3px 0;color:#3E4A59;font-size:15px;">${escapeHtml(k)}</td><td style="padding:3px 0;color:#12202C;font-size:15px;font-weight:600;">${n}</td></tr>`)
    .join('');
  return layout(
    'Monthly profile nudge sent',
    p(`The "finish your profile" email went to <strong>${sent}</strong> member${sent === 1 ? '' : 's'} today (restricted members excluded).`) +
    p('How many of them are missing each item:') +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">${rows}</table>`,
  );
}

