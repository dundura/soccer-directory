import type { Metadata } from 'next';
import NationalRankingsPage from './national/[gender]/[age]/page';

export const metadata: Metadata = {
  title: 'National Youth Soccer Rankings | Soccer Near Me',
  description:
    'National rankings for boys and girls club soccer teams, U13 to U19, across ECNL, MLS NEXT, Girls Academy and National League, with records, strength of schedule and ratings. Updated weekly.',
  alternates: { canonical: 'https://www.soccer-near-me.com/rankings' },
};

// /rankings shows the Boys U16 national table; the pills link to every other gender and age.
export default function RankingsPage() {
  return <NationalRankingsPage params={Promise.resolve({ gender: 'boys', age: 'u16' })} />;
}
