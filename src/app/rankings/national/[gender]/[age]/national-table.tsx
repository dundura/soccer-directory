'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { RankedTeam } from '@/lib/usys-rankings';

const SIZES = [25, 50, 100, 250, 500, 0] as const; // 0 = all

function Move({ team }: { team: RankedTeam }) {
  if (team.isNew) return <span className="text-xs font-bold text-blue-600">NEW</span>;
  if (!team.move) return <span className="text-slate-300">—</span>;
  return team.move > 0 ? (
    <span className="text-xs font-bold text-emerald-600">▲{team.move}</span>
  ) : (
    <span className="text-xs font-bold text-red-500">▼{-team.move}</span>
  );
}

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

export function NationalTable({ teams }: { teams: RankedTeam[] }) {
  const [size, setSize] = useState<number>(100);
  const [q, setQ] = useState('');

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term
      ? teams.filter((t) => `${t.name} ${t.club} ${t.state}`.toLowerCase().includes(term))
      : teams;
    return size ? list.slice(0, size) : list;
  }, [teams, size, q]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          {SIZES.map((s) => (
            <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={size === s}
              className={`rounded-md px-3 py-1 text-xs font-bold ${size === s ? 'bg-[#0B2545] text-white' : 'text-slate-500 hover:text-slate-900'}`}>
              {s ? `Top ${s}` : 'All'}
            </button>
          ))}
        </div>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search teams, clubs or states"
          aria-label="Search teams, clubs or states"
          className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400 sm:max-w-xs" />
        <span className="ml-auto text-xs text-slate-500">{shown.length} / {teams.length} shown</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" role="table" aria-label="Team rankings">
        <div role="row" className="grid grid-cols-[2.5rem_2.5rem_1fr_4.5rem] items-center gap-x-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid-cols-[2.5rem_3rem_1fr_4rem_5.5rem_4rem_5.5rem]">
          <span role="columnheader">Rk</span>
          <span role="columnheader">Mv</span>
          <span role="columnheader">Team</span>
          <span role="columnheader" className="hidden md:block">State</span>
          <span role="columnheader" className="hidden md:block">W-L-T</span>
          <span role="columnheader" className="hidden md:block">SOS</span>
          <span role="columnheader" className="text-right">Rating</span>
        </div>
        {shown.map((t, i) => (
          <div key={t.id} role="row"
            className={`grid grid-cols-[2.5rem_2.5rem_1fr_4.5rem] items-center gap-x-3 border-b border-slate-100 px-4 py-2.5 last:border-b-0 hover:bg-blue-50/60 md:grid-cols-[2.5rem_3rem_1fr_4rem_5.5rem_4rem_5.5rem] ${i % 2 ? 'bg-slate-50/50' : ''}`}>
            <RankBadge rank={t.rank} />
            <Move team={t} />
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
        {!shown.length && <div className="px-4 py-10 text-center text-sm text-slate-500">No teams match your search.</div>}
      </div>
    </div>
  );
}
