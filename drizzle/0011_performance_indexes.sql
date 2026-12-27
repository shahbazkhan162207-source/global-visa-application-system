CREATE INDEX IF NOT EXISTS checklist_items_application_idx ON checklist_items (application_id, sort_order);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS applications_account_updated_idx ON applications (account_id, updated_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS user_sessions_token_idx ON user_sessions (token_hash);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS visa_updates_url_idx ON visa_updates (url);
