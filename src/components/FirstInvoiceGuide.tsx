'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { SetupProgress } from '@/components/SetupProgress';
import Link from 'next/link';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function FirstInvoiceGuide({ uid, hasClient, clientId }: { uid: string; hasClient: boolean; clientId?: string }) {
  const [company, setCompany] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let active = true;
    try { setHidden(localStorage.getItem('setup-hidden:' + uid) === 'yes'); } catch { /* Storage is optional. */ }
    getDoc(doc(db, 'users', uid, 'settings', 'company')).then(snapshot => {
      if (active) setCompany(snapshot.data()?.companyName?.trim() || '');
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [uid]);

  function hideGuide(hide: boolean) {
    setHidden(hide);
    try {
      localStorage.setItem('setup-hidden:' + uid, hide ? 'yes' : 'no');
    } catch { /* Keep the current session usable without browser storage. */ }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('company') || '').trim();
    if (!name || busy) return;
    const email = String(new FormData(event.currentTarget).get('businessEmail') || '').trim();
    setBusy(true);
    setError(false);
    try {
      await setDoc(doc(db, 'users', uid, 'settings', 'company'), {
        companyName: name, ...(email ? { companyEmail: email } : {}), updatedAt: new Date().toISOString(),
      }, { merge: true });
      setCompany(name);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (company === undefined) return error ? <p role="alert">Could not load business details. <Link className="underline" href="/settings">Open settings</Link></p> : null;
  if (hidden) return <button className="min-h-11 text-sm underline" onClick={() => hideGuide(false)}>Resume setup</button>;
  const step = !company ? 1 : !hasClient ? 2 : 3;
  return (
    <section aria-label="First invoice setup" className="rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">First invoice · Step {step} of 3</p>
        <button onClick={() => hideGuide(true)} className="min-h-11 text-sm text-muted-foreground underline">Hide guide</button>
      </div>
      <SetupProgress step={step} />
      <div aria-live="polite">
        {step === 1 ? (
          <form onSubmit={save}>
            <h2 className="text-lg font-semibold">Set up your business</h2>
            <p className="mt-1 text-sm text-muted-foreground">These details appear on your invoices. You can change them in Settings.</p>
            <div className="my-4 grid max-w-2xl gap-3 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-medium">Business name
                <Input name="company" autoComplete="organization" required pattern=".*\S.*" maxLength={120} />
              </label>
              <label className="space-y-2 text-sm font-medium">Business email (optional)
                <Input name="businessEmail" type="email" autoComplete="email" maxLength={254} />
              </label>
            </div>
            <Button type="submit" className="min-h-11" disabled={busy}>{busy ? 'Saving…' : 'Save business and continue'}</Button>
            {error && <p role="alert">Could not save your business. Try again.</p>}
          </form>
        ) : (
          <>
            <p className="mb-1 break-words text-sm text-muted-foreground">Business · {company}</p>
            <h2 className="text-lg font-semibold">{step === 2 ? 'Add your first client' : 'Create your first invoice'}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{step === 2 ? 'Save a name and email address to continue to the invoice editor.' : 'Select your client, add an item and its price, then review the invoice before saving.'}</p>
            <Link className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white" href={step === 2 ? '/clients?setup=first' : '/invoices/new?setup=first' + (clientId ? '&client=' + encodeURIComponent(clientId) : '')}>{step === 2 ? 'Add client' : 'Create invoice'}</Link>
          </>
        )}
      </div>
    </section>
  );
}
