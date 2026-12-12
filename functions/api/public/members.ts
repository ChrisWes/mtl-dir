import type { Env } from '../_shared';

// Public, unauthenticated feed for the midlandstechleaders.co.uk homepage.
// This is the privacy boundary: it returns ONLY a role and a location,
// so no member can be identified from it. Because it holds nothing personal it
// covers every approved member, with no opt-in. Never add names, ids, emails,
// companies or profile links here: anything identifying would need consent.

const ALLOWED_ORIGINS = [
  'https://midlandstechleaders.co.uk',
  'https://www.midlandstechleaders.co.uk',
];

interface PublicMemberRow {
  role: string | null;
  location: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = request.headers.get('Origin') ?? '';
  const url = new URL(request.url);
  const requested = parseInt(url.searchParams.get('limit') ?? '6', 10);
  const limit = Math.min(Math.max(Number.isNaN(requested) ? 6 : requested, 1), 24);

  const { results } = await env.DB.prepare(
    `SELECT role, location
       FROM members
      WHERE status = 'approved'
        AND role IS NOT NULL AND TRIM(role) <> ''
      ORDER BY created_at DESC
      LIMIT ?`,
  )
    .bind(limit)
    .all<PublicMemberRow>();

  const members = results.map((m) => ({
    role: m.role,
    location: m.location && m.location.trim() ? m.location : null,
  }));

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300',
    Vary: 'Origin',
  };
  if (ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return new Response(JSON.stringify({ members }), { headers });
};
