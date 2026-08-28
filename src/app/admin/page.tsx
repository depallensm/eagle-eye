import { cookies } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminStatus from './AdminStatus';
import ExposureAdmin from './ExposureAdmin';
import { ADMIN_COOKIE_NAME, getOperationalReadiness, verifyAdminSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Operations admin', robots: { index: false, follow: false } };

export default async function AdminPage() {
  const cookieStore = await cookies();
  const session = verifyAdminSession(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  if (!session) redirect('/admin/login');
  const readiness = getOperationalReadiness();
  const initialStatus = {
    status: 'operational',
    version: '0.1.0',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    readiness,
  };

  return (
    <main className="min-h-screen bg-[#07090D] px-5 py-8 font-mono text-white">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 pb-6">
          <div className="flex items-center gap-4">
            <Image src="/eagle-eye-mark.svg" alt="Eagle Eye" width={56} height={56} priority />
            <div><p className="text-[10px] tracking-[0.28em] text-[#00E5FF]">EAGLE EYE</p><h1 className="mt-1 text-2xl font-semibold text-[#F4E8BC]">Operations admin</h1></div>
          </div>
          <div className="flex items-center gap-3 text-xs"><Link href="/" className="rounded border border-white/15 px-3 py-2 text-white/65 hover:text-white">PUBLIC MAP</Link><form method="post" action="/api/admin/logout"><button className="rounded border border-[#D4AF37]/35 px-3 py-2 text-[#D4AF37]">SIGN OUT</button></form></div>
        </header>
        <div className="mt-7 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <AdminStatus initialStatus={initialStatus} />
          <aside className="rounded-xl border border-white/10 bg-white/[0.025] p-5">
            <p className="text-[10px] tracking-[0.25em] text-[#00E5FF]">OPERATOR</p>
            <p className="mt-2 text-lg text-[#F4E8BC]">{session.username}</p>
            <p className="mt-1 text-xs text-white/40">Session expires {new Date(session.expiresAt).toLocaleString()}</p>
            <div className="mt-6 space-y-3 text-xs">
              <AdminLink href="/api/health" label="Public health endpoint" />
              <AdminLink href="/docs" label="API documentation" />
              <AdminLink href="https://github.com/depallensm/eagle-eye" label="Source repository" external />
            </div>
          </aside>
        </div>
        <section className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-5">
          <p className="text-[10px] tracking-[0.25em] text-[#00E5FF]">DEPLOYMENT</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Config label="PUBLIC SITE URL" value={readiness.publicSiteUrl} />
            <Config label="CORE KEYLESS FEEDS" value="ENABLED" ready />
            <Config label="ADMIN AUTH" value={readiness.admin ? 'CONFIGURED' : 'DISABLED'} ready={readiness.admin} />
          </div>
          <p className="mt-5 text-xs leading-5 text-white/40">This first admin layer intentionally exposes readiness only. Secrets remain server-side. Future control modules can add source scheduling, layer policy, audit events, and role-based operators without changing the public dashboard.</p>
        </section>
        <ExposureAdmin />
      </div>
    </main>
  );
}

function AdminLink({ href, label, external = false }: { href: string; label: string; external?: boolean }) {
  return <Link href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined} className="flex items-center justify-between rounded border border-white/10 px-3 py-3 text-white/60 hover:border-[#00E5FF]/30 hover:text-[#00E5FF]"><span>{label}</span><span>↗</span></Link>;
}

function Config({ label, value, ready = false }: { label: string; value: string; ready?: boolean }) {
  return <div className="rounded border border-white/10 p-3"><p className="text-[9px] tracking-[0.18em] text-white/35">{label}</p><p className={`mt-2 break-all text-xs ${ready ? 'text-emerald-300' : 'text-[#D4AF37]'}`}>{value}</p></div>;
}
