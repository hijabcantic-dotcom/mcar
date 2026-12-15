import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

export const workspaces = sqliteTable('crm_workspaces', {
 id:text('id').primaryKey(), name:text('name').notNull(), ownerUserId:text('owner_user_id').notNull(),
 revision:integer('revision').notNull().default(0), data:text('data').notNull(),
 lastMutation:text('last_mutation'), createdAt:integer('created_at').notNull(), updatedAt:integer('updated_at').notNull(),
});
export const members = sqliteTable('crm_members', {
 userId:text('user_id').primaryKey(), workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),
 role:text('role').notNull(), employeeId:text('employee_id'), name:text('name').notNull(), email:text('email').notNull(),
 locale:text('locale').notNull().default('zh'), active:integer('active').notNull().default(1),createdAt:integer('created_at').notNull(),
});
export const invites = sqliteTable('crm_invites', {
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),role:text('role').notNull().default('sales'),
 tokenHash:text('token_hash').notNull(),email:text('email').notNull(),name:text('name').notNull(),employeeId:text('employee_id').notNull(),
 requestId:text('request_id'),locale:text('locale').notNull().default('en'),
 expiresAt:integer('expires_at').notNull(),usedBy:text('used_by'),revoked:integer('revoked').notNull().default(0),createdAt:integer('created_at').notNull(),
},t=>[uniqueIndex('crm_invite_token').on(t.tokenHash),uniqueIndex('crm_invite_request').on(t.workspaceId,t.requestId)]);
export const trialViews = sqliteTable('crm_trial_views', {
 tokenHash:text('token_hash').primaryKey(),userId:text('user_id').notNull().references(()=>members.userId),
 employeeId:text('employee_id').notNull(),expiresAt:integer('expires_at').notNull(),
});
export const mutationReceipts = sqliteTable('crm_mutation_receipts', {
 id:text('id').primaryKey(),userId:text('user_id').notNull(),revision:integer('revision').notNull(),createdAt:integer('created_at').notNull(),
});
export const mailSettings=sqliteTable('crm_mail_settings',{
 workspaceId:text('workspace_id').primaryKey().references(()=>workspaces.id),fromAddress:text('from_address').notNull(),
 keyCipher:text('key_cipher'),webhookCipher:text('webhook_cipher'),updatedAt:integer('updated_at').notNull(),
});
export const mailJobs=sqliteTable('crm_mail_jobs',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),
 invitationId:text('invitation_id').references(()=>invites.id),status:text('status').notNull().default('pending'),
 payload:text('payload'),configHash:text('config_hash'),providerId:text('provider_id'),attempts:integer('attempts').notNull().default(0),
 leaseUntil:integer('lease_until').notNull().default(0),nextAttemptAt:integer('next_attempt_at').notNull().default(0),
 firstAttemptAt:integer('first_attempt_at'),lastCode:text('last_code'),eventAt:integer('event_at').notNull().default(0),
 createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),
});
export const mailEvents=sqliteTable('crm_mail_events',{
 id:text('id').primaryKey(),providerId:text('provider_id').notNull(),status:text('status').notNull(),at:integer('at').notNull(),
});
export const authAccounts=sqliteTable('crm_auth_accounts',{
 id:text('id').primaryKey(),email:text('email').notNull().unique(),name:text('name').notNull(),memberUserId:text('member_user_id').unique(),createdAt:integer('created_at').notNull(),
});
export const authSessions=sqliteTable('crm_auth_sessions',{
 tokenHash:text('token_hash').primaryKey(),accountId:text('account_id').notNull().references(()=>authAccounts.id),expiresAt:integer('expires_at').notNull(),createdAt:integer('created_at').notNull(),
});
export const authChallenges=sqliteTable('crm_auth_challenges',{
 id:text('id').primaryKey(),email:text('email').notNull(),name:text('name').notNull(),locale:text('locale').notNull(),codeHash:text('code_hash').notNull(),tokenHash:text('token_hash').notNull(),ipHash:text('ip_hash').notNull(),createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull(),attempts:integer('attempts').notNull().default(0),usedAt:integer('used_at'),
});
export const authConfig=sqliteTable('crm_auth_config',{
 id:integer('id').primaryKey(),clientId:text('client_id').notNull(),secretCipher:text('secret_cipher'),enabled:integer('enabled').notNull().default(0),
});
export const authGoogleStates=sqliteTable('crm_auth_google_states',{
 stateHash:text('state_hash').primaryKey(),binderHash:text('binder_hash').notNull(),verifierCipher:text('verifier_cipher').notNull(),nonce:text('nonce').notNull(),clientId:text('client_id').notNull(),locale:text('locale').notNull(),expiresAt:integer('expires_at').notNull(),usedAt:integer('used_at'),createdAt:integer('created_at').notNull(),ipHash:text('ip_hash').notNull(),
});
export const authGoogleIds=sqliteTable('crm_auth_google_ids',{
 subject:text('subject').primaryKey(),accountId:text('account_id').notNull().references(()=>authAccounts.id),
});
export const businessBackups=sqliteTable('crm_business_backups',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),revision:integer('revision').notNull(),data:text('data').notNull(),reason:text('reason').notNull(),actorUserId:text('actor_user_id').notNull(),createdAt:integer('created_at').notNull(),
});

export const intakeEntries=sqliteTable('crm_intake_entries',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),slug:text('slug').notNull().unique(),
 name:text('name').notNull(),channel:text('channel').notNull(),model:text('model').notNull().default(''),locale:text('locale').notNull().default('th'),
 active:integer('active').notNull().default(1),sampleMode:integer('sample_mode').notNull().default(1),createdBy:text('created_by').notNull(),requestId:text('request_id').notNull(),createdAt:integer('created_at').notNull(),
},t=>[uniqueIndex('crm_intake_entry_request').on(t.workspaceId,t.requestId)]);
export const intakeItems=sqliteTable('crm_intake_items',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),entryId:text('entry_id').references(()=>intakeEntries.id),
 sampleMode:integer('sample_mode').notNull().default(1),channel:text('channel').notNull(),kind:text('kind').notNull(),payload:text('payload').notNull(),rawText:text('raw_text').notNull().default(''),
 status:text('status').notNull().default('pending'),leadId:text('lead_id'),version:integer('version').notNull().default(1),
 createdBy:text('created_by').notNull(),requestId:text('request_id').notNull(),fingerprint:text('fingerprint').notNull(),ipHash:text('ip_hash').notNull().default(''),
 batchId:text('batch_id'),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),
},t=>[uniqueIndex('crm_intake_item_request').on(t.workspaceId,t.createdBy,t.requestId)]);
export const intakeBatches=sqliteTable('crm_intake_batches',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().references(()=>workspaces.id),createdBy:text('created_by').notNull(),fingerprint:text('fingerprint').notNull(),summary:text('summary').notNull(),createdAt:integer('created_at').notNull(),
});

export const lineConnections=sqliteTable('crm_line_connections',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull().unique().references(()=>workspaces.id),botId:text('bot_id').notNull().unique(),name:text('name').notNull(),basicId:text('basic_id').notNull().default(''),
 secretCipher:text('secret_cipher').notNull(),tokenCipher:text('token_cipher').notNull(),enabled:integer('enabled').notNull().default(0),sampleMode:integer('sample_mode').notNull().default(1),verifiedAt:integer('verified_at'),receivedAt:integer('received_at'),updatedAt:integer('updated_at').notNull(),
});
export const lineThreads=sqliteTable('crm_line_threads',{
 id:text('id').primaryKey(),connectionId:text('connection_id').notNull().references(()=>lineConnections.id),sampleMode:integer('sample_mode').notNull(),userId:text('user_id').notNull(),intakeId:text('intake_id').notNull().unique().references(()=>intakeItems.id),createdAt:integer('created_at').notNull(),
},t=>[uniqueIndex('crm_line_customer').on(t.connectionId,t.sampleMode,t.userId)]);
export const lineMessages=sqliteTable('crm_line_messages',{
 id:text('id').primaryKey(),connectionId:text('connection_id').notNull().references(()=>lineConnections.id),sampleMode:integer('sample_mode').notNull(),intakeId:text('intake_id').references(()=>intakeItems.id),userId:text('user_id').notNull(),messageId:text('message_id').notNull(),eventId:text('event_id').notNull(),type:text('type').notNull(),body:text('body').notNull().default(''),withdrawn:integer('withdrawn').notNull().default(0),sentAt:integer('sent_at').notNull(),receivedAt:integer('received_at').notNull(),
},t=>[uniqueIndex('crm_line_message_key').on(t.connectionId,t.sampleMode,t.messageId),index('crm_line_message_intake').on(t.intakeId,t.sentAt)]);
export const lineEvents=sqliteTable('crm_line_events',{
 id:text('id').primaryKey(),connectionId:text('connection_id').notNull().references(()=>lineConnections.id),applied:integer('applied').notNull().default(0),createdAt:integer('created_at').notNull(),
});

export const pilotApplications=sqliteTable('crm_pilot_applications',{
 id:text('id').primaryKey(),payloadHash:text('payload_hash').notNull(),dealership:text('dealership').notNull(),
 contactName:text('contact_name').notNull(),email:text('email').notNull(),phone:text('phone').notNull().default(''),
 city:text('city').notNull(),kind:text('kind').notNull(),teamSize:text('team_size').notNull(),enquiries:text('enquiries').notNull(),
 tools:text('tools').notNull(),goal:text('goal').notNull().default(''),locale:text('locale').notNull(),
 termsVersion:text('terms_version').notNull(),ipHash:text('ip_hash').notNull(),status:text('status').notNull().default('new'),
 version:integer('version').notNull().default(1),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),
 utmSource:text('utm_source').default(''),utmMedium:text('utm_medium').default(''),utmCampaign:text('utm_campaign').default(''),
},t=>[index('crm_pilot_application_created').on(t.createdAt),index('crm_pilot_application_email').on(t.email,t.createdAt),index('crm_pilot_application_ip').on(t.ipHash,t.createdAt)]);
export const pilotFunnelDaily=sqliteTable('crm_pilot_funnel_daily',{
 id:text('id').primaryKey(),day:text('day').notNull(),event:text('event').notNull(),lang:text('lang').notNull(),
 utmSource:text('utm_source').notNull().default(''),count:integer('count').notNull().default(0),
 updatedAt:integer('updated_at').notNull(),
},t=>[index('crm_pilot_funnel_day').on(t.day)]);
export const authEvents=sqliteTable('crm_auth_events',{
 id:text('id').primaryKey(),stage:text('stage').notNull(),reason:text('reason').notNull(),providerStatus:integer('provider_status'),
 requestRef:text('request_ref').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('crm_auth_event_created').on(t.createdAt)]);

export const billingSubscriptions=sqliteTable('crm_billing_subscriptions',{
 workspaceId:text('workspace_id').primaryKey().references(()=>workspaces.id),provider:text('provider').notNull(),providerSubscriptionId:text('provider_subscription_id').unique(),
 managerEmail:text('manager_email'),plan:text('plan').notNull(),interval:text('interval').notNull(),status:text('status').notNull(),nextBilledAt:text('next_billed_at'),
 graceUntil:integer('grace_until'),lastEventAt:integer('last_event_at').notNull().default(0),createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),
});
export const billingEvents=sqliteTable('crm_billing_events',{
 provider:text('provider').notNull(),eventId:text('event_id').notNull(),eventType:text('event_type').notNull(),occurredAt:integer('occurred_at').notNull(),processedAt:integer('processed_at').notNull(),
},t=>[uniqueIndex('crm_billing_events_provider_event').on(t.provider,t.eventId)]);
