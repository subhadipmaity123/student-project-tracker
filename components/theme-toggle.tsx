'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ThemeToggle() {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const dark = localStorage.getItem('tpt-theme') === 'dark';
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDarkMode(dark);
    document.documentElement.classList.toggle('dark', dark);
  }, []);

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('tpt-theme', next ? 'dark' : 'light');
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={darkMode}
      aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
      title={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
      onClick={toggleTheme}
      className={cn(
        'fixed right-4 top-4 z-50 flex h-10 w-[76px] items-center rounded-full border p-1 shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2',
        darkMode ? 'border-slate-600 bg-slate-800' : 'border-slate-300 bg-slate-200'
      )}
    >
      <span className="absolute left-[9px] text-amber-500" aria-hidden="true"><Sun size={17} /></span>
      <span className="absolute right-[9px] text-indigo-300" aria-hidden="true"><Moon size={17} /></span>
      <span className={cn(
        'absolute z-10 grid size-8 place-items-center rounded-full bg-white text-slate-700 shadow transition-all duration-300',
        darkMode ? 'right-1' : 'left-1'
      )} aria-hidden="true">
        {darkMode ? <Moon size={16} /> : <Sun size={16} />}
      </span>
    </button>
  );
}
