import { boolean, doublePrecision, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const exposureSources = pgTable('exposure_sources', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  kind: text('kind').notNull(),
  adapter: text('adapter').notNull(),
  trustLabel: text('trust_label').notNull(),
  cadenceMinutes: integer('cadence_minutes').notNull(),
  enabled: boolean('enabled').notNull().default(true),
  reviewRequired: boolean('review_required').notNull().default(true),
  consecutiveFailures: integer('consecutive_failures').notNull().default(0),
  nextRunAt: timestamp('next_run_at', { withTimezone: true }),
  lastRunAt: timestamp('last_run_at', { withTimezone: true }),
  lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
  lastError: text('last_error'),
  config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const exposureOrganizations = pgTable('exposure_organizations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  sector: text('sector').notNull(),
  website: text('website'),
  city: text('city'),
  region: text('region'),
  country: text('country'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, table => ({ nameSector: uniqueIndex('exposure_org_name_sector_uq').on(table.name, table.sector) }));

export const exposureRecords = pgTable('exposure_records', {
  id: text('id').primaryKey(),
  sourceId: text('source_id').notNull().references(() => exposureSources.id),
  organizationId: text('organization_id').notNull().references(() => exposureOrganizations.id),
  externalId: text('external_id').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  category: text('category').notNull(),
  sourceUrl: text('source_url').notNull(),
  sourceKind: text('source_kind').notNull(),
  sourcePublishedAt: timestamp('source_published_at', { withTimezone: true }),
  accessibility: text('accessibility').notNull(),
  provenanceLabel: text('provenance_label').notNull(),
  status: text('status').notNull().default('staged'),
  contentHash: text('content_hash').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  reviewedBy: text('reviewed_by'),
  reviewNote: text('review_note'),
  suppressedAt: timestamp('suppressed_at', { withTimezone: true }),
}, table => ({
  sourceExternal: uniqueIndex('exposure_record_source_external_uq').on(table.sourceId, table.externalId),
  contentHash: uniqueIndex('exposure_record_content_hash_uq').on(table.contentHash),
  statusIndex: index('exposure_record_status_idx').on(table.status),
  categoryIndex: index('exposure_record_category_idx').on(table.category),
}));

export const exposureLocations = pgTable('exposure_locations', {
  id: text('id').primaryKey(),
  recordId: text('record_id').notNull().references(() => exposureRecords.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  city: text('city'),
  region: text('region'),
  country: text('country').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  basis: text('basis').notNull(),
  confidence: doublePrecision('confidence').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, table => ({
  recordIndex: index('exposure_location_record_idx').on(table.recordId),
  coordinateIndex: index('exposure_location_coordinate_idx').on(table.latitude, table.longitude),
}));

export const exposureRuns = pgTable('exposure_runs', {
  id: text('id').primaryKey(),
  sourceId: text('source_id').notNull().references(() => exposureSources.id),
  status: text('status').notNull(),
  discovered: integer('discovered').notNull().default(0),
  staged: integer('staged').notNull().default(0),
  rejected: integer('rejected').notNull().default(0),
  error: text('error'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
}, table => ({ sourceIndex: index('exposure_run_source_idx').on(table.sourceId, table.startedAt) }));

export const exposureAuditEvents = pgTable('exposure_audit_events', {
  id: text('id').primaryKey(),
  recordId: text('record_id').references(() => exposureRecords.id, { onDelete: 'set null' }),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  previousStatus: text('previous_status'),
  nextStatus: text('next_status'),
  note: text('note'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, table => ({ recordIndex: index('exposure_audit_record_idx').on(table.recordId, table.createdAt) }));

export const exposureSchema = {
  exposureSources,
  exposureOrganizations,
  exposureRecords,
  exposureLocations,
  exposureRuns,
  exposureAuditEvents,
};

