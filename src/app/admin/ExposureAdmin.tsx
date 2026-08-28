'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ExposureCategory, ExposureStatus } from '@/lib/exposure/types';

type AdminRecord = {
  id: string; title: string; summary: string; category: string; status: ExposureStatus; sourceUrl: string;
  sourcePublishedAt: string | null; firstSeenAt: string; reviewedAt: string | null; reviewedBy: string | null;
  reviewNote: string | null; organization: string; sourceName: string; provenanceLabel: string;
  location: { label: string; city: string | null; region: string | null; country: string; latitude: number; longitude: number; basis: string; confidence: number } | null;
};
type Source = { id: string; name: string; adapter: string; enabled: boolean; lastRunAt: string | null; lastSuccessAt: string | null; lastError: string | null; consecutiveFailures: number; cadenceMinutes: number };
type Run = { id: string; sourceId: string; status: string; discovered: number; staged: number; rejected: number; error: string | null; startedAt: string; finishedAt: string | null };
type Audit = { id: string; recordId: string | null; actor: string; action: string; previousStatus: string | null; nextStatus: string | null; note: string | null; createdAt: string };
type Snapshot = { configured: boolean; records: AdminRecord[]; sources: Source[]; runs: Run[]; audits: Audit[] };

const categories: ExposureCategory[] = ['business', 'technology_social', 'local_government', 'state_government', 'federal_government', 'courts', 'cybersecurity', 'transparency_archive'];

export default function ExposureAdmin() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [filter, setFilter] = useState<ExposureStatus | 'all'>('staged');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const query = filter === 'all' ? '' : `?status=${filter}`;
    const response = await fetch(`/api/admin/exposure${query}`, { cache: 'no-store' });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Exposure admin could not be loaded.');
    setSnapshot(body);
  }, [filter]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load().catch(value => setError(value.message)); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function action(key: string, task: () => Promise<Response>) {
    setBusy(key); setError('');
    try {
      const response = await task();
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Operation failed.');
      await load();
    } catch (value) { setError(value instanceof Error ? value.message : String(value)); }
    finally { setBusy(''); }
  }

  async function review(record: AdminRecord, status: ExposureStatus) {
    await action(record.id, () => fetch(`/api/admin/exposure/${record.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, note: `Operator moved record to ${status}.` }) }));
  }

  return (
    <section className="mt-6 rounded-xl border border-[#EC407A]/25 bg-black/35 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-[10px] tracking-[0.25em] text-[#EC407A]">SENSITIVE DATA CAPTURE</p><h2 className="mt-1 text-lg font-semibold text-[#F4E8BC]">Public exposure review</h2><p className="mt-1 text-xs text-white/40">Nothing reaches the public map until it is approved here.</p></div>
        <div className="flex gap-2">
          <button disabled={Boolean(busy)} onClick={() => action('collect', () => fetch('/api/admin/exposure/collect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }))} className="rounded border border-[#EC407A]/40 px-3 py-2 text-[9px] tracking-wider text-[#FF80AB] disabled:opacity-40">{busy === 'collect' ? 'COLLECTING…' : 'RUN DUE SOURCES'}</button>
          <button onClick={() => load().catch(value => setError(value.message))} className="rounded border border-white/15 px-3 py-2 text-[9px] tracking-wider text-white/60">REFRESH</button>
        </div>
      </div>
      {error && <p className="mt-4 rounded border border-red-400/25 bg-red-400/5 p-3 text-xs text-red-300">{error}</p>}
      {snapshot && !snapshot.configured && <SetupNotice />}
      {snapshot?.configured && (
        <>
          <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_1.6fr]">
            <div className="rounded-lg border border-white/10 p-4">
              <h3 className="text-[9px] tracking-[0.2em] text-[#00E5FF]">SOURCE HEALTH</h3>
              <div className="mt-3 space-y-2">
                {snapshot.sources.map(source => <div key={source.id} className="rounded border border-white/10 p-2.5 text-[9px]">
                  <div className="flex items-center justify-between gap-3"><span className="text-white/70">{source.name}</span><div className="flex items-center gap-2">{source.adapter !== 'curated' && <button disabled={Boolean(busy)} onClick={() => action(`run-${source.id}`, () => fetch('/api/admin/exposure/collect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sourceId: source.id }) }))} className="text-[#00E5FF]/70">RUN</button>}<button disabled={Boolean(busy)} onClick={() => action(source.id, () => fetch('/api/admin/exposure', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'source_toggle', sourceId: source.id, enabled: !source.enabled }) }))} className={source.enabled ? 'text-emerald-300' : 'text-white/30'}>{source.enabled ? 'ENABLED' : 'OFF'}</button></div></div>
                  <p className="mt-1 text-white/30">Every {source.cadenceMinutes || 'manual'} min · failures {source.consecutiveFailures}</p>
                  {source.lastError && <p className="mt-1 line-clamp-2 text-red-300/70">{source.lastError}</p>}
                </div>)}
              </div>
            </div>
            <CuratedForm onSubmit={(body) => action('curated', () => fetch('/api/admin/exposure', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }))} busy={busy === 'curated'} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {(['staged', 'approved', 'rejected', 'suppressed', 'all'] as const).map(status => <button key={status} onClick={() => setFilter(status)} className={`rounded border px-3 py-1.5 text-[9px] uppercase tracking-wider ${filter === status ? 'border-[#EC407A]/50 bg-[#EC407A]/10 text-[#FF80AB]' : 'border-white/10 text-white/35'}`}>{status}</button>)}
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {snapshot.records.map(record => <article key={record.id} className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-start justify-between gap-3"><div><p className="text-[8px] tracking-wider text-[#00E5FF]">{record.sourceName} · {record.category.replaceAll('_', ' ')}</p><h3 className="mt-1 text-sm text-[#F4E8BC]">{record.title}</h3><p className="mt-1 text-[9px] text-white/40">{record.organization}</p></div><span className="rounded border border-white/10 px-2 py-1 text-[8px] uppercase text-white/40">{record.status}</span></div>
              <p className="mt-3 text-[10px] leading-5 text-white/55">{record.summary}</p>
              <p className="mt-2 text-[8px] text-white/30">{record.provenanceLabel}</p>
              {record.location && <p className="mt-1 text-[8px] text-white/30">{record.location.label} · {record.location.basis.replaceAll('_', ' ')} · {Math.round(record.location.confidence * 100)}% confidence</p>}
              <div className="mt-4 flex flex-wrap gap-2"><a href={record.sourceUrl} target="_blank" rel="noreferrer" className="rounded border border-white/10 px-2 py-1.5 text-[8px] text-white/50">SOURCE ↗</a><ReviewButton label="APPROVE" color="text-emerald-300" onClick={() => review(record, 'approved')} disabled={busy === record.id} /><ReviewButton label="REJECT" color="text-red-300" onClick={() => review(record, 'rejected')} disabled={busy === record.id} /><ReviewButton label="SUPPRESS" color="text-amber-300" onClick={() => review(record, 'suppressed')} disabled={busy === record.id} /></div>
              <RecordEditor record={record} busy={busy === `edit-${record.id}`} onSave={(body) => action(`edit-${record.id}`, () => fetch(`/api/admin/exposure/${record.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }))} />
            </article>)}
            {snapshot.records.length === 0 && <p className="col-span-full rounded border border-dashed border-white/10 p-8 text-center text-xs text-white/30">No {filter === 'all' ? '' : filter} records.</p>}
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-2"><HistoryPanel title="COLLECTION HISTORY" empty="No collection runs yet.">{snapshot.runs.map(run => <div key={run.id} className="border-b border-white/5 py-2 last:border-0"><div className="flex justify-between gap-3"><span className="text-white/60">{run.sourceId}</span><span className={run.status === 'success' ? 'text-emerald-300' : 'text-red-300'}>{run.status}</span></div><p className="mt-1 text-white/30">{formatDate(run.startedAt)} · discovered {run.discovered} · staged {run.staged} · rejected {run.rejected}</p>{run.error && <p className="mt-1 text-red-300/70">{run.error}</p>}</div>)}</HistoryPanel><HistoryPanel title="IMMUTABLE AUDIT HISTORY" empty="No audit events yet.">{snapshot.audits.map(audit => <div key={audit.id} className="border-b border-white/5 py-2 last:border-0"><div className="flex justify-between gap-3"><span className="text-white/60">{audit.action.replaceAll('_', ' ')}</span><span className="text-white/25">{formatDate(audit.createdAt)}</span></div><p className="mt-1 text-white/30">{audit.actor}{audit.previousStatus || audit.nextStatus ? ` · ${audit.previousStatus || 'none'} → ${audit.nextStatus || 'none'}` : ''}</p>{audit.note && <p className="mt-1 text-white/35">{audit.note}</p>}</div>)}</HistoryPanel></div>
        </>
      )}
    </section>
  );
}

function RecordEditor({ record, busy, onSave }: { record: AdminRecord; busy: boolean; onSave: (body: Record<string, unknown>) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: record.title, summary: record.summary, label: record.location?.label || '', city: record.location?.city || '',
    region: record.location?.region || '', country: record.location?.country || '', latitude: String(record.location?.latitude ?? ''),
    longitude: String(record.location?.longitude ?? ''), basis: record.location?.basis || 'inferred_region', confidence: String(record.location?.confidence ?? 0.65),
  });
  const field = (key: keyof typeof form) => ({ value: form[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(current => ({ ...current, [key]: event.target.value })) });
  return <details className="mt-3 rounded border border-white/5" open={open} onToggle={event => setOpen(event.currentTarget.open)}><summary className="cursor-pointer px-2 py-2 text-[8px] tracking-wider text-[#00E5FF]/70">EDIT RECORD & LOCATION</summary><form onSubmit={event => { event.preventDefault(); void onSave({ status: record.status, note: 'Operator reviewed record metadata and location.', title: form.title, summary: form.summary, location: { label: form.label, city: form.city, region: form.region, country: form.country, latitude: Number(form.latitude), longitude: Number(form.longitude), basis: form.basis, confidence: Number(form.confidence) } }); }} className="grid gap-2 border-t border-white/5 p-3 sm:grid-cols-2"><Input label="TITLE" required className="sm:col-span-2" {...field('title')} /><TextArea label="SUMMARY" required className="sm:col-span-2" {...field('summary')} /><Input label="PUBLIC LOCATION LABEL" required className="sm:col-span-2" {...field('label')} /><Input label="CITY" {...field('city')} /><Input label="REGION" {...field('region')} /><Input label="COUNTRY" required {...field('country')} /><Select label="LOCATION BASIS" {...field('basis')} options={[['verified_organization', 'Verified organization'], ['verified_facility', 'Verified facility'], ['document_mention', 'Document mention'], ['inferred_region', 'Inferred region']]} /><Input label="LATITUDE" required type="number" min="-90" max="90" step="any" {...field('latitude')} /><Input label="LONGITUDE" required type="number" min="-180" max="180" step="any" {...field('longitude')} /><Input label="CONFIDENCE 0–1" required type="number" min="0" max="1" step="0.01" {...field('confidence')} /><div className="flex items-end"><button disabled={busy} className="w-full rounded border border-[#00E5FF]/30 px-3 py-2 text-[8px] tracking-wider text-[#00E5FF] disabled:opacity-40">{busy ? 'SAVING…' : 'SAVE REVIEW EDITS'}</button></div></form></details>;
}

function HistoryPanel({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return <details className="rounded-lg border border-white/10 p-4"><summary className="cursor-pointer text-[9px] tracking-[0.2em] text-[#00E5FF]">{title}</summary><div className="mt-3 max-h-72 overflow-y-auto text-[8px]">{hasChildren ? children : <p className="text-white/30">{empty}</p>}</div></details>;
}

function formatDate(value: string | null) { return value ? new Date(value).toLocaleString() : 'pending'; }

function ReviewButton({ label, color, onClick, disabled }: { label: string; color: string; onClick: () => void; disabled: boolean }) {
  return <button onClick={onClick} disabled={disabled} className={`rounded border border-white/10 px-2 py-1.5 text-[8px] disabled:opacity-30 ${color}`}>{label}</button>;
}

function SetupNotice() {
  return <div className="mt-5 rounded-lg border border-amber-300/20 bg-amber-300/5 p-4 text-xs leading-5 text-amber-100/70">Set <code>DATABASE_URL</code>, a 32+ character <code>EAGLE_EYE_COLLECTOR_SECRET</code>, and <code>EAGLE_EYE_EXPOSURE_ENABLED=true</code>, then run the database migration. The layer remains hidden and returns no records until this is complete.</div>;
}

function CuratedForm({ onSubmit, busy }: { onSubmit: (body: Record<string, unknown>) => Promise<void>; busy: boolean }) {
  const [form, setForm] = useState({ sourceKind: 'archive', organizationName: '', title: '', summary: '', sourceUrl: '', category: 'transparency_archive', accessibility: 'searchable', city: '', region: '', country: 'United States', latitude: '', longitude: '', basis: 'inferred_region' });
  const field = (key: keyof typeof form) => ({ value: form[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(current => ({ ...current, [key]: event.target.value })) });
  return <form onSubmit={event => { event.preventDefault(); void onSubmit({ ...form, location: { label: [form.city, form.region, form.country].filter(Boolean).join(', '), city: form.city, region: form.region, country: form.country, latitude: Number(form.latitude), longitude: Number(form.longitude), basis: form.basis, confidence: form.basis.startsWith('verified_') ? 0.95 : 0.65 } }); }} className="rounded-lg border border-white/10 p-4">
    <h3 className="text-[9px] tracking-[0.2em] text-[#00E5FF]">CURATED METADATA</h3><p className="mt-1 text-[9px] text-white/35">Add a public archive landing page or company transparency record. No file is downloaded.</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-2"><Input label="ORGANIZATION" required {...field('organizationName')} /><Input label="TITLE" required {...field('title')} /><Select label="SOURCE TYPE" {...field('sourceKind')} options={[['archive', 'Archive'], ['company', 'Company']]} /><Select label="CATEGORY" {...field('category')} options={categories.map(value => [value, value.replaceAll('_', ' ')])} /><Input label="HTTPS SOURCE URL" required type="url" className="sm:col-span-2" {...field('sourceUrl')} /><TextArea label="SUMMARY" required className="sm:col-span-2" {...field('summary')} /><Input label="CITY" {...field('city')} /><Input label="REGION" {...field('region')} /><Input label="COUNTRY" required {...field('country')} /><Select label="LOCATION BASIS" {...field('basis')} options={[['verified_organization', 'Verified organization'], ['verified_facility', 'Verified facility'], ['document_mention', 'Document mention'], ['inferred_region', 'Inferred region']]} /><Input label="LATITUDE" required type="number" step="any" {...field('latitude')} /><Input label="LONGITUDE" required type="number" step="any" {...field('longitude')} /></div>
    <button disabled={busy} className="mt-3 rounded border border-[#EC407A]/40 px-3 py-2 text-[9px] tracking-wider text-[#FF80AB] disabled:opacity-40">{busy ? 'STAGING…' : 'STAGE FOR REVIEW'}</button>
  </form>;
}

function Input({ label, className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className={`text-[8px] tracking-wider text-white/35 ${className}`}>{label}<input {...props} className="mt-1 w-full rounded border border-white/10 bg-black/30 px-2 py-2 text-[10px] text-white/75 outline-none focus:border-[#EC407A]/40" /></label>; }
function TextArea({ label, className = '', ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) { return <label className={`text-[8px] tracking-wider text-white/35 ${className}`}>{label}<textarea {...props} rows={3} className="mt-1 w-full rounded border border-white/10 bg-black/30 px-2 py-2 text-[10px] text-white/75 outline-none focus:border-[#EC407A]/40" /></label>; }
function Select({ label, options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: string[][] }) { return <label className="text-[8px] tracking-wider text-white/35">{label}<select {...props} className="mt-1 w-full rounded border border-white/10 bg-[#080A10] px-2 py-2 text-[10px] capitalize text-white/75">{options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>; }
