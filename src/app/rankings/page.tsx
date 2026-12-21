import type { Metadata } from 'next';
import NationalRankingsPage from './national/[gender]/[age]/page';

const title = 'National Youth Soccer Rankings | Soccer Near Me';
const description =
  'National rankings for U13 to U19 boys and girls club soccer teams across ECNL, MLS NEXT, Girls Academy and National League. Records and ratings, updated weekly.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://www.soccer-near-me.com/rankings' },
  // og:image comes from ./opengraph-image.tsx
  openGraph: { title, description, url: 'https://www.soccer-near-me.com/rankings', siteName: 'Soccer Near Me', type: 'website' },
};

// /rankings shows the Boys U16 national table; the pills link to every other gender and age.
export default function RankingsPage() {
  return <NationalRankingsPage params={Promise.resolve({ gender: 'boys', age: 'u16' })} />;
}
