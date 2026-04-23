'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionService, { SubscriptionPlan, SubscriptionBilling } from '@/services/subscriptionService';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PaymentConfirmation } from '@/components/PaymentConfirmation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export default function CheckoutSuccessPage() {
  const { user, loading: authLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [subscriptionCreated, setSubscriptionCreated] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: '0.00',
    invoiceNumber: 'STRIPE-0001',
    paymentDate: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
  });

  const sessionId = searchParams.get('session_id');
  const paymentMethodFromUrl = searchParams.get('payment_method');
  const token = searchParams.get('token'); // PayPal token
  const paymentIntentId = searchParams.get('payment_intent'); // Stripe Integrated Payment Intent ID

  const sendReceiptEmail = async (userId: string, plan: string, billing: string, amount: number, subId: string, transId: string, method: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) return;
      const userData = userDoc.data();
      const userEmail = userData.email;
      if (!userEmail) return;

      const receiptId = subId.substring(0, 12).toUpperCase();
      const invoiceNumber = receiptId;

      const { generateSubscriptionReceiptHTML, generateSubscriptionReceiptPDF } = await import('@/lib/utils/subscription-receipt-pdf');
      const receiptData = {
        receiptId,
        subscriptionId: subId,
        invoiceNumber,
        customerName: userData.name || 'User',
        customerEmail: userEmail,
        plan: plan.charAt(0).toUpperCase() + plan.slice(1),
        billing: billing as "monthly" | "yearly",
        amount,
        paymentDate: new Date().toISOString(),
        paymentMethod: method,
        transactionId: transId,
        status: 'paid' as const,
        companyName: userData.companyName || 'BlizFlow',
        companyAddress: userData.companyAddress,
        companyPhone: userData.companyPhone,
        companyEmail: userData.companyEmail || process.env.SMTP_USER || 'noreply@blizflow.online',
        companyWebsite: userData.companyWebsite,
        companyTaxId: userData.companyTaxId,
        description: `${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan Subscription - ${billing === 'monthly' ? 'Monthly' : 'Yearly'} Billing`,
        notes: 'Thank you for your subscription! Your payment has been processed successfully.',
      };

      let pdfBuffer: Buffer | null = null;
      try {
        pdfBuffer = await generateSubscriptionReceiptPDF(receiptData);
      } catch (e) {
        console.warn('PDF generation failed, falling back to HTML attachment');
      }

      const receiptHTML = await generateSubscriptionReceiptHTML(receiptData);
      const attachments: any[] = [];
      if (pdfBuffer && pdfBuffer.length > 0) {
        attachments.push({
          filename: `Receipt-${receiptId}.pdf`,
          content: pdfBuffer.toString('base64'),
          contentType: 'application/pdf',
          encoding: 'base64',
        });
      } else {
        attachments.push({
          filename: `Receipt-${receiptId}.html`,
          content: Buffer.from(receiptHTML).toString('base64'),
          contentType: 'text/html',
          encoding: 'base64',
        });
      }

      const { emailNotifications } = await import('@/lib/utils/emailNotifications');
      await emailNotifications.subscriptionPaymentReceived({
        to: userEmail,
        amount: amount.toFixed(2),
        plan: plan.charAt(0).toUpperCase() + plan.slice(1),
        variables: {
          name: userData.name || 'User',
          plan: plan.charAt(0).toUpperCase() + plan.slice(1),
          subscriptionId: subId,
          receiptId,
          invoiceNumber,
          companyName: 'BlizFlow',
        },
        attachments,
      });
    } catch (err) {
      console.error('Failed to send email:', err);
    }
  };

  const handlePrintReceipt = async () => {
    if (!user || !subscriptionCreated) return;

    try {
      const { generateSubscriptionReceiptHTML } = await import('@/lib/utils/subscription-receipt-pdf');

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.exists() ? userDoc.data() : { name: user.displayName || 'User', email: user.email };

      // Get billing details from search params or default
      const planName = searchParams.get('plan') || 'Premium';
      const billing = searchParams.get('billing') || 'monthly';

      const receiptData = {
        receiptId: paymentData.invoiceNumber,
        subscriptionId: paymentData.invoiceNumber, // Using invoice number as ID for now
        invoiceNumber: paymentData.invoiceNumber,
        customerName: userData.name || 'User',
        customerEmail: userData.email || user.email!,
        plan: planName.charAt(0).toUpperCase() + planName.slice(1),
        billing: billing as "monthly" | "yearly",
        amount: parseFloat(paymentData.amount),
        paymentDate: new Date().toISOString(),
        paymentMethod: paymentMethodFromUrl === 'paypal' ? 'PayPal' : 'Credit Card',
        transactionId: paymentMethodFromUrl === 'paypal' ? (token || 'N/A') : (paymentIntentId || sessionId || 'N/A'),
        status: 'paid' as const,
        companyName: userData.companyName || 'BlizFlow',
        companyAddress: userData.companyAddress,
        companyPhone: userData.companyPhone,
        companyEmail: userData.companyEmail || process.env.SMTP_USER || 'noreply@blizflow.online',
        companyWebsite: userData.companyWebsite,
        companyTaxId: userData.companyTaxId,
        description: `${planName.charAt(0).toUpperCase() + planName.slice(1)} Plan Subscription`,
        notes: 'Thank you for your business.',
      };

      const receiptHTML = await generateSubscriptionReceiptHTML(receiptData);

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(receiptHTML);
        printWindow.document.write('<script>window.onload = function() { window.print(); }</script>');
        printWindow.document.close();
      } else {
        toast.error('Pop-up blocked. Please allow pop-ups to print receipt.');
      }
    } catch (error) {
      console.error('Print failed:', error);
      toast.error('Failed to generate receipt');
    }
  };

  useEffect(() => {
    const processPayment = async () => {
      // Wait for authentication to resolve
      if (authLoading) return;

      if (!user) {
        // Only redirect if auth is finished and no user is found
        console.log('[CheckoutSuccess] No user found after auth load, redirecting...');
        // Store current URL to redirect back for better UX if they login
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('redirect_after_login', window.location.href);
        }
        router.push('/subscription');
        return;
      }

      try {
        // Handle integrated Stripe payment (manual Payment Intent)
        if (paymentIntentId) {
          const subStatus = await subscriptionService.getSubscriptionStatus(user.uid);
          if (subStatus.hasSubscription && subStatus.subscription) {
            setSubscriptionCreated(true);
            const sub = subStatus.subscription;

            setPaymentData({
              amount: sub.price.toFixed(2),
              invoiceNumber: sub.id?.substring(0, 12).toUpperCase() || 'STRIPE-' + Date.now(),
              paymentDate: new Date().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              }),
            });

            // Trigger email notification
            await sendReceiptEmail(user.uid, sub.plan, sub.billing, sub.price, sub.id!, paymentIntentId, 'Stripe');

            toast.success('Subscription activated successfully!');
          } else {
            router.push('/subscription');
          }
        }
        // Handle PayPal return
        else if (paymentMethodFromUrl === 'paypal' && token) {
          const storedOrderId = typeof window !== 'undefined' ? sessionStorage.getItem('paypal_order_id') : null;
          const orderId = storedOrderId || token;

          const plan = (typeof window !== 'undefined' ? sessionStorage.getItem('paypal_plan') : null) as SubscriptionPlan || 'basic';
          const billing = (typeof window !== 'undefined' ? sessionStorage.getItem('paypal_billing') : null) as SubscriptionBilling || 'monthly';
          const promoCode = typeof window !== 'undefined' ? sessionStorage.getItem('paypal_promo_code') : null;

          const paymentService = (await import('@/services/paymentService')).default;
          const captureResult = await paymentService.capturePayPalOrder(orderId, user.uid);

          if (captureResult.success) {
            const subscriptionResult = await subscriptionService.createSubscription(
              user.uid,
              plan,
              billing,
              7,
              promoCode || undefined
            );

            if (subscriptionResult.success) {
              setSubscriptionCreated(true);
              const planDetails = await subscriptionService.getPlanDetails(plan);
              const amount = billing === 'monthly' ? planDetails.monthlyPrice : planDetails.yearlyPrice;

              setPaymentData({
                amount: amount.toFixed(2),
                invoiceNumber: subscriptionResult.subscriptionId?.substring(0, 12).toUpperCase() || 'PAYPAL-' + Date.now(),
                paymentDate: new Date().toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }),
              });

              await sendReceiptEmail(user.uid, plan, billing, amount, subscriptionResult.subscriptionId!, orderId, 'PayPal');
              toast.success('PayPal payment successful!');
            }
          } else {
            router.push('/subscription');
          }
        }
        // Handle Stripe Checkout Session
        else if (sessionId) {
          const plan = (searchParams.get('plan') || 'basic') as SubscriptionPlan;
          const billing = (searchParams.get('billing') || 'monthly') as SubscriptionBilling;

          const subscriptionResult = await subscriptionService.createSubscription(
            user.uid,
            plan,
            billing,
            7
          );

          if (subscriptionResult.success) {
            setSubscriptionCreated(true);
            const planDetails = await subscriptionService.getPlanDetails(plan);
            const amount = billing === 'monthly' ? planDetails.monthlyPrice : planDetails.yearlyPrice;

            setPaymentData({
              amount: amount.toFixed(2),
              invoiceNumber: subscriptionResult.subscriptionId?.substring(0, 12).toUpperCase() || 'STRIPE-' + Date.now(),
              paymentDate: new Date().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              }),
            });

            await sendReceiptEmail(user.uid, plan, billing, amount, subscriptionResult.subscriptionId!, sessionId, 'Stripe');
          } else {
            router.push('/subscription');
          }
        }
        // No params - check for any active sub
        else {
          const subStatus = await subscriptionService.getSubscriptionStatus(user.uid);
          if (subStatus.hasSubscription && subStatus.plan !== 'free') {
            setSubscriptionCreated(true);
            const sub = subStatus.subscription;
            if (sub) {
              setPaymentData({
                amount: sub.price.toFixed(2),
                invoiceNumber: sub.id?.substring(0, 12).toUpperCase() || 'SUB-' + Date.now(),
                paymentDate: new Date().toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }),
              });
            }
          } else {
            router.push('/subscription');
          }
        }
      } catch (error: any) {
        console.error('Error processing payment:', error);
        router.push('/subscription');
      } finally {
        setLoading(false);
      }
    };

    processPayment();
  }, [user, sessionId, paymentMethodFromUrl, token, paymentIntentId, router, searchParams, authLoading]);

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-900" />
          <p className="text-gray-600 font-medium">Verifying payment...</p>
        </div>
      </div>
    );
  }

  if (!subscriptionCreated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center text-gray-900">
          <p className="font-medium">Subscription not found. Please contact support.</p>
        </div>
      </div>
    );
  }

  return (
    <PaymentConfirmation
      amount={paymentData.amount}
      invoiceNumber={paymentData.invoiceNumber}
      paymentDate={paymentData.paymentDate}
      onDownloadInvoice={handlePrintReceipt}
      onDownloadReceipt={handlePrintReceipt}
      viewDetailsHref="/billing"
      showStripeFooter={true}
    />
  );
}
