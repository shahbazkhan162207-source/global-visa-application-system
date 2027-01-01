CREATE TABLE automation_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'visa',
  kind TEXT NOT NULL DEFAULT 'watchlist',
  enabled INTEGER NOT NULL DEFAULT 1,
  open_until TEXT,
  verified_at TEXT,
  last_checked_at INTEGER,
  last_ok_at INTEGER,
  last_status TEXT NOT NULL DEFAULT 'never_checked',
  http_status INTEGER,
  final_url TEXT NOT NULL DEFAULT '',
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  last_signature TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX automation_sources_url_unique ON automation_sources (url);
--> statement-breakpoint
CREATE INDEX automation_sources_status_idx ON automation_sources (last_status, category);
--> statement-breakpoint
CREATE TABLE automation_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trigger TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'running',
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  sources_checked INTEGER NOT NULL DEFAULT 0,
  sources_ok INTEGER NOT NULL DEFAULT 0,
  sources_failed INTEGER NOT NULL DEFAULT 0,
  search_queries INTEGER NOT NULL DEFAULT 0,
  search_failed INTEGER NOT NULL DEFAULT 0,
  duplicates_dropped INTEGER NOT NULL DEFAULT 0,
  new_count INTEGER NOT NULL DEFAULT 0,
  changed_count INTEGER NOT NULL DEFAULT 0,
  closed_count INTEGER NOT NULL DEFAULT 0,
  drafts_created INTEGER NOT NULL DEFAULT 0,
  auto_published INTEGER NOT NULL DEFAULT 0,
  queued_emails INTEGER NOT NULL DEFAULT 0,
  inbox_matched INTEGER NOT NULL DEFAULT 0,
  error TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}'
);
--> statement-breakpoint
CREATE INDEX automation_runs_started_idx ON automation_runs (started_at);
--> statement-breakpoint
CREATE TABLE automation_review_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'guide_card',
  title TEXT NOT NULL,
  snippet TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'visa',
  country TEXT NOT NULL DEFAULT '',
  deadline_text TEXT NOT NULL DEFAULT '',
  deadline_date TEXT,
  fee_text TEXT NOT NULL DEFAULT '',
  confidence TEXT NOT NULL DEFAULT 'low',
  status TEXT NOT NULL DEFAULT 'pending',
  reason TEXT NOT NULL DEFAULT '',
  signature TEXT NOT NULL DEFAULT '',
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  decided_at INTEGER
);
--> statement-breakpoint
CREATE UNIQUE INDEX automation_review_dedupe_unique ON automation_review_items (dedupe_key);
--> statement-breakpoint
CREATE INDEX automation_review_status_idx ON automation_review_items (status, category, last_seen_at);
