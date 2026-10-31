import { NextResponse } from 'next/server';
import { authRequest, sessionSecret, ACCESS_COOKIE } from '@/lib/supabase-auth';
import { createSession, SESSION_COOKIE } from '@/lib/session';
function setCookies(response: NextResponse, user: { id: string; email: string }, accessToken: string, maxAge = 3600) {
  const secret = sessionSecret()!;
  response.cookies.set(SESSION_COOKIE, createSession(user, secret), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 60 * 60 });
  response.cookies.set(ACCESS_COOKIE, accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge });
}
export async function POST(request: Request) {
  let body: { email?: string; password?: string; name?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const email = body.email?.trim().toLowerCase();
  if (!email || !body.password || body.password.length < 8) return NextResponse.json({ error: 'Enter an email and a password with at least 8 characters.' }, { status: 400 });
  const secret = sessionSecret();
  if (!secret || secret.length < 32) return NextResponse.json({ error: 'The server session secret is not configured.' }, { status: 503 });
  const redirect = new URL('/login', request.url).toString();
  const { configured, response } = await authRequest('signup?redirect_to=' + encodeURIComponent(redirect), { email, password: body.password, data: { name: body.name?.trim() || '' } });
  if (!configured) return NextResponse.json({ error: 'Sign-up is unavailable until the app administrator configures Supabase Auth.' }, { status: 503 });
  if (!response?.ok) {
    const result = await response?.json().catch(() => ({})) as { msg?: string; message?: string; error_description?: string };
    return NextResponse.json({ error: result.msg || result.message || result.error_description || 'Could not create account. Check the email and password.' }, { status: 400 });
  }
  const result = await response.json() as { user?: { id: string; email: string }; access_token?: string; expires_in?: number };
  if (!result.user?.id || !result.user.email) return NextResponse.json({ ok: true, confirmationRequired: true });
  const out = NextResponse.json({ ok: true, user: { id: result.user.id, email: result.user.email }, confirmationRequired: !result.access_token });
  if (result.access_token) setCookies(out, result.user, result.access_token, result.expires_in || 3600);
  return out;
}



