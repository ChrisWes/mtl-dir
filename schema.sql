CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  bio TEXT,
  location TEXT,
  company TEXT,
  role TEXT,
  tech_stack TEXT DEFAULT '[]',
  ask_me_about TEXT DEFAULT '[]',
  contact_email TEXT,
  secondary_email TEXT,
  linkedin_url TEXT,
  twitter_url TEXT,
  website_url TEXT,
  avatar_url TEXT,
  consent_given INTEGER NOT NULL DEFAULT 0,
  high_contrast INTEGER NOT NULL DEFAULT 0,
  access_restricted INTEGER NOT NULL DEFAULT 0,
  is_public INTEGER NOT NULL DEFAULT 1,
  is_governance INTEGER NOT NULL DEFAULT 0,
  open_to_roles INTEGER NOT NULL DEFAULT 0,
  employment_status TEXT,
  nudge_sent_at DATETIME,
  newsletter INTEGER NOT NULL DEFAULT 1,
  newsletter_token TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS candidate_profiles (
  member_id INTEGER PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  roles_sought TEXT,
  work_types TEXT NOT NULL DEFAULT '[]',
  work_arrangements TEXT NOT NULL DEFAULT '[]',
  work_locations TEXT NOT NULL DEFAULT '[]',
  notice_period TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  day_rate_min INTEGER,
  day_rate_max INTEGER,
  recruiter_visibility TEXT NOT NULL DEFAULT 'anonymous',
  confirmed_at DATETIME,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ref TEXT,
  reminder_sent_at DATETIME,
  confirm_token TEXT,
  outside_ir35_only INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_candidate_profiles_confirm_token ON candidate_profiles(confirm_token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_candidate_profiles_ref ON candidate_profiles(ref);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);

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

CREATE TABLE IF NOT EXISTS recruiter_login_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  ip TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_recruiter_login_codes_email ON recruiter_login_codes(email, created_at);
CREATE INDEX IF NOT EXISTS idx_recruiter_login_codes_ip ON recruiter_login_codes(ip, created_at);

CREATE TABLE IF NOT EXISTS introductions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recruiter_id INTEGER NOT NULL REFERENCES recruiters(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_introductions_recruiter ON introductions(recruiter_id, created_at);

-- The only source of candidate data for recruiter code. Anonymous candidates
-- have no name, current role, employer, home location or contact details.
DROP VIEW IF EXISTS recruiter_candidates;
CREATE VIEW recruiter_candidates AS
SELECT
  c.ref,
  c.recruiter_visibility,
  c.roles_sought, c.work_types, c.work_arrangements, c.work_locations, c.notice_period,
  c.salary_min, c.salary_max, c.day_rate_min, c.day_rate_max, c.outside_ir35_only,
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

-- Personal link for unsubscribing from the member newsletter
CREATE UNIQUE INDEX IF NOT EXISTS idx_members_newsletter_token ON members(newsletter_token);
