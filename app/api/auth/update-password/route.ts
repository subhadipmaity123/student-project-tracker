import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { authConfig, ACCESS_COOKIE } from '@/lib/supabase-auth';
export async function POST(request: Request) {
  let body: { password?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (!body.password || body.password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
  const config = authConfig(); const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!config || !accessToken) return NextResponse.json({ error: 'Recovery session expired. Request a new reset link.' }, { status: 401 });
  const response = await fetch(config.url + '/auth/v1/user', { method: 'PUT', headers: { apikey: config.key, Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: body.password }), cache: 'no-store' });
  if (!response.ok) return NextResponse.json({ error: 'Could not update password. Request a new reset link.' }, { status: 400 });
  return NextResponse.json({ ok: true });
}


