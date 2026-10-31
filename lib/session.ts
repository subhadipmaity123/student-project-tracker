import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'teacher_tracker_session';
const SESSION_SECONDS = 8 * 60 * 60;
export interface SessionUser { id: string; email: string; exp: number }
function sign(payload: string, secret: string) { return createHmac('sha256', secret).update(payload).digest('base64url'); }
export function createSession(user: { id: string; email: string }, secret: string) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, email: user.email, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString('base64url');
  return payload + '.' + sign(payload, secret);
}
export function readSession(token: string | undefined, secret: string | undefined): SessionUser | null {
  if (!token || !secret) return null;
  const [payload, supplied] = token.split('.');
  if (!payload || !supplied) return null;
  const expected = sign(payload, secret);
  const a = Buffer.from(supplied); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const user = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<SessionUser>;
    return user.id && user.email && user.exp && user.exp > Date.now() / 1000 ? user as SessionUser : null;
  } catch { return null; }
}
export function isValidSession(token: string | undefined, secret: string | undefined) { return Boolean(readSession(token, secret)); }
