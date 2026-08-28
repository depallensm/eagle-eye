export const EXPOSURE_CATEGORIES = [
  'business',
  'technology_social',
  'local_government',
  'state_government',
  'federal_government',
  'courts',
  'cybersecurity',
  'transparency_archive',
] as const;

export const EXPOSURE_LOCATION_BASES = ['verified_organization', 'verified_facility', 'document_mention', 'inferred_region'] as const;
export const EXPOSURE_ACCESSIBILITY_LEVELS = ['indexed', 'searchable', 'downloadable', 'widely_mirrored'] as const;
export const EXPOSURE_SOURCE_KINDS = ['regulator', 'government', 'court', 'security_advisory', 'company', 'archive', 'media'] as const;

export type ExposureCategory = (typeof EXPOSURE_CATEGORIES)[number];
export type ExposureStatus = 'staged' | 'approved' | 'rejected' | 'suppressed';
export type ExposureLocationBasis = (typeof EXPOSURE_LOCATION_BASES)[number];
export type ExposureAccessibility = (typeof EXPOSURE_ACCESSIBILITY_LEVELS)[number];
export type ExposureSourceKind = (typeof EXPOSURE_SOURCE_KINDS)[number];

export interface ExposureLocationInput {
  label: string;
  city?: string;
  region?: string;
  country: string;
  latitude: number;
  longitude: number;
  basis: ExposureLocationBasis;
  confidence?: number;
}

export interface ExposureCandidate {
  sourceId: string;
  sourceKind: ExposureSourceKind;
  externalId: string;
  organizationName: string;
  organizationWebsite?: string;
  category: ExposureCategory;
  title: string;
  summary: string;
  sourceUrl: string;
  sourcePublishedAt?: string | null;
  accessibility: ExposureAccessibility;
  provenanceLabel: string;
  locations: ExposureLocationInput[];
  metadata?: Record<string, unknown>;
}

export interface ExposureSourceDefinition {
  id: string;
  name: string;
  kind: ExposureSourceKind;
  adapter: string;
  trustLabel: string;
  cadenceMinutes: number;
  enabledByDefault: boolean;
  reviewRequired: true;
}

export interface PublicExposureProperties {
  id: string;
  organization: string;
  category: ExposureCategory;
  title: string;
  summary: string;
  sourceUrl: string;
  sourceName: string;
  sourceKind: ExposureSourceKind;
  sourcePublishedAt: string | null;
  reviewedAt: string | null;
  accessibility: ExposureAccessibility;
  provenanceLabel: string;
  locationLabel: string;
  locationBasis: ExposureLocationBasis;
  confidence: number;
}

export interface ExposureFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: PublicExposureProperties;
  }>;
  meta: {
    count: number;
    capped: boolean;
    nextCursor: string | null;
    disclaimer: string;
  };
}

export interface ExposureAdapterContext {
  fetcher?: typeof fetch;
  now?: Date;
}

export interface ExposureAdapter {
  source: ExposureSourceDefinition;
  collect(context?: ExposureAdapterContext): Promise<ExposureCandidate[]>;
}
