import type { Env } from '../_shared';

// Public, unauthenticated list of the governance team for the
// midlandstechleaders.co.uk homepage. Membership is set by the admin only.
// Returns name and role only: never emails, contact details or other fields.

const ALLOWED_ORIGINS = [
  'https://midlandstechleaders.co.uk',
  'https://www.midlandstechleaders.co.uk',
];

interface GovernanceRow {
  name: string;
  role: string | null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const origin = request.headers.get('Origin') ?? '';

  const { results } = await env.DB.prepare(
    `SELECT name, role
       FROM members
      WHERE is_governance = 1
        AND status = 'approved'
        AND name IS NOT NULL AND TRIM(name) <> ''
      ORDER BY LOWER(name) ASC`,
  ).all<GovernanceRow>();

  const team = results.map((m) => ({
    name: m.name,
    role: m.role && m.role.trim() ? m.role : null,
  }));

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300',
    Vary: 'Origin',
  };
  if (ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return new Response(JSON.stringify({ team }), { headers });
};
