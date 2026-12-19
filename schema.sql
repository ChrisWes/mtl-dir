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
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
