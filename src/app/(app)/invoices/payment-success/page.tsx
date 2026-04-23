'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PaymentConfirmation } from '@/components/PaymentConfirmation';
import { downloadInvoiceAsPDF } from '@/lib/utils/invoice-pdf';

export default function InvoicePaymentSuccessPage() {
  const { user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [paymentData, setPaymentData] = useState<{
    amount: string;
    invoiceNumber: string;
    paymentDate: string;
    invoiceId?: string;
  } | null>(null);
  const [showBranding, setShowBranding] = useState(true);

  const invoiceId = searchParams.get('invoice_id');
  const amount = searchParams.get('amount');
  const invoiceNumber = searchParams.get('invoice_number');

  useEffect(() => {
    const loadInvoiceData = async () => {
      if (!user) {
        router.push('/sign-in');
        return;
      }

      try {
        let finalAmount = '0.00';
        let finalInvoiceNumber = 'INV-0001';
        let finalPaymentDate = new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });

        // If invoice ID is provided, fetch from Firestore
        if (invoiceId && user) {
          const invoiceDoc = await getDoc(doc(db, `users/${user.uid}/invoices`, invoiceId));
          if (invoiceDoc.exists()) {
            const invoiceData = invoiceDoc.data();
            finalAmount = (invoiceData.total || 0).toFixed(2);
            finalInvoiceNumber = invoiceData.invoiceNumber || `INV-${invoiceId.slice(0, 8).toUpperCase()}`;
            finalPaymentDate = invoiceData.paidAt
              ? new Date(invoiceData.paidAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })
              : finalPaymentDate;
          }
        } else if (amount) {
          finalAmount = parseFloat(amount).toFixed(2);
        }

        if (invoiceNumber) {
          finalInvoiceNumber = invoiceNumber;
        }

        setPaymentData({
          amount: finalAmount,
          invoiceNumber: finalInvoiceNumber,
          paymentDate: finalPaymentDate,
          invoiceId: invoiceId || undefined,
        });
      } catch (error) {
        console.error('Error loading invoice data:', error);
        toast.error('Failed to load invoice information');
        // Set default values
        setPaymentData({
          amount: amount ? parseFloat(amount).toFixed(2) : '0.00',
          invoiceNumber: invoiceNumber || 'INV-0001',
          paymentDate: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
        });
      } finally {
        setLoading(false);
      }
      
      // Fetch branding setting
      try {
        const settingsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'invoice'));
        if (settingsDoc.exists() && settingsDoc.data().showBranding !== undefined) {
          setShowBranding(settingsDoc.data().showBranding);
        }
      } catch (err) {
        console.error('Error fetching branding setting:', err);
      }
    };

    loadInvoiceData();
  }, [user, invoiceId, amount, invoiceNumber, router]);

  const handleDownloadInvoice = async () => {
    if (!user || !paymentData?.invoiceId) {
      toast.info('Invoice download coming soon');
      return;
    }

    try {
      const invoiceDoc = await getDoc(doc(db, `users/${user.uid}/invoices`, paymentData.invoiceId));
      if (invoiceDoc.exists()) {
        await downloadInvoiceAsPDF({ ...invoiceDoc.data(), showBranding } as any);
        toast.success('Invoice downloaded');
      } else {
        toast.info('Invoice download coming soon');
      }
    } catch (error) {
      console.error('Error downloading invoice:', error);
      toast.error('Failed to download invoice');
    }
  };

  const handleDownloadReceipt = () => {
    // TODO: Implement receipt download
    toast.info('Receipt download coming soon');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-white" />
          <p className="text-white">Loading payment confirmation...</p>
        </div>
      </div>
    );
  }

  if (!paymentData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black">
        <div className="text-center text-white">
          <p>Unable to load payment information</p>
          <button
            onClick={() => router.push('/invoices')}
            className="mt-4 text-blue-400 hover:text-blue-300"
          >
            Go to Invoices
          </button>
        </div>
      </div>
    );
  }

  return (
    <PaymentConfirmation
      amount={paymentData.amount}
      invoiceNumber={paymentData.invoiceNumber}
      paymentDate={paymentData.paymentDate}
      onDownloadInvoice={handleDownloadInvoice}
      onDownloadReceipt={handleDownloadReceipt}
      viewDetailsHref={paymentData.invoiceId ? `/invoices/${paymentData.invoiceId}/edit` : '/invoices'}
      showStripeFooter={true}
    />
  );
}

