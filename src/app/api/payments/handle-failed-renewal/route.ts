import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { userId, subscriptionId, failureReason, retryCount } = await request.json();

    if (!userId || !subscriptionId || !failureReason) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Get subscription
    const subscriptionRef = doc(db, 'users', userId, 'subscriptions', subscriptionId);
    const subscriptionDoc = await getDoc(subscriptionRef);

    if (!subscriptionDoc.exists()) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    const subscription = subscriptionDoc.data();
    const currentRetryCount = retryCount || 0;

    // Log the failure
    await addDoc(collection(db, 'users', userId, 'paymentFailures'), {
      subscriptionId,
      failureReason,
      retryCount: currentRetryCount,
      plan: subscription.plan,
      billing: subscription.billing,
      amount: subscription.price,
      createdAt: serverTimestamp(),
    });

    // Determine if we should retry (up to 3 attempts)
    const shouldRetry = currentRetryCount < 3;

    // Define retry delays (exponential backoff: 1 day, 3 days, 7 days)
    const retryDelays = [24, 72, 168]; // hours

    if (shouldRetry) {
      const nextRetryHours = retryDelays[currentRetryCount] || 24;
      const nextRetryDate = new Date(Date.now() + nextRetryHours * 60 * 60 * 1000);

      await updateDoc(subscriptionRef, {
        renewalRetryCount: currentRetryCount + 1,
        nextRetryDate,
        lastFailureReason: failureReason,
        updatedAt: serverTimestamp(),
      });
    } else {
      // Max retries reached - suspend subscription
      await updateDoc(subscriptionRef, {
        status: 'suspended',
        autoRenew: false,
        renewalRetryCount: currentRetryCount + 1,
        lastFailureReason: failureReason,
        suspendedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Also update user document to reflect suspended status
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        subscriptionStatus: 'suspended',
        updatedAt: serverTimestamp(),
      });
    }

    return NextResponse.json({
      success: true,
      shouldRetry,
      nextRetryDate: shouldRetry ? new Date(Date.now() + (retryDelays[currentRetryCount] || 24) * 60 * 60 * 1000).toISOString() : null,
    });
  } catch (error: any) {
    console.error('Failed renewal handling error:', error);
    return NextResponse.json({
      error: error.message || 'Failed to handle renewal failure'
    }, { status: 500 });
  }
}
