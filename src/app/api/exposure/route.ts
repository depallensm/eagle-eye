import { NextResponse } from 'next/server';
import { exposureFeatureConfigured } from '@/lib/exposure/db';
import { listPublicExposure } from '@/lib/exposure/store';
import { EXPOSURE_CATEGORIES, EXPOSURE_SOURCE_KINDS, type ExposureCategory, type ExposureSourceKind } from '@/lib/exposure/types';

export const dynamic = 'force-dynamic';

function parseBbox(value: string | null): [number, number, number, number] | undefined {
  if (!value) return undefined;
  const numbers = value.split(',').map(Number);
  if (numbers.length !== 4 || numbers.some(number => !Number.isFinite(number))) return undefined;
  const [west, south, east, north] = numbers;
  if (west < -180 || east > 180 || south < -90 || north > 90 || west > east || south > north) return undefined;
  return [west, south, east, north];
}

export async function GET(request: Request) {
  if (!exposureFeatureConfigured()) return NextResponse.json({ configured: false }, { status: 404 });
  try {
    const url = new URL(request.url);
    const rawBbox = url.searchParams.get('bbox');
    const bbox = parseBbox(rawBbox);
    if (rawBbox && !bbox) return NextResponse.json({ error: 'Invalid bounding box.' }, { status: 400 });
    const categorySet = new Set<string>(EXPOSURE_CATEGORIES);
    const requestedCategories = (url.searchParams.get('category') || '').split(',').filter(Boolean);
    if (requestedCategories.some(category => !categorySet.has(category))) return NextResponse.json({ error: 'Invalid exposure category.' }, { status: 400 });
    const categories = requestedCategories as ExposureCategory[];
    const requestedSourceKinds = (url.searchParams.get('source_type') || '').split(',').filter(Boolean);
    const sourceKindSet = new Set<string>(EXPOSURE_SOURCE_KINDS);
    if (requestedSourceKinds.some(kind => !sourceKindSet.has(kind))) return NextResponse.json({ error: 'Invalid source type.' }, { status: 400 });
    const sourceKinds = requestedSourceKinds as ExposureSourceKind[];
    const fromValue = url.searchParams.get('from');
    if (fromValue && Number.isNaN(Date.parse(fromValue))) return NextResponse.json({ error: 'Invalid date filter.' }, { status: 400 });
    const from = fromValue ? new Date(fromValue) : undefined;
    const rawLimit = url.searchParams.get('limit') || '500';
    const limit = Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 1000) return NextResponse.json({ error: 'Result limit must be between 1 and 1000.' }, { status: 400 });
    const collection = await listPublicExposure({
      bbox,
      categories,
      sourceKinds,
      from,
      cursor: url.searchParams.get('cursor') || undefined,
      limit,
    });
    if (url.searchParams.get('probe') === '1') {
      return NextResponse.json({ configured: true, available: collection.features.length > 0, count: collection.meta.count });
    }
    return NextResponse.json(collection, { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } });
  } catch (error) {
    console.error('[EAGLE EYE] Exposure query failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Exposure atlas is temporarily unavailable.' }, { status: 503 });
  }
}
