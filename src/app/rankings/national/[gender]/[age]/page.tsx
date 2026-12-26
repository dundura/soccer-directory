import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { AGES, FREE_ROWS, GENDERS, ageLabel, genderLabel, isAge, isGender, loadIndex, loadNational } from '@/lib/usys-rankings';
import { NationalTable } from './national-table';
import { ogMeta } from '@/lib/og';

type Params = { gender: string; age: string };

export function generateStaticParams() {
  return GENDERS.flatMap((gender) => AGES.map((age) => ({ gender, age })));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { gender, age } = await params;
  if (!isGender(gender) || !isAge(age)) return {};
  const title = `${ageLabel(age)} ${genderLabel(gender)} National Youth Soccer Rankings | MyGuestPlayers`;
  const description = `${ageLabel(age)} ${genderLabel(gender).toLowerCase()} club soccer rankings across ECNL, MLS NEXT, Girls Academy and National League: records, strength of schedule and ratings. Updated weekly.`;
  return ogMeta(title, description, null, `/rankings/national/${gender}/${age}`, {
    card: { group: "rankings", name: `${ageLabel(age)} ${genderLabel(gender)} national rankings`, sub: "Updated weekly" },
  });
}

export default async function NationalRankingsPage({ params }: { params: Promise<Params> }) {
  const { gender, age } = await params;
  if (!isGender(gender) || !isAge(age)) notFound();
  const [teams, index] = await Promise.all([loadNational(gender, age), loadIndex()]);

  const pill = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
      active ? 'bg-white text-[#0B2545]' : 'text-white/80 hover:text-white hover:bg-white/10'
    }`;

  return (
    <div className="min-h-screen bg-[#F1F5F9]">
      <section className="bg-[linear-gradient(140deg,#071529_0%,#0E3272_55%,#1A5DC8_100%)] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <nav className="mb-4 text-sm text-white/70">
            <Link href="/rankings" className="hover:text-white">Rankings</Link>
            <span className="mx-2">/</span>
            <span>National</span>
          </nav>
          <h1 className="font-[family-name:var(--font-display,'Outfit')] text-3xl font-black tracking-tight md:text-5xl">
            {ageLabel(age)} {genderLabel(gender)} National Rankings
          </h1>
          <p className="mt-2 text-white/75">
            Top club teams in the country across ECNL, MLS NEXT, Girls Academy and National League. Updated weekly.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex rounded-lg bg-white/10 p-1">
              {GENDERS.map((g) => (
                <Link key={g} href={`/rankings/national/${g}/${age}`} className={pill(g === gender)}>
                  {genderLabel(g)}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap rounded-lg bg-white/10 p-1">
              {AGES.map((a) => (
                <Link key={a} href={`/rankings/national/${gender}/${a}`} className={pill(a === age)}>
                  {ageLabel(a)}
                </Link>
              ))}
            </div>
          </div>
          {index.updated && <p className="mt-4 text-xs text-white/60">Rankings updated {index.updated}</p>}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <NationalTable preview={teams.slice(0, FREE_ROWS)} total={teams.length} gender={gender} age={age} />
        <p className="mt-4 text-xs text-slate-500">Rankings by National Youth Soccer Rankings.</p>
      </div>
    </div>
  );
}
