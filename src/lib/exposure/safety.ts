import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import type { ExposureCandidate, ExposureLocationInput } from './types';

const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE = /(?<!\d)(?:\+?\d[\d().\-\s]{7,}\d)(?!\d)/g;
const CREDENTIAL = /\b(api[_ -]?key|secret|password|passwd|access[_ -]?token|private[_ -]?key)\b\s*[:=]\s*[^\s,;]+/gi;
const STREET_ADDRESS = /\b\d{1,6}\s+[A-Za-z0-9.' -]{2,50}\s(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way)\b/gi;
const UNSUPPORTED_ALLEGATION = /\b(?:is|was|has been|were)\s+(?:hacked|compromised|breached|criminal|corrupt)\b/gi;

export function sanitizeExposureText(input: unknown, maxLength = 600): string {
  const text = String(input ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(EMAIL, '[email redacted]')
    .replace(PHONE, '[phone redacted]')
    .replace(CREDENTIAL, '$1=[redacted]')
    .replace(STREET_ADDRESS, '[street address redacted]')
    .replace(UNSUPPORTED_ALLEGATION, '[unsupported allegation redacted]')
    .replace(/\s+/g, ' ')
    .trim();
  return text.slice(0, maxLength);
}

export function canonicalizePublicSourceUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.local') || host === '0.0.0.0' || host === '::1') return null;
    const ipVersion = isIP(host);
    if (ipVersion === 6 && /^(?:f[cd]|fe[89ab]|::)/i.test(host)) return null;
    if (ipVersion === 4) {
      const parts = host.split('.').map(Number);
      if (
        parts[0] === 0 || host.startsWith('127.') || host.startsWith('169.254.') || host.startsWith('10.') ||
        (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168) ||
        (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)) ||
        parts[0] >= 224
      ) return null;
    }
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function cityLevelLocation(location: ExposureLocationInput): ExposureLocationInput {
  return {
    ...location,
    latitude: Math.round(location.latitude * 10) / 10,
    longitude: Math.round(location.longitude * 10) / 10,
    confidence: Math.max(0, Math.min(1, location.confidence ?? (location.basis.startsWith('verified_') ? 0.95 : 0.65))),
  };
}

export function stableExposureId(value: string): string {
  return createHash('sha256').update(value.trim().toLowerCase()).digest('hex').slice(0, 32);
}

export function normalizeExposureCandidate(candidate: ExposureCandidate): ExposureCandidate | null {
  const sourceUrl = canonicalizePublicSourceUrl(candidate.sourceUrl);
  if (!sourceUrl || !candidate.organizationName.trim() || !candidate.title.trim() || candidate.locations.length === 0) return null;
  const locations = candidate.locations
    .filter(location => Number.isFinite(location.latitude) && Number.isFinite(location.longitude))
    .filter(location => Math.abs(location.latitude) <= 90 && Math.abs(location.longitude) <= 180)
    .map(cityLevelLocation);
  if (locations.length === 0) return null;
  return {
    ...candidate,
    organizationName: sanitizeExposureText(candidate.organizationName, 160),
    title: sanitizeExposureText(candidate.title, 240),
    summary: sanitizeExposureText(candidate.summary, 600),
    sourceUrl,
    provenanceLabel: sanitizeExposureText(candidate.provenanceLabel, 120),
    locations,
  };
}

export function exposureContentHash(candidate: ExposureCandidate): string {
  return createHash('sha256').update(JSON.stringify({
    sourceId: candidate.sourceId,
    externalId: candidate.externalId,
    organizationName: candidate.organizationName,
    title: candidate.title,
    sourceUrl: candidate.sourceUrl,
    publishedAt: candidate.sourcePublishedAt ?? null,
  })).digest('hex');
}
