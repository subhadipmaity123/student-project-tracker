import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { readSession, SESSION_COOKIE } from '@/lib/session';
export async function GET() {
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET);
  if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  return NextResponse.json({ user: { id: user.id, email: user.email } });
}
