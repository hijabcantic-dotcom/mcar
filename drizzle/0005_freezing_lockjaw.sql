CREATE TABLE `crm_intake_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`created_by` text NOT NULL,
	`fingerprint` text NOT NULL,
	`summary` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `crm_workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `crm_intake_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`channel` text NOT NULL,
	`model` text DEFAULT '' NOT NULL,
	`locale` text DEFAULT 'th' NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`sample_mode` integer DEFAULT 1 NOT NULL,
	`created_by` text NOT NULL,
	`request_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `crm_workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `crm_intake_entries_slug_unique` ON `crm_intake_entries` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `crm_intake_entry_request` ON `crm_intake_entries` (`workspace_id`,`request_id`);--> statement-breakpoint
CREATE TABLE `crm_intake_items` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`entry_id` text,
	`sample_mode` integer DEFAULT 1 NOT NULL,
	`channel` text NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`raw_text` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`lead_id` text,
	`version` integer DEFAULT 1 NOT NULL,
	`created_by` text NOT NULL,
	`request_id` text NOT NULL,
	`fingerprint` text NOT NULL,
	`ip_hash` text DEFAULT '' NOT NULL,
	`batch_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `crm_workspaces`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`entry_id`) REFERENCES `crm_intake_entries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `crm_intake_item_request` ON `crm_intake_items` (`workspace_id`,`created_by`,`request_id`);