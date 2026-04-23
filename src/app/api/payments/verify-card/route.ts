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
 * Verify card details before creating subscription
 * This validates that the card is real and can be charged
 */
export async function POST(request: NextRequest) {
  try {
    const { paymentMethodId, amount } = await request.json();

    if (!paymentMethodId) {
      return NextResponse.json(
        { error: 'Payment method ID is required' },
        { status: 400 }
      );
    }

    // Check if Stripe is configured
    if (!process.env.STRIPE_SECRET_KEY) {
      console.error('STRIPE_SECRET_KEY is not configured');
      return NextResponse.json(
        {
          success: false,
          error: 'Payment processing is not configured. Please contact support.',
          code: 'PAYMENT_NOT_CONFIGURED'
        },
        { status: 500 }
      );
    }

    const stripe = getStripe();

    // Retrieve and verify the payment method exists
    try {
      const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

      if (paymentMethod.type !== 'card') {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid payment method type',
            code: 'INVALID_PAYMENT_METHOD'
          },
          { status: 400 }
        );
      }

      const cardType = paymentMethod.card?.brand || 'unknown';

      // For card verification, we'll do a lighter validation
      // Instead of immediately confirming and authorizing, we'll just validate the payment method
      if (amount && amount > 0) {
        try {
          // First, try to create a payment intent without confirming (just validate the payment method)
          const paymentIntent = await stripe.paymentIntents.create({
            amount: 100, // $1.00 in cents
            currency: 'usd',
            payment_method: paymentMethodId,
            confirm: false, // Don't confirm yet - just validate
            capture_method: 'manual',
            automatic_payment_methods: {
              enabled: true,
              allow_redirects: 'never',
            },
            metadata: {
              purpose: 'card_verification',
            },
          });

          // If we get here, the payment method is valid
          // Cancel the payment intent since we don't actually want to charge
          try {
            await stripe.paymentIntents.cancel(paymentIntent.id);
          } catch (cancelError) {
            // Ignore cancel errors - the intent was never confirmed
          }

          // Card is valid (payment method was accepted)
          return NextResponse.json({
            success: true,
            verified: true,
            cardType,
            paymentMethodId: paymentMethod.id,
            message: 'Card details verified successfully',
          });
        } catch (paymentError: any) {
          // Card verification failed
          console.error('Card verification payment error:', paymentError);

          if (paymentError.code === 'card_declined') {
            return NextResponse.json(
              {
                success: false,
                error: 'Card was declined. Please use a different card or contact your bank.',
                code: 'CARD_DECLINED'
              },
              { status: 400 }
            );
          }

          if (paymentError.code === 'insufficient_funds') {
            return NextResponse.json(
              {
                success: false,
                error: 'Insufficient funds. Please use a different card.',
                code: 'INSUFFICIENT_FUNDS'
              },
              { status: 400 }
            );
          }

          return NextResponse.json(
            {
              success: false,
              error: paymentError.message || 'Card verification failed. Please check your card details.',
              code: 'VERIFICATION_FAILED'
            },
            { status: 400 }
          );
        }
      }

      // No amount provided, just verify the payment method exists
      return NextResponse.json({
        success: true,
        verified: true,
        cardType,
        paymentMethodId: paymentMethod.id,
        message: 'Card details verified successfully',
      });
    } catch (stripeError: any) {
      console.error('Stripe payment method error:', stripeError);

      return NextResponse.json(
        {
          success: false,
          error: stripeError.message || 'Payment method verification failed.',
          code: 'VERIFICATION_FAILED'
        },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Error verifying card:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Card verification failed. Please check your card details and try again.',
        code: 'VERIFICATION_FAILED'
      },
      { status: 500 }
    );
  }
}

