import Stripe from 'stripe';

export const getStripeServer = () => {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
        console.error('STRIPE_SECRET_KEY is not set in environment variables');
        return null;
    }

    return new Stripe(key, {
        apiVersion: '2026-02-25.clover',
        typescript: true,
    });
};
