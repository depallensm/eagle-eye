import { describe, expect, it } from 'vitest';
import { SEC_ORGANIZATIONS } from './catalog';
import { normalizeCisaKev, normalizeCourtListener, normalizeDataGov, normalizeFederalRegister, normalizeSecSubmission } from './adapters';

describe('public exposure source normalizers', () => {
  it('normalizes SEC filing metadata without retaining a body', () => {
    const data = { filings: { recent: { accessionNumber: ['0000320193-26-000001'], form: ['8-K'], filingDate: ['2026-08-01'], primaryDocument: ['filing.htm'], items: ['1.05'] } } };
    const [candidate] = normalizeSecSubmission(data, SEC_ORGANIZATIONS[0], new Date('2026-08-27'));
    expect(candidate.externalId).toBe('0000320193-26-000001');
    expect(candidate.sourceUrl).toContain('sec.gov/Archives/edgar/data');
    expect(candidate.summary).toContain('does not mirror');
    expect(candidate.metadata).toMatchObject({ form: '8-K', item: '1.05' });
  });

  it('normalizes official Federal Register metadata', () => {
    const result = normalizeFederalRegister({ results: [{ document_number: '2026-123', title: 'Public notice', abstract: 'Notice summary', html_url: 'https://www.federalregister.gov/d/2026-123', publication_date: '2026-08-01', agencies: [{ name: 'Example Agency' }] }] });
    expect(result[0]).toMatchObject({ organizationName: 'Example Agency', category: 'federal_government' });
  });

  it('treats Data.gov as metadata rather than dataset contents', () => {
    const result = normalizeDataGov({ result: { results: [{ id: 'dataset-1', name: 'dataset-1', title: 'State dataset', notes: 'Catalog description', metadata_modified: '2026-08-01', organization: { title: 'California Department of Technology' }, resources: [{ format: 'CSV' }] }] } });
    expect(result[0].category).toBe('state_government');
    expect(result[0].summary).toContain('does not copy the dataset contents');
  });

  it('labels CISA entries as product context instead of proof of compromise', () => {
    const result = normalizeCisaKev({ vulnerabilities: [{ cveID: 'CVE-2026-0001', vendorProject: 'Microsoft', product: 'Example', vulnerabilityName: 'Example issue', dateAdded: '2026-08-01', shortDescription: 'Public advisory.' }] });
    expect(result[0].summary).toContain('not evidence');
    expect(result[0].category).toBe('cybersecurity');
  });

  it('normalizes CourtListener metadata and ignores incomplete rows', () => {
    const result = normalizeCourtListener({ results: [{ id: 7, caseName: 'Example v. Example', absolute_url: '/docket/7/example/', dateFiled: '2026-08-01', court: 'ca9', description: 'Public docket metadata.' }, { id: 8 }] });
    expect(result).toHaveLength(1);
    expect(result[0].sourceUrl).toContain('courtlistener.com/docket/7');
  });

  it('handles malformed upstream payloads without candidates', () => {
    expect(normalizeFederalRegister(null)).toEqual([]);
    expect(normalizeDataGov({ result: {} })).toEqual([]);
    expect(normalizeCisaKev({})).toEqual([]);
    expect(normalizeCourtListener({ results: 'bad' })).toEqual([]);
  });
});

