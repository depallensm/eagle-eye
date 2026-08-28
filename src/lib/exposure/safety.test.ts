import { describe, expect, it } from 'vitest';
import { canonicalizePublicSourceUrl, cityLevelLocation, normalizeExposureCandidate, sanitizeExposureText, stableExposureId } from './safety';

describe('exposure safety boundary', () => {
  it('redacts personal and credential-like values', () => {
    const output = sanitizeExposureText('Email analyst@example.com, phone +1 (303) 555-1212, api_key=secret-value at 123 Main Street. The agency was compromised.');
    expect(output).not.toContain('analyst@example.com');
    expect(output).not.toContain('555-1212');
    expect(output).not.toContain('secret-value');
    expect(output).not.toContain('123 Main Street');
    expect(output).not.toContain('was compromised');
    expect(output).toContain('[email redacted]');
  });

  it('accepts public HTTPS provenance and rejects private or unsafe targets', () => {
    expect(canonicalizePublicSourceUrl('https://www.sec.gov/filing?utm_source=test#section')).toBe('https://www.sec.gov/filing');
    expect(canonicalizePublicSourceUrl('http://example.com/file')).toBeNull();
    expect(canonicalizePublicSourceUrl('https://127.0.0.1/private')).toBeNull();
    expect(canonicalizePublicSourceUrl('https://192.168.1.5/private')).toBeNull();
    expect(canonicalizePublicSourceUrl('https://[::1]/private')).toBeNull();
    expect(canonicalizePublicSourceUrl('https://[fd00::1]/private')).toBeNull();
  });

  it('reduces map positions to city-level precision', () => {
    expect(cityLevelLocation({ label: 'Example', country: 'US', latitude: 37.421999, longitude: -122.084057, basis: 'verified_organization' })).toMatchObject({ latitude: 37.4, longitude: -122.1, confidence: 0.95 });
  });

  it('rejects records without safe provenance or a map association', () => {
    const base = {
      sourceId: 'test', sourceKind: 'government' as const, externalId: '1', organizationName: 'Agency',
      category: 'federal_government' as const, title: 'Public notice', summary: 'Public metadata.',
      sourceUrl: 'https://example.gov/notice', accessibility: 'searchable' as const, provenanceLabel: 'Official source', locations: [],
    };
    expect(normalizeExposureCandidate(base)).toBeNull();
    expect(normalizeExposureCandidate({ ...base, sourceUrl: 'http://example.gov/notice', locations: [{ label: 'DC', country: 'US', latitude: 38.9, longitude: -77, basis: 'inferred_region' as const }] })).toBeNull();
  });

  it('generates stable non-reversible identifiers', () => {
    expect(stableExposureId('Example')).toBe(stableExposureId(' example '));
    expect(stableExposureId('Example')).toHaveLength(32);
  });
});
