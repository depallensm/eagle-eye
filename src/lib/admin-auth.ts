import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_COOKIE_NAME = 'eagle_eye_admin';
export const ADMIN_SESSION_SECONDS = 60 * 60 * 8;

type AdminSession = {
  username: string;
  issuedAt: number;
  expiresAt: number;
};

export function getAdminConfiguration() {
  const username = process.env.EAGLE_EYE_ADMIN_USERNAME?.trim() || 'admin';
  const password = process.env.EAGLE_EYE_ADMIN_PASSWORD || '';
  const sessionSecret = process.env.EAGLE_EYE_ADMIN_SESSION_SECRET || '';

  return {
    username,
    password,
    sessionSecret,
    configured: password.length >= 12 && sessionSecret.length >= 32,
  };
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function validateAdminCredentials(username: string, password: string) {
  const config = getAdminConfiguration();
  if (!config.configured) return false;
  return safeEqual(username, config.username) && safeEqual(password, config.password);
}

export function createAdminSession(username: string, now = Date.now()) {
  const config = getAdminConfiguration();
  if (!config.configured) throw new Error('Eagle Eye admin authentication is not configured');

  const session: AdminSession = {
    username,
    issuedAt: now,
    expiresAt: now + ADMIN_SESSION_SECONDS * 1000,
  };
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  return `${payload}.${sign(payload, config.sessionSecret)}`;
}

export function verifyAdminSession(token: string | undefined, now = Date.now()): AdminSession | null {
  if (!token) return null;
  const config = getAdminConfiguration();
  if (!config.configured) return null;

  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra || !safeEqual(signature, sign(payload, config.sessionSecret))) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminSession;
    if (!session.username || session.expiresAt <= now || session.issuedAt > now + 60_000) return null;
    return session;
  } catch {
    return null;
  }
}

export function getOperationalReadiness() {
  const admin = getAdminConfiguration();
  return {
    admin: admin.configured,
    reconScanner: Boolean(process.env.SCANNER_URL && process.env.SCANNER_KEY),
    cloudflareRadar: Boolean(process.env.CLOUDFLARE_API_TOKEN),
    ethereumEnrichment: Boolean(process.env.ETHERSCAN_API_KEY),
    solanaEnrichment: Boolean(process.env.HELIUS_API_KEY),
    aviationEnrichment: Boolean(process.env.OPENSKY_CLIENT_ID && process.env.OPENSKY_CLIENT_SECRET),
    maritimeEnrichment: Boolean(process.env.AIS_API_KEY),
    satelliteEnrichment: Boolean(process.env.N2YO_API_KEY),
    aiAnalysis: Boolean(process.env.GEMINI_API_KEY_1),
    exposureAtlas: process.env.EAGLE_EYE_EXPOSURE_ENABLED === 'true' && Boolean(process.env.DATABASE_URL),
    publicSiteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  };
}
