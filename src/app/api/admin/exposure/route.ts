import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { requireExposureAdmin } from '@/lib/exposure/auth';
import { exposureFeatureConfigured } from '@/lib/exposure/db';
import { EXPOSURE_SOURCE_DEFINITIONS } from '@/lib/exposure/adapters';
import { createCuratedExposure, getExposureAdminSnapshot, seedExposureSources, setExposureSourceEnabled } from '@/lib/exposure/store';
import { EXPOSURE_ACCESSIBILITY_LEVELS, EXPOSURE_CATEGORIES, EXPOSURE_LOCATION_BASES, type ExposureCandidate, type ExposureCategory, type ExposureLocationBasis, type ExposureStatus } from '@/lib/exposure/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await requireExposureAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!exposureFeatureConfigured()) return NextResponse.json({ configured: false, records: [], sources: [], runs: [], audits: [] });
  try {
    await seedExposureSources(EXPOSURE_SOURCE_DEFINITIONS);
    const statusValue = new URL(request.url).searchParams.get('status');
    const status = ['staged', 'approved', 'rejected', 'suppressed'].includes(statusValue || '') ? statusValue as ExposureStatus : undefined;
    return NextResponse.json({ configured: true, ...(await getExposureAdminSnapshot(status)) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Admin exposure query failed.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await requireExposureAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!exposureFeatureConfigured()) return NextResponse.json({ error: 'Exposure atlas is not configured.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });

  if (body.action === 'source_toggle') {
    const ok = await setExposureSourceEnabled(String(body.sourceId || ''), Boolean(body.enabled), session.username);
    return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
  }

  const category = String(body.category || '') as ExposureCategory;
  if (!EXPOSURE_CATEGORIES.includes(category)) return NextResponse.json({ error: 'Invalid exposure category.' }, { status: 400 });
  const basis = String(body.location?.basis || 'inferred_region') as ExposureLocationBasis;
  const latitude = Number(body.location?.latitude);
  const longitude = Number(body.location?.longitude);
  if (!EXPOSURE_LOCATION_BASES.includes(basis) || !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || !String(body.location?.country || '').trim()) {
    return NextResponse.json({ error: 'A valid city-level location is required.' }, { status: 400 });
  }
  const archive = body.sourceKind === 'archive';
  const candidate: ExposureCandidate = {
    sourceId: archive ? 'curated-archive' : 'curated-company',
    sourceKind: archive ? 'archive' : 'company',
    externalId: String(body.externalId || randomUUID()),
    organizationName: String(body.organizationName || ''),
    organizationWebsite: body.organizationWebsite ? String(body.organizationWebsite) : undefined,
    category,
    title: String(body.title || ''),
    summary: String(body.summary || ''),
    sourceUrl: String(body.sourceUrl || ''),
    sourcePublishedAt: body.sourcePublishedAt ? String(body.sourcePublishedAt) : null,
    accessibility: EXPOSURE_ACCESSIBILITY_LEVELS.includes(body.accessibility) ? body.accessibility : 'searchable',
    provenanceLabel: archive ? 'Archive-reported; independently unverified' : 'Company-published transparency metadata',
    locations: [{
      label: String(body.location?.label || ''), city: body.location?.city ? String(body.location.city) : undefined,
      region: body.location?.region ? String(body.location.region) : undefined, country: String(body.location?.country || ''),
      latitude, longitude,
      basis, confidence: Number(body.location?.confidence || 0.65),
    }],
    metadata: { curated: true },
  };
  await seedExposureSources(EXPOSURE_SOURCE_DEFINITIONS);
  const result = await createCuratedExposure(candidate, session.username);
  return NextResponse.json(result, { status: result.staged ? 201 : 400 });
}
