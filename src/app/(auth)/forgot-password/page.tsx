'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, KeyRound, Mail, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const emailInput = useRef<HTMLInputElement>(null);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const editingAgain = useRef(false);

  useEffect(() => {
    if (sentTo) successHeading.current?.focus();
    else if (editingAgain.current) {
      emailInput.current?.focus();
      editingAgain.current = false;
    }
  }, [sentTo]);

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const address = email.trim().toLowerCase();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.');
      emailInput.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address }),
      });

      if (!response.ok) {
        setError(response.status === 429
          ? 'Too many requests. Wait a few minutes and try again.'
          : 'We couldn’t request a reset link. Try again in a moment.');
        return;
      }

      setSentTo(address);
    } catch {
      setError('We couldn’t connect. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative grid min-h-dvh place-items-center bg-[#edf2ee] px-4 py-10 text-[#152b21] sm:px-6 dark:bg-[#0f1b16] dark:text-[#e8f0eb]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#dcece0,transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,#234435,transparent_65%)]" />

      <div className="relative w-full max-w-[460px]">
        <Link href="/" className="mx-auto mb-7 flex w-fit items-center gap-2.5 rounded-lg px-2 py-1 text-xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600">
          <Image src="/logo.svg" alt="" width={32} height={32} />
          BlizFlow
        </Link>

        <section aria-labelledby="recovery-title" className="overflow-hidden rounded-[28px] border border-[#d8e3db] bg-white shadow-[0_24px_60px_-30px_rgba(11,44,28,0.26)] dark:border-[#30483c] dark:bg-[#172720]">
          <div className="px-6 pb-7 pt-8 sm:px-10 sm:pb-9 sm:pt-10">
            <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f2e9] text-[#075840] dark:bg-[#284638] dark:text-[#a7e9c8]">
              {sentTo ? <MailCheck className="size-6" aria-hidden="true" /> : <KeyRound className="size-6" aria-hidden="true" />}
            </div>

            {sentTo ? (
              <>
                <h1 id="recovery-title" ref={successHeading} tabIndex={-1} className="text-[2rem] font-semibold leading-tight tracking-[-0.04em] outline-none">Check your inbox</h1>
                <p className="mt-3 text-sm leading-6 text-[#526459] dark:text-[#bbc9c0]">
                  If an account exists for <strong className="break-all font-semibold text-[#152b21] dark:text-white">{sentTo}</strong>, you’ll receive a link to reset your password.
                </p>
                <p className="mt-4 rounded-xl bg-[#f2f6f3] px-4 py-3 text-sm leading-6 text-[#526459] dark:bg-[#20342a] dark:text-[#bbc9c0]">
                  If the email doesn’t arrive, check your spam folder or try again in a few minutes.
                </p>
                <Button
                  variant="outline"
                  size="lg"
                  className="mt-6 w-full rounded-xl font-semibold motion-reduce:transition-none"
                  onClick={() => {
                    editingAgain.current = true;
                    setSentTo('');
                  }}
                >
                  Try another email
                </Button>
              </>
            ) : (
              <>
                <h1 id="recovery-title" className="text-[2rem] font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">Forgot your password?</h1>
                <p className="mt-3 text-sm leading-6 text-[#526459] dark:text-[#bbc9c0]">
                  Enter the email address you use for BlizFlow and we’ll send you a reset link.
                </p>
                <form onSubmit={handleResetPassword} className="mt-7 space-y-5" aria-busy={loading} noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-semibold">Email address</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 size-[17px] -translate-y-1/2 text-[#61756a] dark:text-[#a4b9ab]" aria-hidden="true" />
                      <Input
                        ref={emailInput}
                        id="email"
                        name="email"
                        type="email"
                        placeholder="name@example.com"
                        value={email}
                        onChange={event => {
                          setEmail(event.target.value);
                          if (error) setError('');
                        }}
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        readOnly={loading}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? 'recovery-error' : undefined}
                        className="h-[50px] rounded-xl border-[#d7e3db] bg-[#f6f8f6] pl-11 text-base focus-visible:ring-[#097452] motion-reduce:transition-none sm:pl-11 sm:text-base dark:border-[#395347] dark:bg-[#20342a]"
                      />
                    </div>
                    {error && <p id="recovery-error" role="alert" className="text-sm leading-5 text-red-700 dark:text-red-300">{error}</p>}
                  </div>
                  <Button type="submit" size="lg" disabled={loading} className="w-full justify-between rounded-xl bg-[#075840] px-4 font-semibold text-white hover:bg-[#084a37] motion-reduce:transition-none sm:px-4 dark:bg-[#a7e9c8] dark:text-[#0d3527] dark:hover:bg-[#c0f3d8]">
                    {loading ? 'Sending link…' : 'Send reset link'}
                    {!loading && <ArrowRight className="size-[18px]" aria-hidden="true" />}
                  </Button>
                  <span role="status" className="sr-only">{loading ? 'Sending password reset link' : ''}</span>
                </form>
              </>
            )}
          </div>

          <div className="border-t border-[#e1ebe3] bg-[#f7faf7] px-6 py-3 sm:px-10 dark:border-[#30483c] dark:bg-[#1c2e25]">
            <Link href="/sign-in" className="inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold text-[#075840] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 dark:text-[#a7e9c8]">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
