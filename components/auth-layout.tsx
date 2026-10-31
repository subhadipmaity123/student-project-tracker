'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from '@/components/sidebar';
import { ThemeToggle } from '@/components/theme-toggle';
import { AuthModeProvider } from '@/components/auth-mode';
import { applySnapshot, getSnapshot, seedIfNeeded, TrackerSnapshot } from '@/lib/db';

type DataMode = 'local' | 'cloud' | 'error';
type AccessMode = 'checking' | 'guest' | 'member';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [readyPath, setReadyPath] = useState('');
  const [dataMode, setDataMode] = useState<DataMode>('local');
  const [accessMode, setAccessMode] = useState<AccessMode>('checking');
  const sessionLoaded = useRef(false);

  useEffect(() => {
    const onSyncError = () => setDataMode('error');
    const onSyncSuccess = () => setDataMode('cloud');
    window.addEventListener('tracker-cloud-error', onSyncError);
    window.addEventListener('tracker-cloud-sync', onSyncSuccess);
    return () => {
      window.removeEventListener('tracker-cloud-error', onSyncError);
      window.removeEventListener('tracker-cloud-sync', onSyncSuccess);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function prepare() {
      if (pathname === '/login' || pathname === '/reset-password') {
        sessionLoaded.current = false;
        return;
      }
      if (sessionLoaded.current) {
        if (active) setReadyPath(pathname);
        return;
      }
      let accountResponse: Response | null = null;
      try { accountResponse = await fetch('/api/auth/me', { cache: 'no-store' }); } catch { accountResponse = null; }
      if (!accountResponse?.ok) {
        localStorage.setItem('tpt_user_id', 'public-demo');
        localStorage.setItem('tpt_cloud_enabled', 'false');
        seedIfNeeded();
        sessionLoaded.current = true;
        if (active) {
          setAccessMode('guest');
          setDataMode('local');
          setReadyPath(pathname);
        }
        window.dispatchEvent(new Event('tracker-data-ready'));
        return;
      }

      const account = await accountResponse.json() as { user: { id: string } };
      localStorage.setItem('tpt_user_id', account.user.id);
      let cloudReady = false;
      try {
        const response = await fetch('/api/data', { cache: 'no-store' });
        if (response.ok) {
          const result = await response.json() as { snapshot: TrackerSnapshot | null };
          if (result.snapshot) {
            applySnapshot(result.snapshot);
            cloudReady = true;
          } else {
            const existing = getSnapshot();
            const hasExistingData = existing.students.length || existing.groups.length || existing.members.length || existing.visits.length;
            if (hasExistingData) {
              const upload = await fetch('/api/data', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(existing) });
              cloudReady = upload.ok;
            } else {
              applySnapshot({ students: [], groups: [], members: [], visits: [], studentProgress: [] });
              cloudReady = true;
            }
          }
        }
      } catch { cloudReady = false; }
      localStorage.setItem('tpt_cloud_enabled', cloudReady ? 'true' : 'false');
      sessionLoaded.current = true;
      window.dispatchEvent(new Event('tracker-data-ready'));
      if (active) {
        setAccessMode('member');
        setDataMode(cloudReady ? 'cloud' : 'local');
        setReadyPath(pathname);
      }
    }
    void prepare();
    return () => { active = false; };
  }, [pathname]);

  const requestSignIn = () => router.push('/login?next=' + encodeURIComponent(pathname));
  if (pathname === '/login' || pathname === '/reset-password') {
    return <AuthModeProvider value={{ isGuest: false, requestSignIn }}><ThemeToggle />{children}</AuthModeProvider>;
  }
  if (readyPath !== pathname || accessMode === 'checking') return null;

  const bannerClass = accessMode === 'guest'
    ? 'border-indigo-200 bg-indigo-50 text-indigo-950'
    : dataMode === 'cloud'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : dataMode === 'error'
        ? 'border-red-200 bg-red-50 text-red-900'
        : 'border-amber-200 bg-amber-50 text-amber-950';

  return (
    <AuthModeProvider value={{ isGuest: accessMode === 'guest', requestSignIn }}>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <ThemeToggle />
        <main className="flex-1 overflow-y-auto lg:pl-0">
          <div className="mx-auto max-w-[1440px] p-5 pt-[4.75rem] lg:px-10 lg:py-9">
            <div role="status" className={'mb-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[13px] leading-relaxed shadow-sm ' + bannerClass}>
              {accessMode === 'guest' ? <>
                <p><strong>Browsing demo mode.</strong> Explore with sample data. Sign in or create an account to make changes.</p>
                <button type="button" onClick={requestSignIn} className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-700">Sign in / Sign up</button>
              </> : <>
                <p><strong>{dataMode === 'cloud' ? 'Cloud data connected.' : dataMode === 'error' ? 'Cloud sync failed.' : 'Local preview mode.'}</strong>{' '}{dataMode === 'cloud' ? 'Changes sync to your account.' : dataMode === 'error' ? 'Your latest changes are still in this browser. Check the database connection and reload before switching devices.' : 'Data is saved in this browser only. Configure Supabase before deploying for shared, backed-up data.'}</p>
              </>}
            </div>
            {children}
          </div>
        </main>
      </div>
    </AuthModeProvider>
  );
}

