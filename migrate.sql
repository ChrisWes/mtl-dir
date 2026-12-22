-- Member newsletter: subscribed flag (on by default) and a personal unsubscribe token
ALTER TABLE members ADD COLUMN newsletter INTEGER NOT NULL DEFAULT 1;
ALTER TABLE members ADD COLUMN newsletter_token TEXT;
UPDATE members SET newsletter_token = lower(hex(randomblob(24))) WHERE newsletter_token IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_members_newsletter_token ON members(newsletter_token);
