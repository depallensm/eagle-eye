import { NextResponse } from 'next/server';
import { verifyCollectorSecret } from '@/lib/exposure/auth';
import { collectDueExposureSources } from '@/lib/exposure/collector';
import { exposureFeatureConfigured } from '@/lib/exposure/db';

export async function POST(request: Request) {
  if (!verifyCollectorSecret(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!exposureFeatureConfigured()) return NextResponse.json({ error: 'Exposure atlas is not configured.' }, { status: 503 });
  return NextResponse.json({ results: await collectDueExposureSources() });
}

