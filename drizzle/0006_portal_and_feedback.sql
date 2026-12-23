-- These tables already exist in production, where they were created with the
-- access code, staff and feedback pages. Needed for a new or staging database.
CREATE TABLE IF NOT EXISTS `access_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`label` text DEFAULT '' NOT NULL,
	`code_hash` text NOT NULL UNIQUE,
	`expires_at` integer NOT NULL,
	`max_uses` integer DEFAULT 1 NOT NULL,
	`uses` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`created_by` text DEFAULT 'admin' NOT NULL,
	`revoked_at` integer,
	`last_used_at` integer
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `staff_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`portal_label` text DEFAULT '' NOT NULL,
	`area` text NOT NULL,
	`severity` text DEFAULT 'normal' NOT NULL,
	`title` text NOT NULL,
	`details` text NOT NULL,
	`page_url` text,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `feedback_responses` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text,
	`site_easy` text,
	`lesson_easy` text,
	`technical` text,
	`device` text,
	`child_lesson` text,
	`child_opinion` text,
	`recommend` text,
	`worked_well` text,
	`fix_first` text,
	`created_at` integer NOT NULL,
	`source` text
);
