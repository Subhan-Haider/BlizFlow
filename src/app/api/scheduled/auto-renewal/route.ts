import { NextRequest, NextResponse } from 'next/server';
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import paymentService from '@/services/paymentService';
import subscriptionService, { Subscription } from '@/services/subscriptionService';

// This endpoint should be called by a cron job daily
export async function POST(request: NextRequest) {
  try {
    // Verify this is a legitimate request (you might want to add API key authentication)
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Check subscriptions expiring tomorrow

    console.log('Starting auto-renewal processing for:', now.toISOString());

    // Get all users (this might need optimization for large user bases)
    const usersRef = collection(db, 'users');
    const usersSnapshot = await getDocs(usersRef);

    const results = {
      processed: 0,
      renewed: 0,
      failed: 0,
      skipped: 0,
    };

    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;

      // Get active subscriptions for this user
      const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
      const subscriptionsQuery = query(
        subscriptionsRef,
        where('status', '==', 'active'),
        where('autoRenew', '==', true)
      );

      const subscriptionsSnapshot = await getDocs(subscriptionsQuery);

      for (const subDoc of subscriptionsSnapshot.docs) {
        const subscription: Subscription = { id: subDoc.id, ...subDoc.data() } as Subscription;
        results.processed++;

        // Check if subscription expires within the next 24 hours
        if (!subscription.endDate) continue;

        const endDate = subscription.endDate.toDate();
        const timeDiff = endDate.getTime() - now.getTime();
        const hoursUntilExpiry = timeDiff / (1000 * 60 * 60);

        // Only process subscriptions expiring within 24 hours
        if (hoursUntilExpiry > 24 || hoursUntilExpiry < 0) {
          results.skipped++;
          continue;
        }

        try {
          // Process auto-renewal
          const renewalResult = await paymentService.processAutoRenewal(
            userId,
            subscription.id!,
            subscription.plan,
            subscription.billing,
            subscription.price * 100 // Convert to cents
          );

          if (renewalResult.success) {
            results.renewed++;
            console.log(`Successfully renewed subscription ${subscription.id} for user ${userId}`);
          } else {
            // Handle failed renewal
            await paymentService.handleFailedRenewal(
              userId,
              subscription.id!,
              renewalResult.error || 'Payment failed',
              subscription.renewalRetryCount || 0
            );
            results.failed++;
            console.log(`Failed to renew subscription ${subscription.id} for user ${userId}: ${renewalResult.error}`);
          }
        } catch (error: any) {
          console.error(`Error processing renewal for subscription ${subscription.id}:`, error);
          results.failed++;
        }
      }
    }

    console.log('Auto-renewal processing completed:', results);

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error: any) {
    console.error('Auto-renewal processing error:', error);
    return NextResponse.json({
      error: error.message || 'Auto-renewal processing failed'
    }, { status: 500 });
  }
}

// Also support GET for manual triggering/testing
export async function GET(request: NextRequest) {
  return POST(request);
}
