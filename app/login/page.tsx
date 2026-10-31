'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

type Mode = 'login' | 'signup' | 'forgot';
export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = fragment.get('access_token');
    if (!accessToken) return;
    let active = true;
    void fetch('/api/auth/verify-recovery', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_token: accessToken }) })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not verify your email.');
        if (!active) return;
        localStorage.setItem('tpt_user_id', result.user.id);
        localStorage.setItem('isLoggedIn', 'true');
        router.replace('/');
      }).catch(err => { if (active) setError(err instanceof Error ? err.message : 'Email confirmation failed.'); });
    return () => { active = false; };
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setMessage(''); setLoading(true);
    const endpoint = mode === 'signup' ? '/api/auth/signup' : mode === 'forgot' ? '/api/auth/forgot-password' : '/api/auth/login';
    const body = mode === 'signup' ? { name, email, password } : mode === 'forgot' ? { email } : { email, password };
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json() as { error?: string; ok?: boolean; user?: { id: string }; confirmationRequired?: boolean };
      if (!response.ok) throw new Error(result.error || 'Request failed. Please try again.');
      if (mode === 'forgot') { setMessage('If an account exists for this email, a password reset link is on its way.'); return; }
      if (mode === 'signup' && result.confirmationRequired) { setMessage('Account created. Check your email for a confirmation link, then sign in.'); setMode('login'); return; }
      if (result.user?.id) localStorage.setItem('tpt_user_id', result.user.id);
      localStorage.setItem('isLoggedIn', 'true');
      const requested = searchParams.get('next');
      const next = requested?.startsWith('/') && !requested.startsWith('//') && !['/login', '/reset-password'].includes(requested) ? requested : '/';
      router.push(next);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not complete request.'); }
    finally { setLoading(false); }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back';
  const description = mode === 'signup' ? 'Start tracking your project groups.' : mode === 'forgot' ? 'We will email you a secure reset link.' : 'Sign in to manage your student projects.';
  return (
    <div className="auth-screen min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 text-white p-3 rounded-2xl mb-3"><GraduationCap size={32} /></div>
          <h1 className="text-2xl font-bold text-gray-900">Student Project Tracker</h1>
          <p className="text-gray-500 text-sm mt-1">Manage student teams and project progress</p>
        </div>
        <Card>
          <form onSubmit={submit}>
            <CardHeader className="pb-4"><CardTitle className="text-lg">{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {mode === 'signup' && <div className="space-y-1"><Label htmlFor="name">Your name</Label><Input id="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" required /></div>}
              <div className="space-y-1"><Label htmlFor="email">Email</Label><Input id="email" type="email" placeholder="you@school.edu" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></div>
              {mode !== 'forgot' && <div className="space-y-1"><Label htmlFor="password">Password</Label><Input id="password" type="password" placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />{mode === 'login' && <div className="text-right"><button type="button" className="text-xs text-indigo-600 hover:underline" onClick={() => { setMode('forgot'); setError(''); setMessage(''); }}>Forgot password?</button></div>}</div>}
              {error && <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}
              {message && <div role="status" className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">{message}</div>}
            </CardContent>
            <CardFooter className="flex-col gap-3"><Button type="submit" className="w-full" disabled={loading}>{loading ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</Button>
              <p className="text-center text-sm text-gray-500">{mode === 'login' ? <>New here? <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={() => { setMode('signup'); setError(''); setMessage(''); }}>Create an account</button></> : <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={() => { setMode('login'); setError(''); setMessage(''); }}>Back to sign in</button>}</p>
            </CardFooter>
          </form>
        </Card>
        <p className="text-center text-xs text-gray-400 mt-4">Each account has its own private workspace.</p>
      </div>
    </div>
  );
}




