import { NextRequest, NextResponse } from 'next/server';
import { isValidSession, SESSION_COOKIE } from '@/lib/session';
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith('/api/auth/')) return NextResponse.next();
  const valid = isValidSession(request.cookies.get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET);
  if (valid && (pathname === '/login' || pathname === '/reset-password')) return NextResponse.redirect(new URL('/', request.url));
  // App pages are public for browsing; private data APIs enforce sessions themselves.
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
