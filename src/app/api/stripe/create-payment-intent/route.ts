import { NextRequest, NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe/stripe-server';

export async function POST(req: NextRequest) {
    try {
        const stripe = getStripeServer();
        if (!stripe) {
            return NextResponse.json(
                { error: 'Stripe is not configured. Please add STRIPE_SECRET_KEY to environment variables.' },
                { status: 500 }
            );
        }

        const { amount, currency = 'usd', metadata } = await req.json();

        if (!amount || amount <= 0) {
            return NextResponse.json(
                { error: 'Invalid amount' },
                { status: 400 }
            );
        }

        // Create a PaymentIntent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency,
            metadata: metadata || {},
            automatic_payment_methods: {
                enabled: true,
                allow_redirects: 'never', // Disable redirect-based payment methods
            },
        });

        return NextResponse.json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
        });
    } catch (error: any) {
        console.error('Error creating payment intent:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to create payment intent' },
            { status: 500 }
        );
    }
}
