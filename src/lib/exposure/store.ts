import { randomUUID } from 'node:crypto';
import { and, asc, desc, eq, gt, gte, inArray, lte, type SQL } from 'drizzle-orm';
import { getExposureDatabase } from './db';
import {
  exposureAuditEvents,
  exposureLocations,
  exposureOrganizations,
  exposureRecords,
  exposureRuns,
  exposureSources,
} from './schema';
import { exposureContentHash, normalizeExposureCandidate, sanitizeExposureText, stableExposureId } from './safety';
import type {
  ExposureCandidate,
  ExposureCategory,
  ExposureFeatureCollection,
  ExposureLocationBasis,
  ExposureSourceDefinition,
  ExposureStatus,
} from './types';

const PUBLIC_DISCLAIMER = 'Publicly discoverable does not mean compromised, illegal, classified, or verified wrongdoing. Eagle Eye displays reviewed organization-level metadata and city-level location context only.';

export async function seedExposureSources(definitions: ExposureSourceDefinition[]): Promise<void> {
  const db = getExposureDatabase();
  for (const source of definitions) {
    await db.insert(exposureSources).values({
      id: source.id,
      name: source.name,
      kind: source.kind,
      adapter: source.adapter,
      trustLabel: source.trustLabel,
      cadenceMinutes: source.cadenceMinutes,
      enabled: source.enabledByDefault,
      reviewRequired: true,
    }).onConflictDoUpdate({
      target: exposureSources.id,
      set: {
        name: source.name,
        kind: source.kind,
        adapter: source.adapter,
        trustLabel: source.trustLabel,
        cadenceMinutes: source.cadenceMinutes,
        updatedAt: new Date(),
      },
    });
  }
}

export async function stageExposureCandidates(candidates: ExposureCandidate[]): Promise<{ discovered: number; staged: number; rejected: number }> {
  const db = getExposureDatabase();
  let staged = 0;
  let rejected = 0;
  for (const rawCandidate of candidates) {
    const candidate = normalizeExposureCandidate(rawCandidate);
    if (!candidate) {
      rejected++;
      continue;
    }
    const organizationId = stableExposureId(`${candidate.category}:${candidate.organizationName}`);
    const recordId = stableExposureId(`${candidate.sourceId}:${candidate.externalId}`);
    const hash = exposureContentHash(candidate);

    await db.transaction(async tx => {
      await tx.insert(exposureOrganizations).values({
        id: organizationId,
        name: candidate.organizationName,
        sector: candidate.category,
        website: candidate.organizationWebsite ?? null,
        city: candidate.locations[0]?.city ?? null,
        region: candidate.locations[0]?.region ?? null,
        country: candidate.locations[0]?.country ?? null,
      }).onConflictDoUpdate({
        target: exposureOrganizations.id,
        set: { website: candidate.organizationWebsite ?? null, updatedAt: new Date() },
      });

      const inserted = await tx.insert(exposureRecords).values({
        id: recordId,
        sourceId: candidate.sourceId,
        organizationId,
        externalId: candidate.externalId,
        title: candidate.title,
        summary: candidate.summary,
        category: candidate.category,
        sourceUrl: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        sourcePublishedAt: candidate.sourcePublishedAt ? new Date(candidate.sourcePublishedAt) : null,
        accessibility: candidate.accessibility,
        provenanceLabel: candidate.provenanceLabel,
        status: 'staged',
        contentHash: hash,
        metadata: candidate.metadata ?? {},
      }).onConflictDoNothing().returning({ id: exposureRecords.id });

      if (inserted.length === 0) {
        await tx.update(exposureRecords).set({ lastSeenAt: new Date() }).where(eq(exposureRecords.id, recordId));
        return;
      }

      for (const location of candidate.locations) {
        await tx.insert(exposureLocations).values({
          id: stableExposureId(`${recordId}:${location.basis}:${location.latitude}:${location.longitude}`),
          recordId,
          label: sanitizeExposureText(location.label, 180),
          city: location.city ? sanitizeExposureText(location.city, 120) : null,
          region: location.region ? sanitizeExposureText(location.region, 120) : null,
          country: sanitizeExposureText(location.country, 120),
          latitude: location.latitude,
          longitude: location.longitude,
          basis: location.basis,
          confidence: location.confidence ?? 0.65,
        }).onConflictDoNothing();
      }
      staged++;
    });
  }
  return { discovered: candidates.length, staged, rejected };
}

export async function listPublicExposure(options: {
  bbox?: [number, number, number, number];
  categories?: ExposureCategory[];
  sourceKinds?: string[];
  from?: Date;
  cursor?: string;
  limit?: number;
}): Promise<ExposureFeatureCollection> {
  const db = getExposureDatabase();
  const limit = Math.max(1, Math.min(options.limit ?? 500, 1000));
  const conditions: SQL[] = [eq(exposureRecords.status, 'approved')];
  if (options.categories?.length) conditions.push(inArray(exposureRecords.category, options.categories));
  if (options.sourceKinds?.length) conditions.push(inArray(exposureRecords.sourceKind, options.sourceKinds));
  if (options.from) conditions.push(gte(exposureRecords.sourcePublishedAt, options.from));
  if (options.cursor) conditions.push(gt(exposureRecords.id, options.cursor));
  if (options.bbox) {
    const [west, south, east, north] = options.bbox;
    conditions.push(gte(exposureLocations.longitude, west));
    conditions.push(lte(exposureLocations.longitude, east));
    conditions.push(gte(exposureLocations.latitude, south));
    conditions.push(lte(exposureLocations.latitude, north));
  }

  const rows = await db.select({
    id: exposureRecords.id,
    organization: exposureOrganizations.name,
    category: exposureRecords.category,
    title: exposureRecords.title,
    summary: exposureRecords.summary,
    sourceUrl: exposureRecords.sourceUrl,
    sourceName: exposureSources.name,
    sourceKind: exposureRecords.sourceKind,
    sourcePublishedAt: exposureRecords.sourcePublishedAt,
    reviewedAt: exposureRecords.reviewedAt,
    accessibility: exposureRecords.accessibility,
    provenanceLabel: exposureRecords.provenanceLabel,
    locationLabel: exposureLocations.label,
    locationBasis: exposureLocations.basis,
    confidence: exposureLocations.confidence,
    latitude: exposureLocations.latitude,
    longitude: exposureLocations.longitude,
  }).from(exposureRecords)
    .innerJoin(exposureOrganizations, eq(exposureOrganizations.id, exposureRecords.organizationId))
    .innerJoin(exposureSources, eq(exposureSources.id, exposureRecords.sourceId))
    .innerJoin(exposureLocations, eq(exposureLocations.recordId, exposureRecords.id))
    .where(and(...conditions))
    .orderBy(asc(exposureRecords.id))
    .limit(limit + 1);

  const capped = rows.length > limit;
  return {
    type: 'FeatureCollection',
    features: rows.slice(0, limit).map(row => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [row.longitude, row.latitude] },
      properties: {
        id: row.id,
        organization: row.organization,
        category: row.category as ExposureCategory,
        title: row.title,
        summary: row.summary,
        sourceUrl: row.sourceUrl,
        sourceName: row.sourceName,
        sourceKind: row.sourceKind as never,
        sourcePublishedAt: row.sourcePublishedAt?.toISOString() ?? null,
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
        accessibility: row.accessibility as never,
        provenanceLabel: row.provenanceLabel,
        locationLabel: row.locationLabel,
        locationBasis: row.locationBasis as never,
        confidence: row.confidence,
      },
    })),
    meta: { count: Math.min(rows.length, limit), capped, nextCursor: capped ? rows[limit - 1]?.id ?? null : null, disclaimer: PUBLIC_DISCLAIMER },
  };
}

export async function getExposureAdminSnapshot(status?: ExposureStatus) {
  const db = getExposureDatabase();
  const where = status ? eq(exposureRecords.status, status) : undefined;
  const records = await db.select({
    id: exposureRecords.id,
    title: exposureRecords.title,
    summary: exposureRecords.summary,
    category: exposureRecords.category,
    status: exposureRecords.status,
    sourceUrl: exposureRecords.sourceUrl,
    sourcePublishedAt: exposureRecords.sourcePublishedAt,
    firstSeenAt: exposureRecords.firstSeenAt,
    reviewedAt: exposureRecords.reviewedAt,
    reviewedBy: exposureRecords.reviewedBy,
    reviewNote: exposureRecords.reviewNote,
    organization: exposureOrganizations.name,
    sourceName: exposureSources.name,
    provenanceLabel: exposureRecords.provenanceLabel,
  }).from(exposureRecords)
    .innerJoin(exposureOrganizations, eq(exposureOrganizations.id, exposureRecords.organizationId))
    .innerJoin(exposureSources, eq(exposureSources.id, exposureRecords.sourceId))
    .where(where)
    .orderBy(desc(exposureRecords.firstSeenAt))
    .limit(200);
  const locations = records.length ? await db.select({
    recordId: exposureLocations.recordId,
    label: exposureLocations.label,
    city: exposureLocations.city,
    region: exposureLocations.region,
    country: exposureLocations.country,
    latitude: exposureLocations.latitude,
    longitude: exposureLocations.longitude,
    basis: exposureLocations.basis,
    confidence: exposureLocations.confidence,
  }).from(exposureLocations).where(inArray(exposureLocations.recordId, records.map(record => record.id))) : [];
  const firstLocation = new Map(locations.map(location => [location.recordId, location]));
  const sources = await db.select().from(exposureSources).orderBy(asc(exposureSources.name));
  const runs = await db.select().from(exposureRuns).orderBy(desc(exposureRuns.startedAt)).limit(50);
  const audits = await db.select().from(exposureAuditEvents).orderBy(desc(exposureAuditEvents.createdAt)).limit(100);
  return { records: records.map(record => ({ ...record, location: firstLocation.get(record.id) ?? null })), sources, runs, audits };
}

export async function reviewExposureRecord(input: {
  recordId: string;
  status: ExposureStatus;
  actor: string;
  note?: string;
  title?: string;
  summary?: string;
  location?: { label: string; city?: string; region?: string; country: string; latitude: number; longitude: number; basis: ExposureLocationBasis; confidence?: number };
}): Promise<boolean> {
  const db = getExposureDatabase();
  return db.transaction(async tx => {
    const [current] = await tx.select({ status: exposureRecords.status }).from(exposureRecords).where(eq(exposureRecords.id, input.recordId)).limit(1);
    if (!current) return false;
    const now = new Date();
    await tx.update(exposureRecords).set({
      status: input.status,
      title: input.title ? sanitizeExposureText(input.title, 240) : undefined,
      summary: input.summary ? sanitizeExposureText(input.summary, 600) : undefined,
      reviewedAt: now,
      reviewedBy: input.actor,
      reviewNote: input.note ? sanitizeExposureText(input.note, 500) : null,
      suppressedAt: input.status === 'suppressed' ? now : null,
    }).where(eq(exposureRecords.id, input.recordId));
    if (input.location && Number.isFinite(input.location.latitude) && Number.isFinite(input.location.longitude)) {
      const latitude = Math.round(input.location.latitude * 10) / 10;
      const longitude = Math.round(input.location.longitude * 10) / 10;
      await tx.delete(exposureLocations).where(eq(exposureLocations.recordId, input.recordId));
      await tx.insert(exposureLocations).values({
        id: stableExposureId(`${input.recordId}:${input.location.basis}:${latitude}:${longitude}`),
        recordId: input.recordId,
        label: sanitizeExposureText(input.location.label, 180),
        city: input.location.city ? sanitizeExposureText(input.location.city, 120) : null,
        region: input.location.region ? sanitizeExposureText(input.location.region, 120) : null,
        country: sanitizeExposureText(input.location.country, 120),
        latitude,
        longitude,
        basis: input.location.basis,
        confidence: Math.max(0, Math.min(1, input.location.confidence ?? 0.65)),
      });
    }
    await tx.insert(exposureAuditEvents).values({
      id: randomUUID(),
      recordId: input.recordId,
      actor: input.actor,
      action: `record.${input.status}`,
      previousStatus: current.status,
      nextStatus: input.status,
      note: input.note ? sanitizeExposureText(input.note, 500) : null,
    });
    return true;
  });
}

export async function setExposureSourceEnabled(sourceId: string, enabled: boolean, actor: string): Promise<boolean> {
  const db = getExposureDatabase();
  const changed = await db.update(exposureSources).set({ enabled, updatedAt: new Date() }).where(eq(exposureSources.id, sourceId)).returning({ id: exposureSources.id });
  if (!changed.length) return false;
  await db.insert(exposureAuditEvents).values({
    id: randomUUID(),
    actor,
    action: enabled ? 'source.enabled' : 'source.disabled',
    note: sourceId,
    metadata: { sourceId, enabled },
  });
  return true;
}

export async function createCuratedExposure(candidate: ExposureCandidate, actor: string): Promise<{ staged: number; rejected: number }> {
  const result = await stageExposureCandidates([candidate]);
  const db = getExposureDatabase();
  await db.insert(exposureAuditEvents).values({
    id: randomUUID(),
    actor,
    action: 'record.curated_staged',
    note: `Curated metadata staged from ${candidate.sourceUrl}`,
  });
  return { staged: result.staged, rejected: result.rejected };
}

export async function startExposureRun(sourceId: string): Promise<string> {
  const id = randomUUID();
  await getExposureDatabase().insert(exposureRuns).values({ id, sourceId, status: 'running' });
  return id;
}

export async function finishExposureRun(input: { runId: string; sourceId: string; status: 'success' | 'failed'; discovered?: number; staged?: number; rejected?: number; error?: string }) {
  const db = getExposureDatabase();
  const now = new Date();
  await db.update(exposureRuns).set({
    status: input.status,
    discovered: input.discovered ?? 0,
    staged: input.staged ?? 0,
    rejected: input.rejected ?? 0,
    error: input.error ? sanitizeExposureText(input.error, 800) : null,
    finishedAt: now,
  }).where(eq(exposureRuns.id, input.runId));
  const [source] = await db.select({ failures: exposureSources.consecutiveFailures, cadence: exposureSources.cadenceMinutes }).from(exposureSources).where(eq(exposureSources.id, input.sourceId)).limit(1);
  const failures = input.status === 'success' ? 0 : Math.min((source?.failures ?? 0) + 1, 8);
  const baseMinutes = source?.cadence ?? 60;
  const delayMinutes = input.status === 'success' ? baseMinutes : Math.min(baseMinutes * (2 ** failures), 24 * 60);
  await db.update(exposureSources).set({
    consecutiveFailures: failures,
    lastRunAt: now,
    lastSuccessAt: input.status === 'success' ? now : undefined,
    lastError: input.status === 'failed' ? sanitizeExposureText(input.error, 800) : null,
    nextRunAt: new Date(now.getTime() + delayMinutes * 60_000),
    updatedAt: now,
  }).where(eq(exposureSources.id, input.sourceId));
  await db.insert(exposureAuditEvents).values({
    id: randomUUID(),
    actor: 'collector',
    action: input.status === 'success' ? 'source.collection_success' : 'source.collection_failed',
    note: input.status === 'failed' ? sanitizeExposureText(input.error, 500) : input.sourceId,
    metadata: { sourceId: input.sourceId, runId: input.runId, discovered: input.discovered ?? 0, staged: input.staged ?? 0, rejected: input.rejected ?? 0 },
  });
}

export async function listDueExposureSourceIds(now = new Date()): Promise<string[]> {
  const db = getExposureDatabase();
  const sources = await db.select({ id: exposureSources.id, nextRunAt: exposureSources.nextRunAt })
    .from(exposureSources)
    .where(eq(exposureSources.enabled, true));
  return sources.filter(source => !source.nextRunAt || source.nextRunAt <= now).map(source => source.id);
}
