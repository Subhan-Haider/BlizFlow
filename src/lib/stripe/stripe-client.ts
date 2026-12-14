import { loadStripe, Stripe } from '@stripe/stripe-js';

let stripePromise: Promise<Stripe | null>;
let publishableKey: string | null = null;

const loadStripeKey = async (): Promise<string | null> => {
    // Check environment variable first
    if (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
        return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    }

    if (publishableKey) return publishableKey;

    try {
        const response = await fetch('/api/stripe/publishable-key');
        if (response.ok) {
            const data = await response.json();
            publishableKey = data.publishableKey;
        }
    } catch (error) {
        console.error('Error loading Stripe publishable key:', error);
    }

    return publishableKey;
};

export const getStripe = async () => {
    if (!stripePromise) {
        const key = await loadStripeKey();

        if (!key) {
            console.error('Stripe publishable key is not configured in system settings');
            return null;
        }

        stripePromise = loadStripe(key);
    }
    return stripePromise;
};
