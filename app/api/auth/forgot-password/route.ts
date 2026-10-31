import { NextResponse } from 'next/server';
import { authRequest } from '@/lib/supabase-auth';
export async function POST(request: Request) {
  let body: { email?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const origin = new URL(request.url).origin;
  const { configured, response } = await authRequest('recover?redirect_to=' + encodeURIComponent(origin + '/reset-password'), { email: body.email?.trim().toLowerCase() });
  if (!configured) return NextResponse.json({ error: 'Password recovery is unavailable until the app administrator configures Supabase Auth.' }, { status: 503 });
  if (!response?.ok) return NextResponse.json({ error: 'Could not send recovery email. Check the address and email settings.' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
