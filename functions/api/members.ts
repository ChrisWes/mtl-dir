import { Env, getSessionUser, json, parseTechStack } from './_shared';
import { memberView } from './_candidate';

// The member directory, as seen by another signed-in member.
//
// Only fields meant for other members are selected, never SELECT *: login
// emails, settings and anything added later stay private unless listed here.
// Members who haven't completed their profile see names and photos only,
// matching what the app shows them.

interface DirectoryRow {
  id: number;
  name: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  role: string | null;
  tech_stack: string;
  ask_me_about: string;
  contact_email: string | null;
  secondary_email: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  website_url: string | null;
  avatar_url: string | null;
  employment_status: string | null;
  open_to_roles: number;
  updated_at: string | null;
  roles_sought: string | null;
  work_types: string | null;
  work_arrangements: string | null;
  work_locations: string | null;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  const user = await getSessionUser(request, env);
  if (!user) return json({ error: 'Unauthorized' }, 401);
  if (user.status !== 'approved') return json({ error: 'Forbidden' }, 403);

  const hasFullAccess = !user.access_restricted && !!(user.company && user.location);

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() ?? '';
  const roleFilter = searchParams.get('role')?.trim() ?? '';
  const techFilter = searchParams.get('tech')?.trim() ?? '';

  // Candidate pay and notice period are deliberately not selected here
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.name, m.bio, m.location, m.company, m.role, m.tech_stack, m.ask_me_about,
            m.contact_email, m.secondary_email, m.linkedin_url, m.twitter_url, m.website_url,
            m.avatar_url, m.employment_status, m.open_to_roles, m.updated_at,
            c.roles_sought, c.work_types, c.work_arrangements, c.work_locations
     FROM members m
     LEFT JOIN candidate_profiles c ON c.member_id = m.id
     WHERE m.status = 'approved'
     ORDER BY LOWER(COALESCE(m.name, m.email)) ASC`,
  ).all<DirectoryRow>();

  let members = (results ?? []).map((m) => {
    const open = m.open_to_roles === 1;
    return {
      id: m.id,
      name: m.name,
      bio: m.bio,
      location: m.location,
      company: m.company,
      role: m.role,
      tech_stack: parseTechStack(m.tech_stack),
      ask_me_about: parseTechStack(m.ask_me_about),
      contact_email: m.contact_email,
      secondary_email: m.secondary_email,
      linkedin_url: m.linkedin_url,
      twitter_url: m.twitter_url,
      website_url: m.website_url,
      avatar_url: m.avatar_url,
      employment_status: m.employment_status,
      open_to_roles: open,
      candidate: open ? memberView({
        roles_sought: m.roles_sought,
        work_types: m.work_types ?? '[]',
        work_arrangements: m.work_arrangements ?? '[]',
        work_locations: m.work_locations ?? '[]',
      }) : null,
      updated_at: m.updated_at,
    };
  });

  if (q) {
    const lower = q.toLowerCase();
    members = members.filter(
      (m) =>
        m.name?.toLowerCase().includes(lower) ||
        m.bio?.toLowerCase().includes(lower) ||
        m.company?.toLowerCase().includes(lower) ||
        m.role?.toLowerCase().includes(lower),
    );
  }

  if (roleFilter) {
    members = members.filter((m) => m.role === roleFilter);
  }

  if (techFilter) {
    members = members.filter((m) => m.tech_stack.includes(techFilter));
  }

  if (!hasFullAccess) {
    return json({ members: members.map((m) => ({ id: m.id, name: m.name, avatar_url: m.avatar_url })) });
  }

  return json({ members });
};
