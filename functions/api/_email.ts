import type { Env } from './_shared';

// Mailjet REST API — uses the same credentials as their SMTP relay:
//   SMTP_USERNAME = Mailjet API key
//   SMTP_PASSWORD = Mailjet secret key
// Mirrors the Python smtplib pattern: errors are logged but never rethrown.

const CLUB_EMAIL = 'chris@midlandstechleaders.co.uk';

export async function sendEmail(
  env: Env,
  to: string,
  subject: string,
  html: string,
): Promise<void> {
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
          ReplyTo: { Email: CLUB_EMAIL, Name: 'Midlands Tech Leaders' },
          To: [{ Email: to }],
          Bcc: [{ Email: CLUB_EMAIL }],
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
    p(`Great news — your Midlands Tech Leaders account has been approved. You now have full access to the member directory.`) +
    p(`Complete your profile so other members can find and connect with you.`) +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;"><tr>
      <td style="background:#0B6E5B;border-radius:999px;">
        <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">Access the directory →</a>
      </td>
    </tr></table>`,
  );
}
