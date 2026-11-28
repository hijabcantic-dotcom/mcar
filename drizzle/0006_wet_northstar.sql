CREATE TABLE `crm_line_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`bot_id` text NOT NULL,
	`name` text NOT NULL,
	`basic_id` text DEFAULT '' NOT NULL,
	`secret_cipher` text NOT NULL,
	`token_cipher` text NOT NULL,
	`enabled` integer DEFAULT 0 NOT NULL,
	`sample_mode` integer DEFAULT 1 NOT NULL,
	`verified_at` integer,
	`received_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `crm_workspaces`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `crm_line_connections_workspace_id_unique` ON `crm_line_connections` (`workspace_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `crm_line_connections_bot_id_unique` ON `crm_line_connections` (`bot_id`);--> statement-breakpoint
CREATE TABLE `crm_line_events` (
	`id` text PRIMARY KEY NOT NULL,
	`connection_id` text NOT NULL,
	`applied` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`connection_id`) REFERENCES `crm_line_connections`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `crm_line_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`connection_id` text NOT NULL,
	`sample_mode` integer NOT NULL,
	`intake_id` text,
	`user_id` text NOT NULL,
	`message_id` text NOT NULL,
	`event_id` text NOT NULL,
	`type` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`withdrawn` integer DEFAULT 0 NOT NULL,
	`sent_at` integer NOT NULL,
	`received_at` integer NOT NULL,
	FOREIGN KEY (`connection_id`) REFERENCES `crm_line_connections`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`intake_id`) REFERENCES `crm_intake_items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `crm_line_message_key` ON `crm_line_messages` (`connection_id`,`sample_mode`,`message_id`);--> statement-breakpoint
CREATE TABLE `crm_line_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`connection_id` text NOT NULL,
	`sample_mode` integer NOT NULL,
	`user_id` text NOT NULL,
	`intake_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`connection_id`) REFERENCES `crm_line_connections`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`intake_id`) REFERENCES `crm_intake_items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `crm_line_threads_intake_id_unique` ON `crm_line_threads` (`intake_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `crm_line_customer` ON `crm_line_threads` (`connection_id`,`sample_mode`,`user_id`);