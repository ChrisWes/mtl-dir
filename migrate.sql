-- Monthly "finish your profile" nudge: when each member was last nudged
ALTER TABLE members ADD COLUMN nudge_sent_at DATETIME;
