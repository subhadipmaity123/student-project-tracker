import { NextResponse } from 'next/server';
import { authRequest, authConfig, ACCESS_COOKIE } from '@/lib/supabase-auth';
import { createSession, SESSION_COOKIE } from '@/lib/session';
export async function POST(request: Request) {
  let body: { token_hash?: string; type?: string; access_token?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid recovery link.' }, { status: 400 }); }
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return NextResponse.json({ error: 'Server authentication is not configured.' }, { status: 503 });
  let user: { id: string; email: string } | undefined;
  let accessToken = body.access_token;
  let expiresIn = 3600;
  if (body.token_hash) {
    const { configured, response } = await authRequest('verify', { token_hash: body.token_hash, type: body.type || 'recovery' });
    if (!configured) return NextResponse.json({ error: 'Password recovery is not configured.' }, { status: 503 });
    if (!response?.ok) return NextResponse.json({ error: 'This recovery link is invalid or expired. Request a new one.' }, { status: 400 });
    const result = await response.json() as { user?: { id: string; email: string }; access_token?: string; expires_in?: number };
    user = result.user; accessToken = result.access_token; expiresIn = result.expires_in || expiresIn;
  } else if (accessToken) {
    const config = authConfig();
    if (!config) return NextResponse.json({ error: 'Password recovery is not configured.' }, { status: 503 });
    const response = await fetch(config.url + '/auth/v1/user', { headers: { apikey: config.key, Authorization: 'Bearer ' + accessToken }, cache: 'no-store' });
    if (!response.ok) return NextResponse.json({ error: 'This recovery link is invalid or expired. Request a new one.' }, { status: 400 });
    user = await response.json() as { id: string; email: string };
  }
  if (!user?.id || !user.email || !accessToken) return NextResponse.json({ error: 'Could not verify recovery link.' }, { status: 400 });
  const out = NextResponse.json({ ok: true, user });
  out.cookies.set(SESSION_COOKIE, createSession(user, secret), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 });
  out.cookies.set(ACCESS_COOKIE, accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: expiresIn });
  return out;
}
