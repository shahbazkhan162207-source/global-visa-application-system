ALTER TABLE user_account ADD COLUMN apple_subject_hash TEXT;
--> statement-breakpoint
CREATE TABLE inbox_reads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  update_key TEXT NOT NULL,
  read_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX inbox_reads_account_update_unique ON inbox_reads (account_id, update_key);
--> statement-breakpoint
CREATE INDEX inbox_reads_account_idx ON inbox_reads (account_id);
