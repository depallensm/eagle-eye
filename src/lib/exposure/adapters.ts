/* External public feeds are schemaless JSON. Each normalizer validates the
 * fields it consumes before producing the strict ExposureCandidate contract. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { FEDERAL_REGISTER_LOCATION, inferGovernmentLocation, SEC_ORGANIZATIONS, vendorLocation } from './catalog';
import { sanitizeExposureText } from './safety';
import type { ExposureAdapter, ExposureAdapterContext, ExposureCandidate, ExposureSourceDefinition } from './types';

const SOURCE_DEFINITIONS: ExposureSourceDefinition[] = [
  { id: 'sec-edgar', name: 'SEC EDGAR', kind: 'regulator', adapter: 'sec', trustLabel: 'Official regulator filing', cadenceMinutes: 15, enabledByDefault: true, reviewRequired: true },
  { id: 'federal-register', name: 'Federal Register', kind: 'government', adapter: 'federal-register', trustLabel: 'Official federal publication', cadenceMinutes: 60, enabledByDefault: true, reviewRequired: true },
  { id: 'data-gov', name: 'Data.gov Catalog', kind: 'government', adapter: 'data-gov', trustLabel: 'Official public dataset metadata', cadenceMinutes: 1440, enabledByDefault: true, reviewRequired: true },
  { id: 'cisa-kev', name: 'CISA KEV Catalog', kind: 'security_advisory', adapter: 'cisa-kev', trustLabel: 'Official security advisory', cadenceMinutes: 360, enabledByDefault: true, reviewRequired: true },
  { id: 'courtlistener', name: 'CourtListener / RECAP', kind: 'court', adapter: 'courtlistener', trustLabel: 'Public court metadata archive', cadenceMinutes: 360, enabledByDefault: false, reviewRequired: true },
  { id: 'curated-archive', name: 'Curated Transparency Archives', kind: 'archive', adapter: 'curated', trustLabel: 'Archive-reported; independently unverified', cadenceMinutes: 0, enabledByDefault: true, reviewRequired: true },
  { id: 'curated-company', name: 'Curated Company Transparency', kind: 'company', adapter: 'curated', trustLabel: 'Company-published transparency metadata', cadenceMinutes: 0, enabledByDefault: true, reviewRequired: true },
];

async function fetchJson(url: string, context: ExposureAdapterContext, init: RequestInit = {}) {
  const fetcher = context.fetcher ?? fetch;
  const response = await fetcher(url, { ...init, signal: AbortSignal.timeout(20_000), cache: 'no-store' });
  if (!response.ok) throw new Error(`${new URL(url).hostname} returned HTTP ${response.status}`);
  return response.json();
}

export function normalizeSecSubmission(data: any, organization: (typeof SEC_ORGANIZATIONS)[number], now = new Date()): ExposureCandidate[] {
  const recent = data?.filings?.recent;
  if (!recent || !Array.isArray(recent.accessionNumber)) return [];
  const cutoff = new Date(now.getTime() - 366 * 24 * 60 * 60 * 1000);
  const candidates: ExposureCandidate[] = [];
  for (let i = 0; i < recent.accessionNumber.length && candidates.length < 12; i++) {
    const form = String(recent.form?.[i] ?? '');
    const filed = String(recent.filingDate?.[i] ?? '');
    if (!['8-K', '10-K', '10-Q'].includes(form) || !filed || new Date(filed) < cutoff) continue;
    const accession = String(recent.accessionNumber[i]);
    const primaryDocument = String(recent.primaryDocument?.[i] ?? '');
    if (!accession || !primaryDocument) continue;
    const item = sanitizeExposureText(recent.items?.[i] ?? '', 120);
    const sourceUrl = `https://www.sec.gov/Archives/edgar/data/${Number(organization.cik)}/${accession.replace(/-/g, '')}/${primaryDocument}`;
    candidates.push({
      sourceId: 'sec-edgar', sourceKind: 'regulator', externalId: accession,
      organizationName: organization.name, organizationWebsite: organization.website,
      category: organization.category, title: `${form} filing by ${organization.name}`,
      summary: `${organization.name} filed form ${form}${item ? ` covering SEC item(s) ${item}` : ''}. This card indexes filing metadata and links to the original SEC record; it does not mirror the filing.`,
      sourceUrl, sourcePublishedAt: filed, accessibility: 'downloadable',
      provenanceLabel: 'Official SEC filing metadata', locations: [organization.location],
      metadata: { form, item, accession },
    });
  }
  return candidates;
}

export function normalizeFederalRegister(data: any): ExposureCandidate[] {
  if (!Array.isArray(data?.results)) return [];
  return data.results.slice(0, 50).flatMap((item: any) => {
    const agency = item.agencies?.[0]?.name || 'Federal Register';
    if (!item.document_number || !item.html_url || !item.title) return [];
    return [{
      sourceId: 'federal-register', sourceKind: 'government', externalId: String(item.document_number),
      organizationName: String(agency), category: 'federal_government' as const,
      title: String(item.title), summary: item.abstract || `Official Federal Register ${item.type || 'document'} published by ${agency}.`,
      sourceUrl: String(item.html_url), sourcePublishedAt: item.publication_date || null,
      accessibility: 'searchable' as const, provenanceLabel: 'Official Federal Register metadata',
      locations: [FEDERAL_REGISTER_LOCATION], metadata: { documentType: item.type, agencies: item.agencies?.map((a: any) => a.name).filter(Boolean) ?? [] },
    }];
  });
}

export function normalizeDataGov(data: any): ExposureCandidate[] {
  const results = data?.result?.results;
  if (!Array.isArray(results)) return [];
  return results.slice(0, 50).flatMap((item: any) => {
    const organization = String(item.organization?.title || item.author || 'Data.gov publisher');
    const { category, location } = inferGovernmentLocation(organization);
    const sourceUrl = item.url || `https://catalog.data.gov/dataset/${item.name || ''}`;
    if (!item.id || !item.title || !sourceUrl) return [];
    return [{
      sourceId: 'data-gov', sourceKind: 'government', externalId: String(item.id), organizationName: organization,
      category, title: String(item.title),
      summary: `${sanitizeExposureText(item.notes || 'Public dataset catalog entry.', 460)} Data.gov provides catalog metadata and source links; Eagle Eye does not copy the dataset contents.`,
      sourceUrl: String(sourceUrl), sourcePublishedAt: item.metadata_modified || null,
      accessibility: 'downloadable' as const, provenanceLabel: 'Official Data.gov catalog metadata',
      locations: [location], metadata: { format: item.resources?.map((r: any) => r.format).filter(Boolean).slice(0, 10) ?? [], tags: item.tags?.map((t: any) => t.name).filter(Boolean).slice(0, 20) ?? [] },
    }];
  });
}

export function normalizeCisaKev(data: any): ExposureCandidate[] {
  if (!Array.isArray(data?.vulnerabilities)) return [];
  return [...data.vulnerabilities].sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded))).slice(0, 100).map((item: any) => {
    const vendor = String(item.vendorProject || 'Technology vendor');
    const location = vendorLocation(vendor) ?? { ...FEDERAL_REGISTER_LOCATION, label: 'CISA advisory source — Washington, DC', basis: 'verified_facility' as const, confidence: 0.7 };
    return {
      sourceId: 'cisa-kev', sourceKind: 'security_advisory' as const, externalId: String(item.cveID),
      organizationName: vendor, category: 'cybersecurity' as const,
      title: `${item.cveID}: ${item.vulnerabilityName || item.product || 'Known exploited vulnerability'}`,
      summary: `CISA lists this ${vendor} product vulnerability as known to be exploited. This is product-risk context, not evidence of compromise at any mapped organization or location. ${item.shortDescription || ''}`,
      sourceUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', sourcePublishedAt: item.dateAdded || null,
      accessibility: 'searchable' as const, provenanceLabel: 'Official CISA product advisory', locations: [location],
      metadata: { cve: item.cveID, product: item.product, dueDate: item.dueDate, ransomwareUse: item.knownRansomwareCampaignUse },
    };
  });
}

export function normalizeCourtListener(data: any): ExposureCandidate[] {
  const results = Array.isArray(data?.results) ? data.results : [];
  return results.slice(0, 50).flatMap((item: any) => {
    const id = item.id || item.cluster_id || item.docket_id;
    const url = item.absolute_url ? `https://www.courtlistener.com${item.absolute_url}` : item.download_url;
    if (!id || !url || !item.caseName) return [];
    const court = String(item.court_citation_string || item.court || 'Federal court');
    return [{
      sourceId: 'courtlistener', sourceKind: 'court', externalId: String(id), organizationName: court,
      category: 'courts' as const, title: String(item.caseName),
      summary: sanitizeExposureText(item.description || item.snippet || 'Public court-record metadata from the RECAP archive.', 600),
      sourceUrl: String(url), sourcePublishedAt: item.dateFiled || item.date_filed || null,
      accessibility: 'searchable' as const, provenanceLabel: 'Public CourtListener / RECAP metadata',
      locations: [{ ...FEDERAL_REGISTER_LOCATION, label: `${court} — jurisdiction-level association`, basis: 'inferred_region' as const, confidence: 0.45 }],
      metadata: { docketNumber: item.docketNumber || item.docket_number, court },
    }];
  });
}

const adapters: ExposureAdapter[] = [
  {
    source: SOURCE_DEFINITIONS[0],
    async collect(context = {}) {
      const contact = process.env.EAGLE_EYE_SOURCE_CONTACT;
      if (!contact) throw new Error('EAGLE_EYE_SOURCE_CONTACT is required for SEC fair-access requests.');
      const output: ExposureCandidate[] = [];
      for (const organization of SEC_ORGANIZATIONS) {
        const data = await fetchJson(`https://data.sec.gov/submissions/CIK${organization.cik}.json`, context, { headers: { 'User-Agent': `Eagle Eye exposure atlas ${contact}`, Accept: 'application/json' } });
        output.push(...normalizeSecSubmission(data, organization, context.now));
      }
      return output;
    },
  },
  { source: SOURCE_DEFINITIONS[1], async collect(context = {}) { return normalizeFederalRegister(await fetchJson('https://www.federalregister.gov/api/v1/documents.json?per_page=50&order=newest', context)); } },
  { source: SOURCE_DEFINITIONS[2], async collect(context = {}) { return normalizeDataGov(await fetchJson('https://catalog.data.gov/api/3/action/package_search?rows=50&sort=metadata_modified%20desc', context)); } },
  { source: SOURCE_DEFINITIONS[3], async collect(context = {}) { return normalizeCisaKev(await fetchJson('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json', context)); } },
  {
    source: SOURCE_DEFINITIONS[4],
    async collect(context = {}) {
      const token = process.env.COURTLISTENER_API_TOKEN;
      if (!token) return [];
      const data = await fetchJson('https://www.courtlistener.com/api/rest/v4/search/?type=r&order_by=dateFiled%20desc', context, { headers: { Authorization: `Token ${token}`, Accept: 'application/json' } });
      return normalizeCourtListener(data);
    },
  },
];

export const EXPOSURE_SOURCE_DEFINITIONS = SOURCE_DEFINITIONS;
export const EXPOSURE_ADAPTERS = adapters;
export function getExposureAdapter(sourceId: string): ExposureAdapter | undefined { return adapters.find(adapter => adapter.source.id === sourceId); }
