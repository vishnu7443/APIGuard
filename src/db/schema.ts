import { pgTable, uuid, text, timestamp, boolean, jsonb, integer, uniqueIndex, index } from 'drizzle-orm/pg-core';

export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  clerkOrgId: text('clerk_org_id').notNull().unique(),
  name: text('name').notNull(),
  stripeCustomerId: text('stripe_customer_id').unique(),
  stripeSubscriptionId: text('stripe_subscription_id').unique(),
  plan: text('plan').$type<'free' | 'pro' | 'enterprise'>().default('free').notNull(),
  planStatus: text('plan_status').$type<'active' | 'past_due' | 'canceled' | 'unpaid'>().default('active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  clerkUserId: text('clerk_user_id').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').$type<'owner' | 'viewer'>().default('viewer').notNull(),
  organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const apiKeys = pgTable('api_keys', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }).notNull(),
  name: text('name').notNull(),
  prefix: text('prefix').notNull(),
  hashedKey: text('hashed_key').notNull(),
  scopes: jsonb('scopes').$type<string[]>().default([]).notNull(),
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').default(true).notNull(),
  rateLimitOverride: integer('rate_limit_override'), // Custom rate limit in req/min override
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  prefixIdx: index('prefix_idx').on(table.prefix),
  hashedKeyIdx: uniqueIndex('hashed_key_idx').on(table.hashedKey),
}));

export const usageLogs = pgTable('usage_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  apiKeyId: uuid('api_key_id').references(() => apiKeys.id, { onDelete: 'cascade' }).notNull(),
  timestamp: timestamp('timestamp').notNull(),
  successCount: integer('success_count').default(0).notNull(),
  rateLimitedCount: integer('rate_limited_count').default(0).notNull(),
}, (table) => ({
  apiKeyTimeIdx: index('api_key_time_idx').on(table.apiKeyId, table.timestamp),
}));

export const idempotentEvents = pgTable('idempotent_events', {
  id: text('id').primaryKey(),
  processedAt: timestamp('processed_at').defaultNow().notNull(),
});
