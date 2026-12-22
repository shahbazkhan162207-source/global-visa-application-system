ALTER TABLE visa_updates ADD COLUMN category TEXT NOT NULL DEFAULT 'visa';
--> statement-breakpoint
ALTER TABLE visa_updates ADD COLUMN status TEXT NOT NULL DEFAULT 'current';
