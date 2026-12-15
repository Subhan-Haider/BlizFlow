'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDocFromServer } from 'firebase/firestore';
import { db } from '@/firebase';
import { toast } from 'sonner';
import { PaymentConfirmation } from '@/components/PaymentConfirmation';
import { downloadInvoiceAsPDF } from '@/lib/utils/invoice-pdf';
import { createReceiptPDF, receiptDetails } from '@/lib/utils/payment-receipt';

async function loadPayment(uid: string, id: string) {
  if (!id || id.includes('/')) return null;
  const snapshot = await getDocFromServer(doc(db, 'users', uid, 'invoices', id));
  const invoice = snapshot.data();
  if (!invoice) return null;
  const details = receiptDetails(invoice, id);
  return details && { details, invoice, uid, id };
}

export default function InvoicePaymentSuccessPage() {
  const { user, loading } = useUser();
  const router = useRouter();
  const id = useSearchParams().get('invoice_id') || '';
  const [payment, setPayment] = useState<Awaited<ReturnType<typeof loadPayment>>>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/sign-in');
      return;
    }
    let active = true;
    setPayment(undefined);
    loadPayment(user.uid, id).then(result => {
      if (active) setPayment(result);
    }).catch(() => {
      if (active) setPayment(null);
    });
    return () => { active = false; };
  }, [user, loading, id, retry, router]);

  if (!user || payment === undefined || (payment && (payment.uid !== user.uid || payment.id !== id))) {
    return <main className="grid min-h-screen place-items-center" role="status">Checking payment...</main>;
  }
  if (!payment) {
    return (
      <main className="grid min-h-screen place-content-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">Payment details unavailable</h1>
        <p>We could not confirm a paid invoice and payment date. If you just paid, try again shortly.</p>
        <button className="font-medium underline" onClick={() => setRetry(n => n + 1)}>Try again</button>
        <button onClick={() => router.push('/invoices')}>Go to invoices</button>
      </main>
    );
  }

  async function download(kind: 'receipt' | 'invoice') {
    if (!user) return;
    try {
      const [current, settings] = await Promise.all([
        loadPayment(user.uid, id),
        getDocFromServer(doc(db, 'users', user.uid, 'settings', 'invoice')).catch(() => null),
      ]);
      setPayment(current);
      if (!current) return;
      const showBranding = settings?.data()?.showBranding ?? true;
      if (kind === 'receipt') {
        const name = current.details.invoiceNumber.replace(/[^a-z0-9_-]/gi, '_').slice(0, 80);
        await createReceiptPDF(current.details, showBranding).save(`Receipt-${name}.pdf`, { returnPromise: true });
      } else {
        await downloadInvoiceAsPDF({ ...current.invoice, showBranding } as Parameters<typeof downloadInvoiceAsPDF>[0]);
      }
    } catch {
      toast.error(`Could not download the ${kind}. Please try again.`);
    }
  }

  return (
    <PaymentConfirmation
      {...payment.details}
      onDownloadInvoice={() => download('invoice')}
      onDownloadReceipt={() => download('receipt')}
      viewDetailsHref={`/invoices/${encodeURIComponent(id)}/edit`}
      showStripeFooter={Boolean(payment.details.reference)}
    />
  );
}
