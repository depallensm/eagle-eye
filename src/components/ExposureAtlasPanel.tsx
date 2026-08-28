'use client';

import { ExternalLink, ShieldAlert, X } from 'lucide-react';
import type { ExposureCategory, PublicExposureProperties } from '@/lib/exposure/types';

export const EXPOSURE_CATEGORY_LABELS: Record<ExposureCategory, string> = {
  business: 'Business', technology_social: 'Tech / Social', local_government: 'Local Government',
  state_government: 'State Government', federal_government: 'Federal Government', courts: 'Courts',
  cybersecurity: 'Cybersecurity', transparency_archive: 'Transparency Archives',
};

export const EXPOSURE_CATEGORY_COLORS: Record<ExposureCategory, string> = {
  business: '#D4AF37', technology_social: '#00E5FF', local_government: '#66BB6A', state_government: '#8BC34A',
  federal_government: '#FF9500', courts: '#AB47BC', cybersecurity: '#FF5252', transparency_archive: '#EC407A',
};

export default function ExposureAtlasPanel({
  active, categories, count, selected, onCategoriesChange, onClose,
}: {
  active: boolean;
  categories: ExposureCategory[];
  count: number;
  selected: PublicExposureProperties | null;
  onCategoriesChange: (categories: ExposureCategory[]) => void;
  onClose: () => void;
}) {
  if (!active) return null;
  const allCategories = Object.keys(EXPOSURE_CATEGORY_LABELS) as ExposureCategory[];
  const toggleCategory = (category: ExposureCategory) => {
    const next = categories.includes(category) ? categories.filter(item => item !== category) : [...categories, category];
    onCategoriesChange(next.length ? next : allCategories);
  };

  return (
    <>
      <aside className="absolute left-1/2 top-24 z-[285] w-[min(92vw,760px)] -translate-x-1/2 rounded-xl border border-[#EC407A]/30 bg-[#080A10]/90 p-3 text-white shadow-[0_0_30px_rgba(236,64,122,0.12)] backdrop-blur-xl pointer-events-auto">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-[#EC407A]"><ShieldAlert className="h-4 w-4" /><span className="text-[10px] font-bold tracking-[0.22em]">PUBLIC EXPOSURE ATLAS</span></div>
          <span className="rounded border border-white/10 px-2 py-1 text-[9px] font-mono text-white/45">{count.toLocaleString()} REVIEWED RECORDS</span>
          <p className="min-w-[260px] flex-1 text-[9px] leading-4 text-white/55">Publicly discoverable does not mean compromised, illegal, classified, or verified wrongdoing. Locations are reduced to city or regional context.</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {allCategories.map(category => {
            const enabled = categories.includes(category);
            return <button key={category} onClick={() => toggleCategory(category)} aria-pressed={enabled} className="rounded-full border px-2.5 py-1 text-[8px] font-mono uppercase tracking-wider transition-opacity" style={{ borderColor: `${EXPOSURE_CATEGORY_COLORS[category]}70`, color: EXPOSURE_CATEGORY_COLORS[category], background: enabled ? `${EXPOSURE_CATEGORY_COLORS[category]}18` : 'transparent', opacity: enabled ? 1 : 0.35 }}>{EXPOSURE_CATEGORY_LABELS[category]}</button>;
          })}
        </div>
      </aside>

      {selected && (
        <aside className="absolute right-12 top-24 z-[310] max-h-[70vh] w-[min(92vw,390px)] overflow-y-auto rounded-xl border border-[#EC407A]/35 bg-[#080A10]/95 p-5 text-white shadow-[0_0_36px_rgba(236,64,122,0.16)] backdrop-blur-xl pointer-events-auto styled-scrollbar">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-[9px] tracking-[0.22em] text-[#EC407A]">SENSITIVE DATA CAPTURE</p><h2 className="mt-2 text-base font-semibold text-[#F4E8BC]">{selected.title}</h2></div>
            <button onClick={onClose} aria-label="Close exposure record" className="rounded border border-white/10 p-1.5 text-white/45 hover:text-white"><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-[9px] font-mono">
            <Metric label="ORGANIZATION" value={selected.organization} />
            <Metric label="CATEGORY" value={EXPOSURE_CATEGORY_LABELS[selected.category]} color={EXPOSURE_CATEGORY_COLORS[selected.category]} />
            <Metric label="LOCATION" value={selected.locationLabel} />
            <Metric label="LOCATION BASIS" value={selected.locationBasis.replaceAll('_', ' ')} />
            <Metric label="ACCESSIBILITY" value={selected.accessibility.replaceAll('_', ' ')} />
            <Metric label="CONFIDENCE" value={`${Math.round(selected.confidence * 100)}%`} />
          </div>
          <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.025] p-3"><p className="text-[8px] tracking-[0.18em] text-white/35">REVIEWED SUMMARY</p><p className="mt-2 text-[11px] leading-5 text-white/70">{selected.summary}</p></div>
          <div className="mt-4 space-y-2 text-[9px] font-mono text-white/45">
            <p>SOURCE · <span className="text-white/70">{selected.sourceName}</span></p>
            <p>PROVENANCE · <span className="text-white/70">{selected.provenanceLabel}</span></p>
            <p>PUBLISHED · <span className="text-white/70">{selected.sourcePublishedAt ? new Date(selected.sourcePublishedAt).toLocaleDateString() : 'UNKNOWN'}</span></p>
            <p>REVIEWED · <span className="text-white/70">{selected.reviewedAt ? new Date(selected.reviewedAt).toLocaleDateString() : 'NOT RECORDED'}</span></p>
          </div>
          <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-5 flex items-center justify-center gap-2 rounded border border-[#EC407A]/40 bg-[#EC407A]/10 px-3 py-2 text-[9px] font-bold tracking-[0.16em] text-[#FF80AB] hover:bg-[#EC407A]/20">OPEN ORIGINAL PUBLIC SOURCE <ExternalLink className="h-3 w-3" /></a>
        </aside>
      )}
    </>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color?: string }) {
  return <div className="rounded border border-white/10 p-2.5"><p className="text-[7px] tracking-[0.15em] text-white/30">{label}</p><p className="mt-1 capitalize leading-4 text-white/65" style={color ? { color } : undefined}>{value}</p></div>;
}

