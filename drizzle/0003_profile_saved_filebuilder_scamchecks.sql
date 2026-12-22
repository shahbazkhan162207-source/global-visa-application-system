CREATE TABLE user_profile (
  id INTEGER PRIMARY KEY,
  data_json TEXT NOT NULL DEFAULT '{}',
  cv_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE saved_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  title TEXT NOT NULL,
  deadline TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE file_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  status TEXT NOT NULL DEFAULT 'needed',
  expiry_date TEXT,
  note TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE scam_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  verdict TEXT NOT NULL,
  answers_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
