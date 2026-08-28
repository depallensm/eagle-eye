import { NextResponse } from 'next/server';
import { requireExposureAdmin } from '@/lib/exposure/auth';
import { collectDueExposureSources, collectExposureSource } from '@/lib/exposure/collector';
import { exposureFeatureConfigured } from '@/lib/exposure/db';

export async function POST(request: Request) {
  const session = await requireExposureAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!exposureFeatureConfigured()) return NextResponse.json({ error: 'Exposure atlas is not configured.' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const results = body?.sourceId ? [await collectExposureSource(String(body.sourceId))] : await collectDueExposureSources();
  return NextResponse.json({ results });
}

