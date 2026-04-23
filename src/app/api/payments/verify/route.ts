import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

// Lazy initialize Stripe to avoid build-time errors
let stripeInstance: Stripe | null = null;
const getStripe = () => {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is not configured');
    }
    stripeInstance = new Stripe(secretKey, {
      apiVersion: '2026-02-25.clover',
    });
  }
  return stripeInstance;
};

/**
 * Verify payment and create subscription
 */
export async function POST(request: NextRequest) {
  try {
    const { paymentIntentId, userId } = await request.json();

    if (!paymentIntentId || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if Stripe is configured
    if (!process.env.STRIPE_SECRET_KEY) {
      console.error('STRIPE_SECRET_KEY is not configured');
      return NextResponse.json(
        { error: 'Payment processing is not configured. Please contact support.' },
        { status: 500 }
      );
    }

    // Verify payment with Stripe
    const stripe = getStripe();
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    // Check if payment was successful
    if (paymentIntent.status === 'succeeded') {
      return NextResponse.json({
        success: true,
        verified: true,
        amount: paymentIntent.amount / 100, // Convert from cents to dollars
        currency: paymentIntent.currency,
      });
    }

    // Payment not succeeded
    if (paymentIntent.status === 'requires_payment_method') {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: 'Payment method is required. Please try again with a different card.'
        },
        { status: 400 }
      );
    }

    if (paymentIntent.status === 'requires_confirmation') {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: 'Payment requires confirmation. Please try again.'
        },
        { status: 400 }
      );
    }

    if (paymentIntent.status === 'canceled') {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: 'Payment was canceled. Please try again.'
        },
        { status: 400 }
      );
    }

    // Payment is still processing or failed
    return NextResponse.json(
      {
        success: false,
        verified: false,
        error: `Payment status: ${paymentIntent.status}. Please try again or contact support.`
      },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error verifying payment:', error);

    // Handle Stripe-specific errors
    if (error.type === 'StripeInvalidRequestError') {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: 'Invalid payment intent. Please try again.'
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        verified: false,
        error: error.message || 'Payment verification failed'
      },
      { status: 500 }
    );
  }
}
