'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function FirstInvoiceGuide({ uid, hasClient }: { uid: string; hasClient: boolean }) {
  const [company, setCompany] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let active = true;
    getDoc(doc(db, 'users', uid, 'settings', 'company')).then(snapshot => {
      if (active) setCompany(snapshot.data()?.companyName?.trim() || '');
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [uid]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('company') || '').trim();
    if (!name || busy) return;
    setBusy(true);
    setError(false);
    try {
      await setDoc(doc(db, 'users', uid, 'settings', 'company'), {
        companyName: name, updatedAt: new Date().toISOString(),
      }, { merge: true });
      setCompany(name);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (company === undefined) return error ? <p role="alert">Could not load business details. <Link className="underline" href="/settings">Open settings</Link></p> : null;
  if (hidden) return <button className="min-h-11 text-sm underline" onClick={() => setHidden(false)}>Resume setup</button>;
  const step = !company ? 1 : !hasClient ? 2 : 3;
  return (
    <section aria-label="First invoice setup" className="rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">First invoice · Step {step} of 3</p>
        <button onClick={() => setHidden(true)} className="min-h-11 text-sm text-muted-foreground underline">Hide guide</button>
      </div>
      <ol className="mb-5 flex gap-2">
        {['Business', 'Client', 'Invoice'].map((name, i) => (
          <li key={name} aria-current={step === i + 1 ? 'step' : undefined} className={'flex-1 border-t-4 pt-2 text-xs ' + (i < step ? 'border-emerald-600' : 'border-muted text-muted-foreground')}>{name}</li>
        ))}
      </ol>
      <div aria-live="polite">
        {step === 1 ? (
          <form onSubmit={save}>
            <label htmlFor="setup-company" className="text-lg font-semibold">What name should appear on your invoices?</label>
            <div className="mt-3 flex max-w-xl flex-col gap-2 sm:flex-row">
              <Input id="setup-company" name="company" placeholder="Business name" autoComplete="organization" required pattern=".*\S.*" maxLength={120} />
              <Button className="min-h-11" disabled={busy}>{busy ? 'Saving…' : 'Save business'}</Button>
            </div>
            {error && <p role="alert">Could not save your business. Try again.</p>}
          </form>
        ) : (
          <>
            <h2 className="text-lg font-semibold">{step === 2 ? 'Add your first client' : 'Create your first invoice'}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{step === 2 ? 'Save a name and email address to continue to the invoice editor.' : 'Select your client, add an item and its price, then review the invoice before saving.'}</p>
            <Link className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white" href={step === 2 ? '/clients?setup=first' : '/invoices/new?setup=first'}>{step === 2 ? 'Add client' : 'Create invoice'}</Link>
          </>
        )}
      </div>
    </section>
  );
}
