CREATE TABLE user_vault (
  id INTEGER PRIMARY KEY,
  ciphertext TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);
