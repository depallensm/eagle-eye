import { NextResponse } from 'next/server';
import type { NextRequest, NextFetchEvent } from 'next/server';

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const url = request.nextUrl.pathname;

  // Analytics are opt-in for self-hosters. Eagle Eye sends nothing unless a
  // deployment explicitly supplies both its Umami endpoint and website id.
  const analyticsEndpoint = process.env.UMAMI_ENDPOINT;
  const websiteId = process.env.UMAMI_WEBSITE_ID;
  if (!analyticsEndpoint || !websiteId) return NextResponse.next();

  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '127.0.0.1';
  const userAgent = request.headers.get('user-agent') || 'Unknown Eagle Eye Client';
  const payload = {
    hostname: request.nextUrl.hostname,
    language: 'en-US',
    referrer: request.headers.get('referer') || '',
    screen: '1920x1080',
    title: 'Eagle Eye',
    url,
    website: websiteId,
  };

  const pageView = fetch(analyticsEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': userAgent, 'x-forwarded-for': ip },
    body: JSON.stringify({ payload, type: 'event' }),
  }).catch(() => undefined);

  event.waitUntil(pageView);
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
