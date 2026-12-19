-- Task 6 step 3: "Open to new roles" lapses 90 days after the member last
-- confirmed it, with a reminder email at 80 days.
ALTER TABLE candidate_profiles ADD COLUMN reminder_sent_at DATETIME;
ALTER TABLE candidate_profiles ADD COLUMN confirm_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_candidate_profiles_confirm_token ON candidate_profiles(confirm_token);
-- Anyone without a confirmation date counts from their last update
UPDATE candidate_profiles SET confirmed_at = updated_at WHERE confirmed_at IS NULL;

-- "Do not consider me for contract roles inside IR35" (recruiters can see and filter on it)
ALTER TABLE candidate_profiles ADD COLUMN outside_ir35_only INTEGER NOT NULL DEFAULT 0;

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
