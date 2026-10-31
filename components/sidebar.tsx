'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, Users, UsersRound, BarChart3, Menu, X, LogOut, GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useAuthMode } from '@/components/auth-mode';

const navItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/students', label: 'Students', icon: Users },
  { href: '/groups', label: 'Groups', icon: UsersRound },
  { href: '/progress', label: 'Progress', icon: BarChart3 },
];

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { isGuest, requestSignIn } = useAuthMode();

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('isLoggedIn');
    router.push('/login');
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          aria-label="Open navigation"
          aria-expanded={false}
          aria-controls="primary-navigation"
          className="fixed left-4 top-4 z-50 grid size-10 place-items-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-md backdrop-blur transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100 dark:hover:bg-slate-800"
          onClick={() => setOpen(true)}
        >
          <Menu size={20} />
        </button>
      )}

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-30 cursor-default bg-slate-950/35 backdrop-blur-[1px]"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        id="primary-navigation"
        aria-label="Main navigation"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex h-dvh w-[276px] max-w-[86vw] flex-col border-r border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-950/20 transition-transform duration-300 ease-out dark:border-sidebar-border dark:bg-sidebar dark:text-sidebar-foreground',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-6 dark:border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-indigo-50 ring-1 ring-indigo-100 dark:bg-indigo-400/15 dark:ring-indigo-300/20">
              <GraduationCap className="text-indigo-600 dark:text-indigo-200" size={23} />
            </div>
            <span className="text-sm font-semibold leading-tight tracking-tight text-slate-900 dark:text-white">
              Student Project Tracker<span className="mt-1 block text-[11px] font-normal tracking-wide text-slate-500 dark:text-slate-400">PROJECT MANAGEMENT</span>
            </span>
          </div>
          <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 pb-2 pt-7 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Workspace</div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100 dark:bg-indigo-400/15 dark:text-white dark:ring-indigo-300/15'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                )}
              >
                <Icon size={18} />{item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mx-3 mb-3 rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-400">
          <span className="mb-1 block font-medium text-slate-800 dark:text-slate-200">Class overview</span>
          Monitor teams, project reviews, and progress.
        </div>
        <div className="border-t border-slate-200 px-3 py-3 dark:border-sidebar-border">
          {isGuest ? (
            <Button className="w-full justify-center gap-2" onClick={requestSignIn}>Sign in / Sign up</Button>
          ) : (
            <Button variant="ghost" className="w-full justify-start gap-3 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white" onClick={handleLogout}>
              <LogOut size={18} />Logout
            </Button>
          )}
        </div>
      </aside>
    </>
  );
}


