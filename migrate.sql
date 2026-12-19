-- Task 6 step 1: "Open to new roles" switch and optional candidate details.
-- Candidate details live in their own table so pay data is only read by code written to share it.
ALTER TABLE members ADD COLUMN open_to_roles INTEGER NOT NULL DEFAULT 0;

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
