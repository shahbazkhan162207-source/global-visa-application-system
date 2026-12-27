CREATE INDEX IF NOT EXISTS checklist_items_account_idx ON checklist_items (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS user_profile_account_idx ON user_profile (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS saved_items_account_idx ON saved_items (account_id, kind, ref_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS file_items_account_idx ON file_items (account_id, sort_order);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS scam_checks_account_idx ON scam_checks (account_id, id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS user_vault_account_idx ON user_vault (account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS email_subscribers_hash_idx ON email_subscribers (email_hash);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS email_subscribers_group_status_idx ON email_subscribers (group_key, status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS email_subscribers_unsub_idx ON email_subscribers (unsubscribe_token_hash);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS followup_queue_subscriber_status_idx ON followup_queue (subscriber_id, status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS followup_queue_status_schedule_idx ON followup_queue (status, scheduled_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS visa_updates_fetched_idx ON visa_updates (fetched_at);
