import { NextResponse } from 'next/server';
import { authRequest, sessionSecret, ACCESS_COOKIE } from '@/lib/supabase-auth';
import { createSession, SESSION_COOKIE } from '@/lib/session';
export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const secret = sessionSecret();
  if (!secret || secret.length < 32) return NextResponse.json({ error: 'The server session secret is not configured.' }, { status: 503 });
  const { configured, response } = await authRequest('token?grant_type=password', { email: body.email?.trim().toLowerCase(), password: body.password });
  if (!configured) return NextResponse.json({ error: 'Account sign-in is unavailable until the app administrator configures Supabase Auth.' }, { status: 503 });
  if (!response?.ok) return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 });
  const result = await response.json() as { user?: { id: string; email: string }; access_token?: string; expires_in?: number };
  if (!result.user?.id || !result.user.email || !result.access_token) return NextResponse.json({ error: 'Could not verify account.' }, { status: 401 });
  const out = NextResponse.json({ ok: true, user: { id: result.user.id, email: result.user.email } });
  out.cookies.set(SESSION_COOKIE, createSession(result.user, secret), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 });
  out.cookies.set(ACCESS_COOKIE, result.access_token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: result.expires_in || 3600 });
  return out;
}


