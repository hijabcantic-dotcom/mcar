ALTER TABLE `crm_invites` ADD `request_id` text;--> statement-breakpoint
ALTER TABLE `crm_invites` ADD `locale` text DEFAULT 'en' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `crm_invite_request` ON `crm_invites` (`workspace_id`,`request_id`);