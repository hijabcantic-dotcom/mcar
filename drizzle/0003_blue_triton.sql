CREATE TABLE `crm_auth_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`member_user_id` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `crm_auth_accounts_email_unique` ON `crm_auth_accounts` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `crm_auth_accounts_member_user_id_unique` ON `crm_auth_accounts` (`member_user_id`);--> statement-breakpoint
CREATE TABLE `crm_auth_challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`locale` text NOT NULL,
	`code_hash` text NOT NULL,
	`token_hash` text NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`used_at` integer
);
--> statement-breakpoint
CREATE TABLE `crm_auth_config` (
	`id` integer PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`secret_cipher` text,
	`enabled` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `crm_auth_google_ids` (
	`subject` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `crm_auth_accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `crm_auth_google_states` (
	`state_hash` text PRIMARY KEY NOT NULL,
	`binder_hash` text NOT NULL,
	`verifier_cipher` text NOT NULL,
	`nonce` text NOT NULL,
	`client_id` text NOT NULL,
	`locale` text NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer NOT NULL,
	`ip_hash` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `crm_auth_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `crm_auth_accounts`(`id`) ON UPDATE no action ON DELETE no action
);
