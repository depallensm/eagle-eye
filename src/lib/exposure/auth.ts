import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE_NAME, verifyAdminSession } from '@/lib/admin-auth';

export async function requireExposureAdmin() {
  const cookieStore = await cookies();
  return verifyAdminSession(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

export function verifyCollectorSecret(request: Request): boolean {
  const configured = process.env.EAGLE_EYE_COLLECTOR_SECRET;
  if (!configured || configured.length < 32) return false;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || request.headers.get('x-eagle-eye-collector-key') || '';
  const left = Buffer.from(configured);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}

