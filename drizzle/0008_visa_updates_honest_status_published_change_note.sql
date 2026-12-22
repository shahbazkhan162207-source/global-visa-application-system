ALTER TABLE visa_updates ADD COLUMN published_at integer;
--> statement-breakpoint
ALTER TABLE visa_updates ADD COLUMN change_note text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE visa_updates ADD COLUMN content_signature text NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE visa_updates SET status = 'archived', changed_at = NULL, change_note = 'Reclassified 20 Dec 2026: this official page only disappeared from capped search results. That is not a closure. Check the official page for its current status.' WHERE status = 'closed';
