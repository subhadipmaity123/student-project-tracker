'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export default function ResetPasswordPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function verify() {
      const tokenHash = params.get('token_hash');
      const type = params.get('type');
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = fragment.get('access_token');
      if (!tokenHash && !accessToken) {
        if (active) {
          setError('This reset link is missing or expired. Request a new password reset link.');
          setLoading(false);
        }
        return;
      }
      try {
        const response = await fetch('/api/auth/verify-recovery', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tokenHash ? { token_hash: tokenHash, type } : { access_token: accessToken }),
        });
        const result = await response.json();
        if (!response.ok) {
          if (active) setError(result.error || 'This link is invalid or expired.');
        } else {
          localStorage.setItem('tpt_user_id', result.user.id);
          localStorage.setItem('isLoggedIn', 'true');
          if (active) setReady(true);
        }
      } catch {
        if (active) setError('Could not verify the link. Please try again.');
      }
      if (active) setLoading(false);
    }
    void verify();
    return () => { active = false; };
  }, [params]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    const response = await fetch('/api/auth/update-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const result = await response.json();
    setLoading(false);
    if (!response.ok) { setError(result.error || 'Could not update password.'); return; }
    router.push('/');
  }

  return (
    <div className="auth-screen min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 text-white p-3 rounded-2xl mb-3"><GraduationCap size={32} /></div>
          <h1 className="text-2xl font-bold text-gray-900">Student Project Tracker</h1>
        </div>
        <Card>
          <form onSubmit={submit}>
            <CardHeader>
              <CardTitle>Choose a new password</CardTitle>
              <CardDescription>Use at least 8 characters for your account.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading && !ready ? (
                <p className="text-sm text-gray-500">Verifying reset link…</p>
              ) : ready && (
                <div className="space-y-1">
                  <Label htmlFor="new-password">New password</Label>
                  <Input id="new-password" type="password" minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
              )}
              {error && <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>}
            </CardContent>
            {ready && <CardFooter><Button className="w-full" type="submit" disabled={loading}>{loading ? 'Saving…' : 'Update password'}</Button></CardFooter>}
          </form>
        </Card>
      </div>
    </div>
  );
}