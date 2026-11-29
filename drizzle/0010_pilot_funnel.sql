CREATE TABLE IF NOT EXISTS `crm_pilot_funnel_daily` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`event` text NOT NULL,
	`lang` text NOT NULL,
	`utm_source` text DEFAULT '' NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `crm_pilot_funnel_day` ON `crm_pilot_funnel_daily` (`day`);
