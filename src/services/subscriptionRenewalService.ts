import { collection, query, where, getDocs, getDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import subscriptionService, { Subscription } from './subscriptionService';

/**
 * Service for handling automatic subscription renewals
 */
class SubscriptionRenewalService {
  /**
   * Process automatic renewals for all subscriptions due for renewal
   * This should be called by a cron job or scheduled function
   */
  async processRenewals(): Promise<{
    success: boolean;
    processed: number;
    failed: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let processed = 0;
    let failed = 0;

    try {
      // Get all active subscriptions with autoRenew enabled
      const subscriptionsRef = collection(db, 'users');
      const usersSnapshot = await getDocs(subscriptionsRef);

      for (const userDoc of usersSnapshot.docs) {
        const userId = userDoc.id;
        const subscriptionsSubRef = collection(db, 'users', userId, 'subscriptions');
        const subscriptionsSnapshot = await getDocs(subscriptionsSubRef);

        for (const subDoc of subscriptionsSnapshot.docs) {
          const subscription = { id: subDoc.id, ...subDoc.data() } as Subscription;

          // Only process active subscriptions with autoRenew enabled
          if (subscription.status !== 'active' || !subscription.autoRenew) {
            continue;
          }

          // Check if subscription is due for renewal
          if (!subscription.endDate) {
            continue;
          }

          const endDate = subscription.endDate.toDate();
          const now = new Date();
          const daysUntilRenewal = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

          // Renew if subscription expires within 1 day
          if (daysUntilRenewal <= 1 && daysUntilRenewal >= 0) {
            try {
              const renewalResult = await this.renewSubscription(userId, subscription);

              if (renewalResult.success) {
                processed++;
              } else {
                failed++;
                errors.push(`Failed to renew subscription ${subscription.id} for user ${userId}: ${renewalResult.error}`);
              }
            } catch (error: any) {
              failed++;
              errors.push(`Error renewing subscription ${subscription.id} for user ${userId}: ${error.message}`);
            }
          }
        }
      }

      return {
        success: true,
        processed,
        failed,
        errors,
      };
    } catch (error: any) {
      console.error('Error processing renewals:', error);
      return {
        success: false,
        processed,
        failed,
        errors: [...errors, error.message],
      };
    }
  }

  /**
   * Renew a single subscription
   */
  async renewSubscription(
    userId: string,
    subscription: Subscription
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (!subscription.id) {
        return { success: false, error: 'Subscription ID is required' };
      }
      const now = new Date();
      const planDetails = await subscriptionService.getPlanDetails(subscription.plan);

      // Calculate new end date based on billing cycle
      let newEndDate: Date;
      if (subscription.billing === 'monthly') {
        newEndDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      } else {
        newEndDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      }

      // TODO: In production, charge the payment method
      // Example with Stripe:
      // 1. Get stored payment method ID from user's payment methods
      // 2. Create payment intent: await stripe.paymentIntents.create({ ... })
      // 3. Confirm payment: await stripe.paymentIntents.confirm(paymentIntent.id)
      // 4. If payment succeeds, update subscription
      // 5. If payment fails, mark subscription as 'payment_failed' and notify user

      // For now, simulate payment verification
      // In production, you MUST verify payment before renewing
      const paymentAmount = subscription.billing === 'monthly'
        ? planDetails.monthlyPrice
        : planDetails.yearlyPrice;

      // Check if user has a valid payment method
      // TODO: Get payment method from user's stored payment methods
      const hasPaymentMethod = await this.hasValidPaymentMethod(userId);

      if (!hasPaymentMethod) {
        // Mark subscription as payment_failed
        await updateDoc(
          doc(db, 'users', userId, 'subscriptions', subscription.id!),
          {
            status: 'payment_failed',
            updatedAt: serverTimestamp(),
          }
        );

        // Send email notification about failed payment
        try {
          const userDoc = await getDoc(doc(db, 'users', userId));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const userEmail = userData.email;

            if (userEmail) {
              const { emailNotifications } = await import('@/lib/utils/emailNotifications');
              await emailNotifications.paymentFailed({
                to: userEmail,
                amount: paymentAmount.toFixed(2),
                reason: 'No valid payment method found. Please update your payment method.',
                variables: {
                  name: userData.name || 'User',
                  plan: subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1),
                  companyName: 'BlizFlow',
                },
              });
            }
          }
        } catch (emailError) {
          console.error('Failed to send payment failure email:', emailError);
          // Don't fail if email fails
        }

        return {
          success: false,
          error: 'No valid payment method found. Please update your payment method.',
        };
      }

      // Simulate payment processing
      // In production, this would be an actual payment charge
      const paymentResult = await this.processPayment(userId, subscription, paymentAmount);

      if (!paymentResult.success) {
        // Mark subscription as payment_failed
        await updateDoc(
          doc(db, 'users', userId, 'subscriptions', subscription.id),
          {
            status: 'payment_failed',
            updatedAt: serverTimestamp(),
          }
        );

        // Send email notification about failed payment
        try {
          const userDoc = await getDoc(doc(db, 'users', userId));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const userEmail = userData.email;

            if (userEmail) {
              const { emailNotifications } = await import('@/lib/utils/emailNotifications');
              await emailNotifications.paymentFailed({
                to: userEmail,
                amount: paymentAmount.toFixed(2),
                reason: paymentResult.error || 'Payment processing failed. Please check your payment method.',
                variables: {
                  name: userData.name || 'User',
                  plan: subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1),
                  companyName: 'BlizFlow',
                },
              });
            }
          }
        } catch (emailError) {
          console.error('Failed to send payment failure email:', emailError);
          // Don't fail if email fails
        }

        return {
          success: false,
          error: paymentResult.error || 'Payment failed',
        };
      }

      // Payment successful - renew subscription
      await updateDoc(
        doc(db, 'users', userId, 'subscriptions', subscription.id),
        {
          status: 'active',
          endDate: newEndDate,
          startDate: serverTimestamp(), // Update start date to now
          updatedAt: serverTimestamp(),
        }
      );

      // Update user's currentPlan
      try {
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, {
          currentPlan: subscription.plan,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Could not update user currentPlan:', error);
      }

      // Send payment confirmation email with PDF receipt
      try {
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const userEmail = userData.email;

          if (userEmail) {
            const receiptId = subscription.id?.substring(0, 12).toUpperCase() || 'REN-' + Date.now();
            const invoiceNumber = receiptId;

            // Generate receipt PDF
            const { generateSubscriptionReceiptHTML, generateSubscriptionReceiptPDF } = await import('@/lib/utils/subscription-receipt-pdf');
            const receiptData = {
              receiptId,
              subscriptionId: subscription.id || '',
              invoiceNumber,
              customerName: userData.name || 'User',
              customerEmail: userEmail,
              plan: subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1),
              billing: subscription.billing,
              amount: paymentAmount,
              paymentDate: new Date().toISOString(),
              paymentMethod: 'Automatic Renewal',
              status: 'paid' as const,
              companyName: userData.companyName || 'BlizFlow',
              companyAddress: userData.companyAddress,
              companyPhone: userData.companyPhone,
              companyEmail: userData.companyEmail || process.env.SMTP_USER || 'noreply@blizflow.online',
              companyWebsite: userData.companyWebsite,
              companyTaxId: userData.companyTaxId,
              description: `${subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1)} Plan Subscription Renewal - ${subscription.billing === 'monthly' ? 'Monthly' : 'Yearly'} Billing`,
              notes: 'Thank you for your continued subscription! Your automatic renewal payment has been processed successfully.',
            };

            // Generate PDF attachment
            let pdfBuffer: Buffer | null = null;
            try {
              pdfBuffer = await generateSubscriptionReceiptPDF(receiptData);
            } catch (pdfError) {
              console.warn('Failed to generate PDF, will use HTML:', pdfError);
            }

            // Generate HTML for email body
            const receiptHTML = await generateSubscriptionReceiptHTML(receiptData);

            // Prepare attachments
            const attachments: any[] = [];
            if (pdfBuffer && pdfBuffer.length > 0) {
              attachments.push({
                filename: `Receipt-${receiptId}.pdf`,
                content: pdfBuffer.toString('base64'),
                contentType: 'application/pdf',
                encoding: 'base64',
              });
            } else {
              // Fallback: attach HTML
              attachments.push({
                filename: `Receipt-${receiptId}.html`,
                content: Buffer.from(receiptHTML).toString('base64'),
                contentType: 'text/html',
                encoding: 'base64',
              });
            }

            // Send email with attachment
            const { emailNotifications } = await import('@/lib/utils/emailNotifications');
            await emailNotifications.subscriptionPaymentReceived({
              to: userEmail,
              amount: paymentAmount.toFixed(2),
              plan: subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1),
              variables: {
                name: userData.name || 'User',
                plan: subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1),
                subscriptionId: subscription.id || '',
                receiptId,
                invoiceNumber,
                companyName: 'BlizFlow',
              },
              attachments,
            });
          }
        }
      } catch (emailError) {
        console.error('Failed to send renewal payment confirmation email:', emailError);
        // Don't fail if email fails
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error renewing subscription:', error);
      return {
        success: false,
        error: error.message || 'Failed to renew subscription',
      };
    }
  }

  /**
   * Check if user has a valid payment method stored
   */
  private async hasValidPaymentMethod(userId: string): Promise<boolean> {
    try {
      const paymentMethodsRef = collection(db, 'users', userId, 'paymentMethods');
      const snapshot = await getDocs(paymentMethodsRef);

      // Check if user has at least one active payment method
      if (snapshot.empty) {
        return false;
      }

      // Check if any payment method is active
      const hasActiveMethod = snapshot.docs.some(doc => {
        const method = doc.data();
        return method.status === 'active' || method.enabled === true;
      });

      return hasActiveMethod;
    } catch (error) {
      console.error('Error checking payment methods:', error);
      return false;
    }
  }

  /**
   * Get user's primary payment method ID
   */
  private async getPrimaryPaymentMethod(userId: string): Promise<string | null> {
    try {
      const paymentMethodsRef = collection(db, 'users', userId, 'paymentMethods');
      const snapshot = await getDocs(paymentMethodsRef);

      if (snapshot.empty) {
        return null;
      }

      // Find primary payment method (marked as primary or first active one)
      for (const docSnap of snapshot.docs) {
        const method = docSnap.data();
        if (method.isPrimary || (method.status === 'active' && !method.isPrimary)) {
          return method.paymentMethodId || method.id || null;
        }
      }

      // Return first active method if no primary found
      const firstActive = snapshot.docs.find(doc => {
        const method = doc.data();
        return method.status === 'active' || method.enabled === true;
      });

      return firstActive?.data()?.paymentMethodId || firstActive?.id || null;
    } catch (error) {
      console.error('Error getting primary payment method:', error);
      return null;
    }
  }

  /**
   * Process payment for renewal
   */
  private async processPayment(
    userId: string,
    subscription: Subscription,
    amount: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get primary payment method
      const paymentMethodId = await this.getPrimaryPaymentMethod(userId);

      if (!paymentMethodId) {
        return {
          success: false,
          error: 'No payment method found. Please add a payment method.',
        };
      }

      // TODO: In production, charge the stored payment method
      // Example with Stripe:
      // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      // 
      // try {
      //   const paymentIntent = await stripe.paymentIntents.create({
      //     amount: Math.round(amount * 100), // Convert to cents
      //     currency: 'usd',
      //     payment_method: paymentMethodId,
      //     confirm: true,
      //     customer: userId, // Or get customer ID from user document
      //     metadata: {
      //       userId,
      //       subscriptionId: subscription.id,
      //       plan: subscription.plan,
      //       billing: subscription.billing,
      //       type: 'renewal',
      //     },
      //   });
      //
      //   if (paymentIntent.status === 'succeeded') {
      //     // Log successful payment
      //     await this.logPayment(userId, subscription.id, amount, paymentIntent.id);
      //     return { success: true };
      //   } else if (paymentIntent.status === 'requires_action') {
      //     // Handle 3D Secure or other authentication
      //     return {
      //       success: false,
      //       error: 'Payment requires authentication. Please update your payment method.',
      //     };
      //   } else {
      //     return {
      //       success: false,
      //       error: `Payment failed: ${paymentIntent.status}`,
      //     };
      //   }
      // } catch (stripeError: any) {
      //   // Handle Stripe errors
      //   if (stripeError.type === 'StripeCardError') {
      //     return {
      //       success: false,
      //       error: stripeError.message || 'Card declined. Please update your payment method.',
      //     };
      //   }
      //   throw stripeError;
      // }

      // For now, simulate payment (in production, remove this and use actual payment)
      // This is just a placeholder - you MUST implement actual payment processing
      console.log(`[SIMULATED] Processing renewal payment for user ${userId}, amount: $${amount}`);
      return { success: true };
    } catch (error: any) {
      console.error('Error processing payment:', error);
      return {
        success: false,
        error: error.message || 'Payment processing failed',
      };
    }
  }

  /**
   * Log payment transaction (optional)
   */
  private async logPayment(
    userId: string,
    subscriptionId: string,
    amount: number,
    transactionId: string
  ): Promise<void> {
    try {
      // TODO: Log payment to transactions collection
      // await addDoc(collection(db, 'users', userId, 'transactions'), {
      //   type: 'renewal',
      //   subscriptionId,
      //   subject: 'Renewal Reminder: Your BlizFlow Subscription',
      //   amount,
      //   transactionId,
      //   status: 'completed',
      //   createdAt: serverTimestamp(),
      // });
    } catch (error) {
      console.error('Error logging payment:', error);
    }
  }
}

const subscriptionRenewalService = new SubscriptionRenewalService();
export default subscriptionRenewalService;
