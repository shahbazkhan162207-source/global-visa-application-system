CREATE TABLE user_account (
  id INTEGER PRIMARY KEY,
  cnic_hash TEXT NOT NULL,
  cnic_masked TEXT NOT NULL,
  mobile_hash TEXT NOT NULL,
  mobile_masked TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  recovery_key_hash TEXT NOT NULL,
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
CREATE TABLE user_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
