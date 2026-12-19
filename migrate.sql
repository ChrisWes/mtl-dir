-- Recruiter sign-in codes: one-time 6-digit codes sent by email.
-- Only a hash of each code is stored.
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
