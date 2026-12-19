-- Task 6 step 2: recruiter accounts and introductions.
-- Recruiters are kept entirely apart from members: their own table and sessions.

CREATE TABLE IF NOT EXISTS recruiters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  agency TEXT,
  linkedin_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  terms_accepted_at DATETIME,
  access_until DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS recruiter_sessions (
  id TEXT PRIMARY KEY,
  recruiter_id INTEGER NOT NULL REFERENCES recruiters(id) ON DELETE CASCADE,
  expires_at DATETIME NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_recruiter_sessions_recruiter ON recruiter_sessions(recruiter_id);

CREATE TABLE IF NOT EXISTS introductions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recruiter_id INTEGER NOT NULL REFERENCES recruiters(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_introductions_recruiter ON introductions(recruiter_id, created_at);

-- A random reference code per candidate, shown to recruiters instead of the member ID
ALTER TABLE candidate_profiles ADD COLUMN ref TEXT;
UPDATE candidate_profiles SET ref = upper(hex(randomblob(4))) WHERE ref IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_candidate_profiles_ref ON candidate_profiles(ref);

-- The only source of candidate data for recruiter code. Anonymous candidates
-- have no name, current role, employer, home location or contact details.
DROP VIEW IF EXISTS recruiter_candidates;
CREATE VIEW recruiter_candidates AS
SELECT
  c.ref,
  c.recruiter_visibility,
  c.roles_sought, c.work_types, c.work_arrangements, c.work_locations, c.notice_period,
  c.salary_min, c.salary_max, c.day_rate_min, c.day_rate_max,
  COALESCE(c.confirmed_at, c.updated_at) AS updated_at,
  CASE WHEN c.recruiter_visibility = 'named' THEN m.name END AS name,
  CASE WHEN c.recruiter_visibility = 'named' THEN m.role END AS current_role,
  CASE WHEN c.recruiter_visibility = 'named' THEN m.company END AS company,
  CASE WHEN c.recruiter_visibility = 'named' THEN m.location END AS location,
  CASE WHEN c.recruiter_visibility = 'named' THEN m.linkedin_url END AS linkedin_url,
  CASE WHEN c.recruiter_visibility = 'named' THEN m.contact_email END AS contact_email
FROM candidate_profiles c
JOIN members m ON m.id = c.member_id
WHERE m.status = 'approved' AND m.consent_given = 1 AND m.open_to_roles = 1 AND c.ref IS NOT NULL;
