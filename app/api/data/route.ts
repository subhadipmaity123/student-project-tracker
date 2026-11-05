import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { readSession, SESSION_COOKIE } from '@/lib/session';
import type { TrackerSnapshot } from '@/lib/db';
import { databaseConfig } from '@/lib/supabase-auth';
export const runtime = 'nodejs';

async function currentUser() {
  const secret = process.env.SESSION_SECRET;
  return readSession((await cookies()).get(SESSION_COOKIE)?.value, secret);
}
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const db = databaseConfig();
  if (!db) return NextResponse.json({ error: 'Cloud database is not configured.' }, { status: 503 });
  const url = db.url + '/rest/v1/tracker_accounts?user_id=eq.' + encodeURIComponent(user.id) + '&select=payload';
  const response = await fetch(url, { headers: { apikey: db.key, Authorization: 'Bearer ' + db.key }, cache: 'no-store' });
  if (!response.ok) return NextResponse.json({ error: 'Could not load cloud data.' }, { status: 502 });
  const rows = await response.json() as Array<{ payload: TrackerSnapshot }>;
  return NextResponse.json({ snapshot: rows[0]?.payload ?? null });
}
export async function PUT(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const db = databaseConfig();
  if (!db) return NextResponse.json({ error: 'Cloud database is not configured.' }, { status: 503 });
  let snapshot: TrackerSnapshot;
  try { snapshot = await request.json() as TrackerSnapshot; } catch { return NextResponse.json({ error: 'Invalid data.' }, { status: 400 }); }
  if (!snapshot || !Array.isArray(snapshot.students) || !Array.isArray(snapshot.groups) || !Array.isArray(snapshot.members) || !Array.isArray(snapshot.visits)) {
    return NextResponse.json({ error: 'Invalid tracker data.' }, { status: 400 });
  }
  snapshot.studentProgress = Array.isArray(snapshot.studentProgress) ? snapshot.studentProgress : [];
  snapshot.importedMarks = Array.isArray(snapshot.importedMarks) ? snapshot.importedMarks : [];
  snapshot.importedAttendance = Array.isArray(snapshot.importedAttendance) ? snapshot.importedAttendance : [];
  const response = await fetch(db.url + '/rest/v1/tracker_accounts?on_conflict=user_id', {
    method: 'POST', headers: { apikey: db.key, ...(db.legacy ? { Authorization: 'Bearer ' + db.key } : {}), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: user.id, payload: snapshot, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) return NextResponse.json({ error: 'Could not save cloud data.' }, { status: 502 });
  return NextResponse.json({ ok: true });
}



