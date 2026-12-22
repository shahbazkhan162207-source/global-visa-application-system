ALTER TABLE applications ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE checklist_items ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE user_profile ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE saved_items ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE file_items ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE scam_checks ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE user_vault ADD COLUMN account_id INTEGER;
--> statement-breakpoint
ALTER TABLE user_sessions ADD COLUMN account_id INTEGER;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS user_account_cnic_hash_unique ON user_account (cnic_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS user_account_gmail_hash_unique ON user_account (gmail_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS user_profile_account_unique ON user_profile (account_id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS user_vault_account_unique ON user_vault (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS applications_account_idx ON applications (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS checklist_items_account_idx ON checklist_items (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS saved_items_account_idx ON saved_items (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS file_items_account_idx ON file_items (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS scam_checks_account_idx ON scam_checks (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS user_sessions_account_idx ON user_sessions (account_id);
