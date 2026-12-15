'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { toast } from 'sonner';
import { auth } from '@/firebase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function ResetPasswordContent() {
  const code = useSearchParams().get('oobCode');
  const router = useRouter();
  const [state, setState] = useState<'checking' | 'ready' | 'invalid' | 'retry' | 'saving'>('checking');
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!code) {
      setState('invalid');
      return;
    }
    let active = true;
    setState('checking');
    verifyPasswordResetCode(auth, code).then(() => {
      if (active) setState('ready');
    }).catch(reason => {
      if (active) setState(reason.code === 'auth/network-request-failed' ? 'retry' : 'invalid');
    });
    return () => { active = false; };
  }, [code]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!code || state !== 'ready') return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') || '');
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== form.get('confirm')) return setError('Passwords do not match.');
    setError('');
    setState('saving');
    try {
      await confirmPasswordReset(auth, code, password);
      toast.success('Password updated. Sign in with your new password.');
      router.replace('/sign-in');
    } catch (reason: any) {
      if (['auth/expired-action-code', 'auth/invalid-action-code'].includes(reason.code)) {
        setState('invalid');
        return;
      }
      setError(reason.code === 'auth/weak-password' ? 'Choose a stronger password.' : 'Could not update your password. Try again.');
      setState('ready');
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-stone-50 px-4 py-8 text-stone-950 dark:bg-background dark:text-foreground">
      <section className="w-full min-w-0 max-w-md rounded-2xl border bg-card p-5 text-card-foreground shadow-sm sm:p-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-bold">
          <img src="/logo.svg" alt="" width="28" height="28" />BizFlow
        </Link>
        <h1 className="mb-5 mt-4 text-2xl font-semibold tracking-tight">Reset your password</h1>
        {state === 'checking' ? <p role="status">Checking your link…</p>
          : state === 'retry' ? <p role="alert">Check your connection and reload this page.</p>
          : state === 'invalid' ? (
            <div>
              <p role="alert">This link is invalid or has expired.</p>
              <Link className="mt-3 inline-flex min-h-11 items-center font-semibold underline" href="/forgot-password">Request a new link</Link>
            </div>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <label className="block text-sm font-medium">New password
                <Input className="mt-2" name="password" autoComplete="new-password" type={visible ? 'text' : 'password'} required minLength={8} aria-describedby="password-hint" />
              </label>
              <p id="password-hint" className="text-sm text-muted-foreground">Use at least 8 characters.</p>
              <label className="block text-sm font-medium">Confirm password
                <Input className="mt-2" name="confirm" autoComplete="new-password" type={visible ? 'text' : 'password'} required minLength={8} />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)} className="size-5 accent-emerald-800" />Show passwords
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="min-h-12 w-full bg-emerald-800 text-white hover:bg-emerald-900" disabled={state === 'saving'}>
                {state === 'saving' ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          )}
        <Link href="/sign-in" className="mt-3 inline-flex min-h-11 items-center text-sm underline">Back to sign in</Link>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<p role="status">Checking your link…</p>}><ResetPasswordContent /></Suspense>;
}
