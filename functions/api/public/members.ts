import type { Env } from '../_shared';

// Public, unauthenticated feed for the midlandstechleaders.co.uk homepage.
// This is the privacy boundary: only select the columns listed here, and only
// for approved members who have is_public = 1. Never add email or contact fields.

const ALLOWED_ORIGINS = [
  'https://midlandstechleaders.co.uk',
  'https://www.midlandstechleaders.co.uk',
];

const PROFILE_BASE = 'https://mtl.yaxy.uk/members/';

interface PublicMemberRow {
  id: number;
  name: string;
  role: string | null;
  organisation: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = request.headers.get('Origin') ?? '';
  const url = new URL(request.url);
  const requested = parseInt(url.searchParams.get('limit') ?? '6', 10);
  const limit = Math.min(Math.max(Number.isNaN(requested) ? 6 : requested, 1), 24);

  const { results } = await env.DB.prepare(
    `SELECT id, name, role, company AS organisation
       FROM members
      WHERE is_public = 1
        AND status = 'approved'
        AND name IS NOT NULL AND TRIM(name) <> ''
      ORDER BY created_at DESC
      LIMIT ?`,
  )
    .bind(limit)
    .all<PublicMemberRow>();

  const members = results.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    organisation: m.organisation,
    url: `${PROFILE_BASE}${m.id}`,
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
