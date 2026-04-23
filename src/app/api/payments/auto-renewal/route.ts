export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { doc, getDoc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import subscriptionService from '@/services/subscriptionService';
import paymentMethodsService from '@/services/paymentMethodsService';

export async function POST(request: NextRequest) {
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2026-02-25.clover',
    });

    const { userId, subscriptionId, plan, billing, amount, paymentMethodId } = await request.json();

    if (!userId || !subscriptionId || !plan || !billing || !amount) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Get user's subscription
    const subscriptionRef = doc(db, 'users', userId, 'subscriptions', subscriptionId);
    const subscriptionDoc = await getDoc(subscriptionRef);

    if (!subscriptionDoc.exists()) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    const subscription = subscriptionDoc.data();

    // Check if auto-renewal is enabled
    if (!subscription.autoRenew) {
      return NextResponse.json({ error: 'Auto-renewal is disabled for this subscription' }, { status: 400 });
    }

    // Get user's default payment method if not provided
    let paymentMethodToUse = paymentMethodId;
    if (!paymentMethodToUse) {
      const paymentMethods = await paymentMethodsService.getPaymentMethods(userId);
      const defaultMethod = paymentMethods.find(pm => pm.isDefault);
      if (!defaultMethod || !defaultMethod.paymentMethodId) {
        return NextResponse.json({ error: 'No default payment method found' }, { status: 400 });
      }
      paymentMethodToUse = defaultMethod.paymentMethodId;
    }

    // Process payment with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      payment_method: paymentMethodToUse,
      customer: userId, // Assuming userId is used as customer ID
      confirm: true,
      automatic_payment_methods: {
        enabled: false,
      },
      metadata: {
        subscriptionId,
        plan,
        billing,
        autoRenewal: 'true',
      },
    });

    if (paymentIntent.status === 'succeeded') {
      // Update subscription end date
      const now = new Date();
      let newEndDate: Date;

      if (billing === 'monthly') {
        newEndDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      } else {
        newEndDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      }

      await updateDoc(subscriptionRef, {
        endDate: newEndDate,
        updatedAt: serverTimestamp(),
      });

      // Record transaction
      await addDoc(collection(db, 'users', userId, 'transactions'), {
        subscriptionId,
        amount: amount / 100, // Convert back to dollars
        currency: 'USD',
        type: 'auto_renewal',
        status: 'completed',
        paymentMethod: 'card',
        transactionId: paymentIntent.id,
        createdAt: serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        transactionId: paymentIntent.id,
        newEndDate: newEndDate.toISOString(),
      });
    } else {
      // Handle payment failure
      await addDoc(collection(db, 'users', userId, 'transactions'), {
        subscriptionId,
        amount: amount / 100,
        currency: 'USD',
        type: 'auto_renewal',
        status: 'failed',
        paymentMethod: 'card',
        transactionId: paymentIntent.id,
        error: paymentIntent.last_payment_error?.message,
        createdAt: serverTimestamp(),
      });

      return NextResponse.json({
        error: 'Payment failed',
        details: paymentIntent.last_payment_error?.message
      }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Auto-renewal error:', error);
    return NextResponse.json({
      error: error.message || 'Auto-renewal processing failed'
    }, { status: 500 });
  }
}
