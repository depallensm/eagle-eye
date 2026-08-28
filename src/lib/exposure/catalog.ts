import type { ExposureCategory, ExposureLocationInput } from './types';

export interface CatalogOrganization {
  name: string;
  category: ExposureCategory;
  website: string;
  location: ExposureLocationInput;
  cik?: string;
  aliases?: string[];
}

export const SEC_ORGANIZATIONS: CatalogOrganization[] = [
  { name: 'Apple Inc.', category: 'technology_social', website: 'https://www.apple.com/', cik: '0000320193', location: { label: 'Cupertino, California, United States', city: 'Cupertino', region: 'California', country: 'United States', latitude: 37.3, longitude: -122.0, basis: 'verified_organization' } },
  { name: 'Microsoft Corporation', category: 'technology_social', website: 'https://www.microsoft.com/', cik: '0000789019', location: { label: 'Redmond, Washington, United States', city: 'Redmond', region: 'Washington', country: 'United States', latitude: 47.7, longitude: -122.1, basis: 'verified_organization' } },
  { name: 'Alphabet Inc.', category: 'technology_social', website: 'https://abc.xyz/', cik: '0001652044', location: { label: 'Mountain View, California, United States', city: 'Mountain View', region: 'California', country: 'United States', latitude: 37.4, longitude: -122.1, basis: 'verified_organization' } },
  { name: 'Meta Platforms, Inc.', category: 'technology_social', website: 'https://about.meta.com/', cik: '0001326801', location: { label: 'Menlo Park, California, United States', city: 'Menlo Park', region: 'California', country: 'United States', latitude: 37.5, longitude: -122.2, basis: 'verified_organization' } },
  { name: 'Amazon.com, Inc.', category: 'technology_social', website: 'https://www.aboutamazon.com/', cik: '0001018724', location: { label: 'Seattle, Washington, United States', city: 'Seattle', region: 'Washington', country: 'United States', latitude: 47.6, longitude: -122.3, basis: 'verified_organization' } },
];

export const FEDERAL_REGISTER_LOCATION: ExposureLocationInput = {
  label: 'Washington, District of Columbia, United States',
  city: 'Washington',
  region: 'District of Columbia',
  country: 'United States',
  latitude: 38.9,
  longitude: -77.0,
  basis: 'verified_organization',
  confidence: 0.9,
};

const VENDOR_LOCATIONS: Record<string, ExposureLocationInput> = {
  apple: SEC_ORGANIZATIONS[0].location,
  microsoft: SEC_ORGANIZATIONS[1].location,
  google: SEC_ORGANIZATIONS[2].location,
  alphabet: SEC_ORGANIZATIONS[2].location,
  meta: SEC_ORGANIZATIONS[3].location,
  amazon: SEC_ORGANIZATIONS[4].location,
  adobe: { label: 'San Jose, California, United States', city: 'San Jose', region: 'California', country: 'United States', latitude: 37.3, longitude: -121.9, basis: 'verified_organization' },
  cisco: { label: 'San Jose, California, United States', city: 'San Jose', region: 'California', country: 'United States', latitude: 37.3, longitude: -121.9, basis: 'verified_organization' },
  oracle: { label: 'Austin, Texas, United States', city: 'Austin', region: 'Texas', country: 'United States', latitude: 30.3, longitude: -97.7, basis: 'verified_organization' },
  vmware: { label: 'Palo Alto, California, United States', city: 'Palo Alto', region: 'California', country: 'United States', latitude: 37.4, longitude: -122.1, basis: 'verified_organization' },
  broadcom: { label: 'Palo Alto, California, United States', city: 'Palo Alto', region: 'California', country: 'United States', latitude: 37.4, longitude: -122.1, basis: 'verified_organization' },
  fortinet: { label: 'Sunnyvale, California, United States', city: 'Sunnyvale', region: 'California', country: 'United States', latitude: 37.4, longitude: -122.0, basis: 'verified_organization' },
  citrix: { label: 'Fort Lauderdale, Florida, United States', city: 'Fort Lauderdale', region: 'Florida', country: 'United States', latitude: 26.1, longitude: -80.1, basis: 'verified_organization' },
};

export function vendorLocation(vendor: string): ExposureLocationInput | null {
  const normalized = vendor.toLowerCase();
  for (const [key, location] of Object.entries(VENDOR_LOCATIONS)) {
    if (normalized.includes(key)) return location;
  }
  return null;
}

const STATE_LOCATIONS: Record<string, ExposureLocationInput> = {
  california: { label: 'California, United States', region: 'California', country: 'United States', latitude: 36.8, longitude: -119.4, basis: 'inferred_region', confidence: 0.75 },
  texas: { label: 'Texas, United States', region: 'Texas', country: 'United States', latitude: 31.0, longitude: -99.9, basis: 'inferred_region', confidence: 0.75 },
  florida: { label: 'Florida, United States', region: 'Florida', country: 'United States', latitude: 27.8, longitude: -81.7, basis: 'inferred_region', confidence: 0.75 },
  'new york': { label: 'New York, United States', region: 'New York', country: 'United States', latitude: 42.9, longitude: -75.0, basis: 'inferred_region', confidence: 0.75 },
  colorado: { label: 'Colorado, United States', region: 'Colorado', country: 'United States', latitude: 39.0, longitude: -105.5, basis: 'inferred_region', confidence: 0.75 },
};

export function inferGovernmentLocation(organization: string): { category: ExposureCategory; location: ExposureLocationInput } {
  const value = organization.toLowerCase();
  for (const [state, location] of Object.entries(STATE_LOCATIONS)) {
    if (value.includes(state)) return { category: 'state_government', location };
  }
  if (/\b(city|county|municipal|borough|town of|village of)\b/i.test(organization)) {
    return { category: 'local_government', location: { ...FEDERAL_REGISTER_LOCATION, label: 'United States — local jurisdiction', city: undefined, region: undefined, latitude: 39.8, longitude: -98.6, basis: 'inferred_region', confidence: 0.4 } };
  }
  return { category: 'federal_government', location: FEDERAL_REGISTER_LOCATION };
}

