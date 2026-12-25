CREATE TABLE email_subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  email_hash TEXT NOT NULL,
  email_masked TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'study',
  destination TEXT NOT NULL DEFAULT '',
  nationality TEXT NOT NULL DEFAULT '',
  criteria_json TEXT NOT NULL DEFAULT '{}',
  group_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  consent_at INTEGER NOT NULL,
  unsubscribe_token_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX email_subscribers_email_hash_idx ON email_subscribers (email_hash);
--> statement-breakpoint
CREATE INDEX email_subscribers_group_idx ON email_subscribers (group_key, status);
--> statement-breakpoint
CREATE TABLE followup_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscriber_id INTEGER NOT NULL,
  group_key TEXT NOT NULL,
  template_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_provider',
  scheduled_at INTEGER NOT NULL,
  sent_at INTEGER,
  error TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX followup_queue_status_idx ON followup_queue (status, scheduled_at);
