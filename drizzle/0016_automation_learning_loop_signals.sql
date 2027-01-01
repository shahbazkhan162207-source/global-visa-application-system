ALTER TABLE automation_sources ADD COLUMN change_count INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE automation_sources ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE automation_signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  signal_key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX automation_signals_day_key_unique ON automation_signals (day, signal_key);
--> statement-breakpoint
CREATE INDEX automation_signals_key_idx ON automation_signals (signal_key, day);
--> statement-breakpoint
CREATE TABLE automation_learnings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  evidence_json TEXT NOT NULL DEFAULT '{}',
  action_taken TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'observed',
  test_result TEXT NOT NULL DEFAULT '',
  rollback_note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX automation_learnings_dedupe_unique ON automation_learnings (dedupe_key);
--> statement-breakpoint
CREATE INDEX automation_learnings_status_idx ON automation_learnings (status, kind, updated_at);
