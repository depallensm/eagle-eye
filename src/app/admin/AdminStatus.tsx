'use client';

import { useState } from 'react';

type Status = {
  status: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  readiness: Record<string, boolean | string>;
};

export default function AdminStatus({ initialStatus }: { initialStatus: Status }) {
  const [status, setStatus] = useState<Status | null>(initialStatus);
  const [error, setError] = useState('');

  async function refresh() {
    setError('');
    const response = await fetch('/api/admin/status', { cache: 'no-store' });
    if (!response.ok) {
      setError('The protected status endpoint could not be reached.');
      return;
    }
    setStatus(await response.json());
  }

  return (
    <section className="rounded-xl border border-[#D4AF37]/25 bg-black/35 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.25em] text-[#00E5FF]">LIVE OPERATIONS</p>
          <h2 className="mt-1 text-lg font-semibold text-[#F4E8BC]">System readiness</h2>
        </div>
        <button onClick={() => void refresh()} className="rounded border border-[#D4AF37]/40 px-3 py-2 text-[10px] tracking-[0.2em] text-[#D4AF37] hover:bg-[#D4AF37]/10">REFRESH</button>
      </div>
      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      {!status && !error && <p className="mt-4 text-sm text-white/50">Loading protected status…</p>}
      {status && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Metric label="STATUS" value={status.status.toUpperCase()} accent />
            <Metric label="VERSION" value={status.version} />
            <Metric label="UPTIME" value={`${Math.floor(status.uptimeSeconds / 60)} MIN`} />
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {Object.entries(status.readiness).filter(([, value]) => typeof value === 'boolean').map(([key, value]) => (
              <div key={key} className="flex items-center justify-between rounded border border-white/10 px-3 py-2 text-xs">
                <span className="text-white/65">{key.replace(/([A-Z])/g, ' $1').toUpperCase()}</span>
                <span className={value ? 'text-emerald-300' : 'text-white/35'}>{value ? 'READY' : 'OPTIONAL / OFF'}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[10px] text-white/35">Last checked {new Date(status.timestamp).toLocaleString()}</p>
        </>
      )}
    </section>
  );
}

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return <div className="rounded border border-white/10 bg-white/[0.025] p-3"><p className="text-[9px] tracking-[0.2em] text-white/35">{label}</p><p className={`mt-1 text-sm font-semibold ${accent ? 'text-emerald-300' : 'text-[#D4AF37]'}`}>{value}</p></div>;
}
