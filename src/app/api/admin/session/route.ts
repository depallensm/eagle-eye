import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, ADMIN_SESSION_SECONDS, createAdminSession, getAdminConfiguration, validateAdminCredentials } from '@/lib/admin-auth';

export async function POST(request: NextRequest) {
  const config = getAdminConfiguration();
  if (!config.configured) return NextResponse.redirect(new URL('/admin/login?error=not-configured', request.url), 303);

  const form = await request.formData();
  const username = String(form.get('username') || '');
  const password = String(form.get('password') || '');
  if (!validateAdminCredentials(username, password)) {
    return NextResponse.redirect(new URL('/admin/login?error=invalid', request.url), 303);
  }

  const response = NextResponse.redirect(new URL('/admin', request.url), 303);
  response.cookies.set(ADMIN_COOKIE_NAME, createAdminSession(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: ADMIN_SESSION_SECONDS,
    path: '/',
  });
  return response;
}
