import { NextResponse } from 'next/server';
import { requireExposureAdmin } from '@/lib/exposure/auth';
import { exposureFeatureConfigured } from '@/lib/exposure/db';
import { reviewExposureRecord } from '@/lib/exposure/store';
import { EXPOSURE_LOCATION_BASES, type ExposureLocationInput, type ExposureStatus } from '@/lib/exposure/types';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireExposureAdmin();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!exposureFeatureConfigured()) return NextResponse.json({ error: 'Exposure atlas is not configured.' }, { status: 503 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const status = body?.status as ExposureStatus;
  if (!['staged', 'approved', 'rejected', 'suppressed'].includes(status)) return NextResponse.json({ error: 'Invalid review status.' }, { status: 400 });
  let location: ExposureLocationInput | undefined;
  if (body.location) {
    const basis = String(body.location.basis || '');
    const latitude = Number(body.location.latitude);
    const longitude = Number(body.location.longitude);
    if (!EXPOSURE_LOCATION_BASES.includes(basis as ExposureLocationInput['basis']) || !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || !String(body.location.country || '').trim()) {
      return NextResponse.json({ error: 'Invalid city-level location.' }, { status: 400 });
    }
    location = {
      label: String(body.location.label || ''), city: body.location.city ? String(body.location.city) : undefined,
      region: body.location.region ? String(body.location.region) : undefined, country: String(body.location.country),
      latitude, longitude, basis: basis as ExposureLocationInput['basis'], confidence: Number(body.location.confidence ?? 0.65),
    };
  }
  const ok = await reviewExposureRecord({
    recordId: id, status, actor: session.username, note: body.note,
    title: body.title, summary: body.summary, location,
  });
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
