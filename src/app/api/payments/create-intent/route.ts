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
      apiVersion: '2023-10-16' as any,
    });
  }
  return stripeInstance;
};

/**
 * Create a Stripe Payment Intent
 * This is for custom payment forms using Stripe Elements
 */
export async function POST(request: NextRequest) {
  try {
    const { userId, plan, billing, amount, metadata, paymentMethodId } = await request.json();

    if (!userId || !plan || !billing || amount === undefined) {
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

    // Create payment intent with Stripe
    const stripe = getStripe();
    const paymentIntentData: any = {
      amount: Math.round(amount), // Amount in cents
      currency: 'usd',
      metadata: {
        userId,
        plan: String(plan),
        billing: String(billing),
        ...metadata,
      },
    };

    // Enable automatic payment methods including Link
    paymentIntentData.automatic_payment_methods = {
      enabled: true,
    };

    // Explicitly allow Link payments (if available)
    paymentIntentData.payment_method_options = {
      link: {
        enabled: true,
      },
    };

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      status: paymentIntent.status,
    });
  } catch (error: any) {
    console.error('Error creating payment intent:', error);

    // Provide user-friendly error messages
    if (error.type === 'StripeInvalidRequestError') {
      return NextResponse.json(
        { error: 'Invalid payment request. Please check your details and try again.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create payment intent' },
      { status: 500 }
    );
  }
}
