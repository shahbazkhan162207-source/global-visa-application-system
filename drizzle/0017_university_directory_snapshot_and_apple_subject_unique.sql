CREATE TABLE IF NOT EXISTS university_directory_snapshot (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  source_url TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  record_count INTEGER NOT NULL CHECK (record_count >= 0),
  country_count INTEGER NOT NULL CHECK (country_count >= 0),
  checksum TEXT NOT NULL,
  payload_json TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS user_account_apple_subject_unique ON user_account (apple_subject_hash);
