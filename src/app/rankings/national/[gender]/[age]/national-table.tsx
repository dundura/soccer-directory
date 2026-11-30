'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { signIn, useSession } from 'next-auth/react';
import type { RankedTeam } from '@/lib/usys-rankings';

const PER_PAGE = 25;

function Logo({ team }: { team: RankedTeam }) {
  const [err, setErr] = useState(false);
  if (!team.logo || err)
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#1E3A5F,#2563EB)] text-sm font-extrabold text-white">
        {team.club.charAt(0) || '?'}
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={team.logo} alt={`${team.club} logo`} loading="lazy" onError={() => setErr(true)}
      className="h-9 w-9 shrink-0 rounded-lg bg-slate-50 object-contain" />
  );
}

function RankBadge({ rank }: { rank: number }) {
  const cls =
    rank === 1 ? 'bg-[linear-gradient(135deg,#FFD700,#FFA500)] text-[#7B3F00]'
    : rank === 2 ? 'bg-[linear-gradient(135deg,#D1D5DB,#9CA3AF)] text-slate-700'
    : rank === 3 ? 'bg-[linear-gradient(135deg,#D97706,#B45309)] text-white'
    : rank <= 10 ? 'border-2 border-blue-200 bg-blue-50 text-blue-700'
    : 'border-2 border-slate-200 bg-slate-50 text-slate-500';
  return <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${cls}`}>{rank}</div>;
}

// Free account form shown under the Top 25. Creates the account (or signs in) without leaving the page.
function UnlockCard({ total }: { total: number }) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, from: window.location.pathname }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Sign up failed');
      }
      const r = await signIn('credentials', { email, password, redirect: false });
      if (r?.error) throw new Error(mode === 'login' ? 'Invalid email or password' : 'Account created. Please sign in.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
    setBusy(false);
  }

  const input = 'h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400';
  return (
    <div id="unlock-rankings" className="border-t border-slate-200 bg-white px-4 py-10">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B2545] text-xl text-white" aria-hidden>🔒</div>
        <h2 className="text-xl font-extrabold text-slate-900">See all {total.toLocaleString()} ranked teams</h2>
        <p className="mt-1 text-sm text-slate-600">
          Create a free account to unlock the full rankings, search for any team and see where your club stands.
        </p>
        <form onSubmit={submit} className="mt-5 space-y-3 text-left">
          {mode === 'signup' && (
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" required autoComplete="name" />
          )}
          <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" required autoComplete="email" />
          <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signup' ? 'Password (min. 6 characters)' : 'Password'} aria-label="Password" required
            minLength={mode === 'signup' ? 6 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
          <button type="submit" disabled={busy}
            className="h-11 w-full rounded-lg bg-[#DC373E] text-sm font-bold text-white hover:bg-[#c42f35] disabled:opacity-60">
            {busy ? 'Please wait...' : mode === 'signup' ? 'Create Free Account' : 'Sign In'}
          </button>
        </form>
        <p className="mt-3 text-sm text-slate-600">
          {mode === 'signup' ? 'Already have an account? ' : 'New here? '}
          <button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); }}
            className="font-bold text-blue-600 hover:underline">
            {mode === 'signup' ? 'Sign in' : 'Create a free account'}
          </button>
        </p>
        <p className="mt-2 text-xs text-slate-400">Free forever. No credit card.</p>
      </div>
    </div>
  );
}

export function NationalTable({ preview, total, gender, age }: { preview: RankedTeam[]; total: number; gender: string; age: string }) {
  const { status } = useSession();
  const signedIn = status === 'authenticated';
  const [full, setFull] = useState<RankedTeam[] | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');

  // Signed in: fetch the whole table once.
  useEffect(() => {
    if (!signedIn || full) return;
    let off = false;
    fetch(`/api/rankings/national?gender=${gender}&age=${age}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (!off && j?.teams) setFull(j.teams); })
      .catch(() => {});
    return () => { off = true; };
  }, [signedIn, full, gender, age]);

  const unlocked = signedIn && !!full;
  const goUnlock = () => document.getElementById('unlock-rankings')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const topRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!unlocked || !full) return preview;
    const term = q.trim().toLowerCase();
    return term ? full.filter((t) => `${t.name} ${t.club} ${t.state}`.toLowerCase().includes(term)) : full;
  }, [unlocked, full, preview, q]);

  // 25 teams per page. Signed out: page 1 only (the free Top 25); other pages lead to the sign-up form.
  const pages = Math.max(1, Math.ceil((unlocked ? filtered.length : total) / PER_PAGE));
  const current = Math.min(page, pages);
  const shown = unlocked ? filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE) : preview;
  const from = shown.length ? (current - 1) * PER_PAGE + 1 : 0;
  const to = (current - 1) * PER_PAGE + shown.length;

  const goTo = (p: number) => {
    if (!unlocked) { goUnlock(); return; }
    setPage(Math.max(1, Math.min(pages, p)));
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Page buttons: first, last, and two either side of the current page, with … gaps.
  const pageList: (number | '…')[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - current) <= 2) pageList.push(p);
    else if (pageList[pageList.length - 1] !== '…') pageList.push('…');
  }

  const pager = pages > 1 && (
    <nav aria-label="Rankings pages" className="flex flex-wrap items-center justify-center gap-1 py-4">
      <button type="button" onClick={() => goTo(current - 1)} disabled={unlocked && current === 1}
        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 hover:border-slate-300 disabled:opacity-40">
        ‹ Prev
      </button>
      {pageList.map((p, i) => p === '…' ? (
        <span key={`gap${i}`} className="px-1 text-slate-400">…</span>
      ) : (
        <button key={p} type="button" onClick={() => goTo(p)} aria-current={p === current ? 'page' : undefined}
          title={!unlocked && p !== 1 ? 'Create a free account to unlock' : undefined}
          className={`h-9 min-w-9 rounded-lg px-2 text-sm font-bold ${p === current ? 'bg-[#0B2545] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}>
          {!unlocked && p !== 1 ? <span aria-hidden className="text-xs">🔒</span> : null}{p}
        </button>
      ))}
      <button type="button" onClick={() => goTo(current + 1)} disabled={unlocked && current === pages}
        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 hover:border-slate-300 disabled:opacity-40">
        {!unlocked && <span aria-hidden className="mr-1 text-xs">🔒</span>}Next ›
      </button>
    </nav>
  );

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
          onFocus={() => { if (!unlocked && status === 'unauthenticated') goUnlock(); }}
          readOnly={!unlocked}
          placeholder={unlocked ? 'Search teams, clubs or states' : '🔒 Sign in to search all teams'}
          aria-label="Search teams, clubs or states"
          className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400 sm:max-w-xs" />
        <span className="ml-auto text-xs text-slate-500">{from}–{to} of {(unlocked ? filtered.length : total).toLocaleString()} teams</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" role="table" aria-label="Team rankings">
        <div role="row" className="grid grid-cols-[2.5rem_1fr_4.5rem] items-center gap-x-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid-cols-[2.5rem_1fr_4rem_5.5rem_4rem_5.5rem]">
          <span role="columnheader">Rk</span>
          <span role="columnheader">Team</span>
          <span role="columnheader" className="hidden md:block">State</span>
          <span role="columnheader" className="hidden md:block">W-L-T</span>
          <span role="columnheader" className="hidden md:block">SOS</span>
          <span role="columnheader" className="text-right">Rating</span>
        </div>
        {shown.map((t, i) => (
          <div key={t.id} role="row"
            className={`grid grid-cols-[2.5rem_1fr_4.5rem] items-center gap-x-3 border-b border-slate-100 px-4 py-2.5 last:border-b-0 hover:bg-blue-50/60 md:grid-cols-[2.5rem_1fr_4rem_5.5rem_4rem_5.5rem] ${i % 2 ? 'bg-slate-50/50' : ''}`}>
            <RankBadge rank={t.rank} />
            <div className="flex min-w-0 items-center gap-3">
              <Logo team={t} />
              <div className="min-w-0">
                <Link href={`/rankings/teams/${t.id}`} className="block truncate text-sm font-bold text-slate-900 hover:text-blue-600 hover:underline">{t.name}</Link>
                <div className="truncate text-xs text-slate-500">
                  {t.club}
                  <span className="md:hidden"> · {t.state} · {t.w}-{t.l}-{t.t}</span>
                </div>
              </div>
            </div>
            <span className="hidden text-xs font-bold text-slate-600 md:block">{t.state}</span>
            <span className="hidden font-mono text-sm text-slate-700 md:block">{t.w}-{t.l}-{t.t}</span>
            <span className="hidden font-mono text-sm text-slate-500 md:block">{t.sos != null ? t.sos.toFixed(3).replace(/^0/, '') : '—'}</span>
            <span className="text-right font-mono text-sm font-bold text-slate-900">{t.rating.toFixed(2)}</span>
          </div>
        ))}
        {unlocked && pager && <div className="border-t border-slate-200 bg-white">{pager}</div>}
        {unlocked && !shown.length && <div className="px-4 py-10 text-center text-sm text-slate-500">No teams match your search.</div>}
        {signedIn && !full && <div className="px-4 py-6 text-center text-sm text-slate-500">Loading the full rankings…</div>}
        {status === 'unauthenticated' && total > preview.length && <><div className="border-t border-slate-200 bg-white">{pager}</div><UnlockCard total={total} /></>}
      </div>
    </div>
  );
}
