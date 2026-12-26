import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ageLabel, genderLabel, loadIndex, loadTeam, loadNational, type RankedTeam } from '@/lib/usys-rankings';
import { ogMeta } from '@/lib/og';

export const revalidate = 86400;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Params = { id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const t = await loadTeam(id);
  if (!t) return {};
  const where = t.detail?.meta?.split(' · ')[2] || t.ranked.state;
  const title = `${t.ranked.name} | ${ageLabel(t.age)} ${genderLabel(t.gender)} Soccer Ranking`;
  const description = `${t.ranked.name} (${t.ranked.club}, ${where}) is ranked #${t.ranked.rank} in ${ageLabel(t.age)} ${genderLabel(t.gender).toLowerCase()} club soccer (${t.ranked.w}-${t.ranked.l}-${t.ranked.t}). Results, schedule strength and rank history.`;
  return ogMeta(title, description, null, `/rankings/teams/${id}`, {
    card: { group: "rankings", name: t.ranked.name, sub: `#${t.ranked.rank} ${ageLabel(t.age)} ${genderLabel(t.gender)}` },
  });
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 font-[family-name:var(--font-display,'Outfit')] text-2xl font-black text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

const resColor: Record<string, string> = { W: 'bg-emerald-500', L: 'bg-red-500', T: 'bg-slate-400' };

function Logo({ src, name, size = 72 }: { src: string | null; name: string; size?: number }) {
  if (!src)
    return (
      <div style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-2xl bg-white/15 text-3xl font-black text-white">
        {name.charAt(0)}
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`${name} logo`} width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-2xl bg-white object-contain p-1.5" />;
}

export default async function TeamPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const t = await loadTeam(id);
  if (!t) notFound();
  const { ranked: r, detail: d, gender, age } = t;
  const index = await loadIndex();
  const table = await loadNational(gender, age);
  const stateTeams: RankedTeam[] = table.filter((x) => x.state === r.state).slice(0, 10);
  const metaParts = d?.meta ? d.meta.split(' · ') : [genderLabel(gender), ageLabel(age), r.state];
  const nationalHref = `/rankings/national/${gender}/${age}`;
  const move = d?.move ?? r.move ?? 0;

  return (
    <div className="min-h-screen bg-[#F1F5F9]">
      <section className="bg-[linear-gradient(140deg,#071529_0%,#0E3272_55%,#1A5DC8_100%)] text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
          <nav className="mb-5 text-sm text-white/70">
            <Link href="/rankings" className="hover:text-white">Rankings</Link>
            <span className="mx-2">/</span>
            <Link href={nationalHref} className="hover:text-white">{ageLabel(age)} {genderLabel(gender)}</Link>
            <span className="mx-2">/</span>
            <span className="text-white/90">{r.name}</span>
          </nav>
          <div className="flex items-center gap-4 md:gap-6">
            <Logo src={d?.logo ?? r.logo} name={r.club} />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/70">{metaParts.join(' · ')}</p>
              <h1 className="font-[family-name:var(--font-display,'Outfit')] text-2xl font-black leading-tight tracking-tight md:text-4xl">
                {r.name} <span className="text-white/60 text-lg md:text-2xl font-bold">— {ageLabel(age)} {genderLabel(gender)} Soccer</span>
              </h1>
              <p className="mt-1 text-white/80">{r.club}</p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Stat label="National rank" value={`#${r.rank}`}
            sub={move > 0 ? <span className="font-bold text-emerald-600">▲{move} this week</span> : move < 0 ? <span className="font-bold text-red-500">▼{-move} this week</span> : 'No change'} />
          <Stat label="State rank" value={d?.stateRank ? `#${d.stateRank}` : '—'} sub={r.state} />
          <Stat label="Record (W-L-T)" value={`${r.w}-${r.l}-${r.t}`} sub={d?.games ? `${d.games} games` : undefined} />
          <Stat label="Rating" value={r.rating.toFixed(1)} />
          <Stat label="Strength of schedule" value={d?.sos ?? (r.sos != null ? r.sos.toFixed(3).replace(/^0/, '') : '—')} sub="Opponent strength" />
          <Stat label="Goals" value={d?.goals ?? '—'} sub={d?.goalDiff} />
        </div>

        {d && d.results.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-lg font-extrabold text-slate-900">Recent results</h2>
            <ul className="divide-y divide-slate-100">
              {d.results.map((g, i) => (
                <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="w-20 shrink-0 text-xs text-slate-500">{g.date}</span>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold text-white ${resColor[g.res] || 'bg-slate-400'}`}>{g.res}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-slate-500">{g.ha} </span>
                    {g.oppRank && <span className="mr-1 text-xs font-bold text-slate-400">#{g.oppRank}</span>}
                    {g.oppId ? <Link href={`/rankings/teams/${g.oppId}`} className="font-semibold text-slate-900 hover:text-blue-600 hover:underline">{g.opp}</Link> : <span className="font-semibold">{g.opp}</span>}
                    {g.type && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">{g.type}</span>}
                  </span>
                  <span className="shrink-0 font-mono font-bold text-slate-900">{g.score}</span>
                </li>
              ))}
            </ul>
            {d.resultsTotal > d.results.length && <p className="mt-2 text-xs text-slate-500">Last {d.results.length} of {d.resultsTotal} results</p>}
          </section>
        )}

        {d && (
          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-lg font-extrabold text-slate-900">Season breakdown</h2>
              <dl className="space-y-2.5 text-sm">
                {d.last5 && d.last5.length > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Last 5</dt>
                    <dd className="flex gap-1">{d.last5.map((x, i) => <span key={i} className={`flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white ${resColor[x]}`}>{x}</span>)}</dd>
                  </div>
                )}
                {d.breakdown.map((b) => (
                  <div key={b.label} className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-slate-500">{b.label}</dt>
                    <dd className="text-right font-semibold text-slate-900">
                      {b.teamId ? <Link href={`/rankings/teams/${b.teamId}`} className="hover:text-blue-600 hover:underline">{b.value}</Link> : b.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-lg font-extrabold text-slate-900">Record splits (W-L-T)</h2>
              <ul className="space-y-2.5 text-sm">
                {d.splits.map((s) => (
                  <li key={s.label} className="flex justify-between gap-3">
                    <span className="text-slate-500">{s.label}</span>
                    <span className="font-mono font-semibold text-slate-900">{s.record} <span className="text-xs text-slate-400">({s.games})</span></span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {d && d.history.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-lg font-extrabold text-slate-900">National rank history</h2>
            <ol className="flex flex-wrap items-center gap-2">
              {d.history.map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  {i > 0 && <span className="text-slate-300">→</span>}
                  <div className={`rounded-lg border px-3 py-2 text-center ${i === d.history.length - 1 ? 'border-blue-300 bg-blue-50' : 'border-slate-200'}`}>
                    <p className="font-bold text-slate-900">#{h.rank}</p>
                    <p className="text-[11px] text-slate-500">{i === d.history.length - 1 ? 'Current' : h.label}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        {stateTeams.length > 1 && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-lg font-extrabold text-slate-900">Top {ageLabel(age)} {genderLabel(gender).toLowerCase()} teams in {metaParts[2] || r.state}</h2>
            <ol className="divide-y divide-slate-100 text-sm">
              {stateTeams.map((x, i) => (
                <li key={x.id} className={`flex items-center gap-3 py-2 ${x.id === r.id ? 'font-bold' : ''}`}>
                  <span className="w-6 text-right text-slate-400">{i + 1}</span>
                  <Link href={`/rankings/teams/${x.id}`} className="min-w-0 flex-1 truncate text-slate-900 hover:text-blue-600 hover:underline">{x.name}</Link>
                  <span className="text-xs text-slate-500">#{x.rank} national</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={nationalHref} className="text-sm font-semibold text-blue-600 hover:underline">← All {ageLabel(age)} {genderLabel(gender)} national rankings</Link>
          {index.updated && <p className="text-xs text-slate-500">Rankings updated {index.updated} · Rankings by National Youth Soccer Rankings.</p>}
        </div>
      </main>
    </div>
  );
}
