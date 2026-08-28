import Link from 'next/link';
import Image from 'next/image';
import { getAdminConfiguration } from '@/lib/admin-auth';

export const metadata = { title: 'Admin sign in', robots: { index: false, follow: false } };

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const configured = getAdminConfiguration().configured;

  return (
    <main className="min-h-screen bg-[#07090D] px-5 py-12 font-mono text-white">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-3 text-[#D4AF37]">
          <Image src="/eagle-eye-mark.svg" alt="" width={44} height={44} priority />
          <span className="font-semibold tracking-[0.25em]">EAGLE EYE</span>
        </Link>
        <section className="mt-10 rounded-2xl border border-[#D4AF37]/30 bg-white/[0.025] p-6 shadow-2xl">
          <p className="text-[10px] tracking-[0.25em] text-[#00E5FF]">PROTECTED OPERATIONS</p>
          <h1 className="mt-2 text-2xl font-semibold text-[#F4E8BC]">Admin sign in</h1>
          <p className="mt-2 text-sm leading-6 text-white/50">The public intelligence map remains open. This area is restricted to authorized operators.</p>
          {!configured && (
            <div className="mt-5 rounded border border-amber-400/30 bg-amber-400/10 p-3 text-xs leading-5 text-amber-100">
              Admin access is disabled until the deployment sets <code>EAGLE_EYE_ADMIN_PASSWORD</code> and <code>EAGLE_EYE_ADMIN_SESSION_SECRET</code>.
            </div>
          )}
          {error === 'invalid' && <p className="mt-5 rounded border border-red-400/30 bg-red-400/10 p-3 text-xs text-red-200">The username or password is incorrect.</p>}
          {error === 'not-configured' && <p className="mt-5 rounded border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-100">Admin access has not been configured on this deployment.</p>}
          <form method="post" action="/api/admin/session" className="mt-6 space-y-4">
            <label className="block text-xs text-white/60">USERNAME<input name="username" autoComplete="username" defaultValue="admin" required className="mt-2 w-full rounded border border-white/15 bg-black/50 px-3 py-3 text-white outline-none focus:border-[#00E5FF]/60" /></label>
            <label className="block text-xs text-white/60">PASSWORD<input name="password" type="password" autoComplete="current-password" required className="mt-2 w-full rounded border border-white/15 bg-black/50 px-3 py-3 text-white outline-none focus:border-[#00E5FF]/60" /></label>
            <button disabled={!configured} className="w-full rounded bg-[#D4AF37] px-4 py-3 text-xs font-bold tracking-[0.2em] text-black transition hover:bg-[#E8C95C] disabled:cursor-not-allowed disabled:opacity-35">ENTER ADMIN</button>
          </form>
        </section>
      </div>
    </main>
  );
}
