import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isAge, isGender, loadNational } from '@/lib/usys-rankings';

export const dynamic = 'force-dynamic';

// The full national table for one gender/age. Signed-in users only: the public page shows the Top 25.
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Sign in to see the full rankings' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const gender = searchParams.get('gender') || '';
  const age = searchParams.get('age') || '';
  if (!isGender(gender) || !isAge(age)) return NextResponse.json({ error: 'Unknown table' }, { status: 400 });
  return NextResponse.json({ teams: await loadNational(gender, age) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
