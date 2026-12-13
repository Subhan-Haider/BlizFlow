'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import { requestTwoFactor, signInDestination } from '@/firebase/auth/two-factor';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function VerifyOtpContent() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = signInDestination(params.get('redirect'));
  const { user, loading } = useUser();
  const uid = user?.uid;
  const [method, setMethod] = useState<'app' | 'email'>();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!uid) {
      router.replace('/sign-in');
      return;
    }

    let active = true;
    async function loadChallenge() {
      try {
        const status = await requestTwoFactor('status');
        if (!active) return;
        if (status.verified) {
          router.replace(redirect);
          return;
        }
        if (!status.method) throw new Error('No two-factor method was found. Sign in again to retry.');
        setMethod(status.method);
        if (status.method === 'email') {
          setSending(true);
          await requestTwoFactor('send');
          if (active) setNotice('We sent a new verification code to your account email.');
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not open two-factor verification.');
      } finally {
        if (active) setSending(false);
      }
    }

    void loadChallenge();
    return () => { active = false; };
  }, [uid, loading, router, redirect]);

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVerifying(true);
    setError('');
    try {
      const status = await requestTwoFactor('verify', code);
      if (!status.verified) throw new Error('Could not verify the code.');
      router.replace(redirect);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not verify the code.');
      setVerifying(false);
    }
  }

  async function resend() {
    setSending(true);
    setError('');
    setNotice('');
    try {
      await requestTwoFactor('send');
      setCode('');
      setNotice('We sent a new verification code to your account email.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send another code.');
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthShell title="Two-factor verification">
      {method ? (
        <form className="mt-6 space-y-4" onSubmit={verify}>
          <p className="text-sm text-stone-600">
            {method === 'app'
              ? 'Enter the six-digit code from your authenticator app.'
              : 'Enter the six-digit code from your email.'}
          </p>
          <Label htmlFor="two-factor-code">Verification code</Label>
          <Input
            id="two-factor-code"
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <Button className="w-full" type="submit" disabled={code.length !== 6 || sending || verifying}>
            {verifying ? 'Verifying…' : 'Verify and continue'}
          </Button>
          {method === 'email' && (
            <Button type="button" variant="outline" onClick={resend} disabled={sending || verifying}>
              {sending ? 'Sending…' : 'Send another code'}
            </Button>
          )}
        </form>
      ) : !error ? <p className="mt-6 text-sm text-stone-600" role="status">Checking your two-factor settings…</p> : null}
      {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
      {notice && <p className="mt-4 text-sm text-stone-600" role="status">{notice}</p>}
      <Button
        className="mt-4"
        type="button"
        variant="ghost"
        onClick={async () => {
          await auth.signOut();
          router.replace('/sign-in');
        }}
      >
        Back to sign in
      </Button>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<p className="p-6" role="status">Loading verification…</p>}>
      <VerifyOtpContent />
    </Suspense>
  );
}
