CREATE TABLE `crm_auth_events` (
	`id` text PRIMARY KEY NOT NULL,
	`stage` text NOT NULL,
	`reason` text NOT NULL,
	`provider_status` integer,
	`request_ref` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `crm_auth_event_created` ON `crm_auth_events` (`created_at`);--> statement-breakpoint
CREATE TABLE `crm_pilot_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`payload_hash` text NOT NULL,
	`dealership` text NOT NULL,
	`contact_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`city` text NOT NULL,
	`kind` text NOT NULL,
	`team_size` text NOT NULL,
	`enquiries` text NOT NULL,
	`tools` text NOT NULL,
	`goal` text DEFAULT '' NOT NULL,
	`locale` text NOT NULL,
	`terms_version` text NOT NULL,
	`ip_hash` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `crm_pilot_application_created` ON `crm_pilot_applications` (`created_at`);--> statement-breakpoint
CREATE INDEX `crm_pilot_application_email` ON `crm_pilot_applications` (`email`,`created_at`);--> statement-breakpoint
CREATE INDEX `crm_pilot_application_ip` ON `crm_pilot_applications` (`ip_hash`,`created_at`);