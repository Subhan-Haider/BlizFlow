import { loadStripe, Stripe } from '@stripe/stripe-js';
import { doc, getDoc, getFirestore } from 'firebase/firestore';
import { app as firebaseApp } from '@/firebase';

let stripePromise: Promise<Stripe | null>;
let publishableKey: string | null = null;

const loadStripeKey = async (): Promise<string | null> => {
    // Check environment variable first
    if (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
        return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    }

    if (publishableKey) return publishableKey;

    try {
        const db = getFirestore(firebaseApp);
        const settingsRef = doc(db, 'systemSettings', 'api');
        const docSnap = await getDoc(settingsRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            publishableKey = data.stripePublishableKey || null;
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
