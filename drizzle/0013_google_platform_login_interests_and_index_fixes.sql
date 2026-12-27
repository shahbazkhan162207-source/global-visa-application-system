DELETE FROM saved_items WHERE account_id IS NOT NULL AND id NOT IN (SELECT MIN(id) FROM saved_items WHERE account_id IS NOT NULL GROUP BY account_id, kind, ref_id);
--> statement-breakpoint
DELETE FROM user_sessions WHERE id NOT IN (SELECT MIN(id) FROM user_sessions GROUP BY token_hash);
--> statement-breakpoint
DELETE FROM email_subscribers WHERE id NOT IN (SELECT MIN(id) FROM email_subscribers GROUP BY unsubscribe_token_hash);
--> statement-breakpoint
CREATE TABLE user_account_new (
  id INTEGER PRIMARY KEY,
  auth_provider TEXT NOT NULL DEFAULT 'password',
  google_subject_hash TEXT,
  platform_subject_hash TEXT,
  email_hash TEXT,
  email_masked TEXT,
  display_name TEXT NOT NULL DEFAULT '',
  last_login_at INTEGER,
  cnic_hash TEXT,
  cnic_masked TEXT NOT NULL DEFAULT '',
  mobile_hash TEXT,
  mobile_masked TEXT NOT NULL DEFAULT '',
  password_salt TEXT,
  password_hash TEXT,
  recovery_key_hash TEXT,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  recovery_code_hash TEXT,
  recovery_code_expires INTEGER,
  recovery_attempts INTEGER NOT NULL DEFAULT 0,
  gmail_hash TEXT,
  gmail_masked TEXT,
  gmail_verified INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO user_account_new (id, auth_provider, cnic_hash, cnic_masked, mobile_hash, mobile_masked, password_salt, password_hash, recovery_key_hash, failed_attempts, locked_until, recovery_code_hash, recovery_code_expires, recovery_attempts, gmail_hash, gmail_masked, gmail_verified, created_at, updated_at)
SELECT id, 'password', cnic_hash, cnic_masked, mobile_hash, mobile_masked, password_salt, password_hash, recovery_key_hash, failed_attempts, locked_until, recovery_code_hash, recovery_code_expires, recovery_attempts, gmail_hash, gmail_masked, gmail_verified, created_at, updated_at FROM user_account;
--> statement-breakpoint
DROP TABLE user_account;
--> statement-breakpoint
ALTER TABLE user_account_new RENAME TO user_account;
--> statement-breakpoint
CREATE UNIQUE INDEX user_account_cnic_hash_unique ON user_account (cnic_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX user_account_gmail_hash_unique ON user_account (gmail_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX user_account_google_subject_unique ON user_account (google_subject_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX user_account_platform_subject_unique ON user_account (platform_subject_hash);
--> statement-breakpoint
CREATE INDEX user_account_email_hash_idx ON user_account (email_hash);
--> statement-breakpoint
CREATE TABLE user_interests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  purpose TEXT NOT NULL,
  destination TEXT NOT NULL DEFAULT '',
  home_country TEXT NOT NULL DEFAULT '',
  group_key TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  alert_consent INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX user_interests_account_group_unique ON user_interests (account_id, group_key);
--> statement-breakpoint
CREATE INDEX user_interests_group_idx ON user_interests (group_key);
--> statement-breakpoint
CREATE UNIQUE INDEX saved_items_account_kind_ref_unique ON saved_items (account_id, kind, ref_id);
--> statement-breakpoint
DROP INDEX IF EXISTS saved_items_account_idx;
--> statement-breakpoint
CREATE INDEX checklist_items_account_sort_idx ON checklist_items (account_id, sort_order);
--> statement-breakpoint
DROP INDEX IF EXISTS checklist_items_account_idx;
--> statement-breakpoint
CREATE INDEX file_items_account_sort_idx ON file_items (account_id, sort_order);
--> statement-breakpoint
DROP INDEX IF EXISTS file_items_account_idx;
--> statement-breakpoint
CREATE INDEX scam_checks_account_id_idx ON scam_checks (account_id, id);
--> statement-breakpoint
DROP INDEX IF EXISTS scam_checks_account_idx;
--> statement-breakpoint
CREATE INDEX applications_purpose_idx ON applications (purpose);
--> statement-breakpoint
CREATE UNIQUE INDEX user_sessions_token_unique ON user_sessions (token_hash);
--> statement-breakpoint
DROP INDEX IF EXISTS user_sessions_token_idx;
--> statement-breakpoint
CREATE UNIQUE INDEX email_subscribers_unsub_unique ON email_subscribers (unsubscribe_token_hash);
--> statement-breakpoint
DROP INDEX IF EXISTS email_subscribers_unsub_idx;
--> statement-breakpoint
DROP INDEX IF EXISTS email_subscribers_hash_idx;
--> statement-breakpoint
DROP INDEX IF EXISTS email_subscribers_group_status_idx;
--> statement-breakpoint
CREATE INDEX followup_queue_group_template_status_idx ON followup_queue (group_key, template_key, status);
--> statement-breakpoint
DROP INDEX IF EXISTS followup_queue_status_schedule_idx;
--> statement-breakpoint
DROP INDEX IF EXISTS applications_account_idx;
--> statement-breakpoint
DROP INDEX IF EXISTS user_profile_account_idx;
--> statement-breakpoint
DROP INDEX IF EXISTS user_vault_account_idx;
