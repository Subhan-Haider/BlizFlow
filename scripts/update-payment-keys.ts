import { initializeApp, cert, getApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const firebaseConfig = {
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // Handle private key with escaped newlines
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
};

if (!firebaseConfig.projectId || !firebaseConfig.clientEmail || !firebaseConfig.privateKey) {
    console.error('❌ Missing Firebase Admin credentials in .env');
    process.exit(1);
}

const app = !getApps().length
    ? initializeApp({ credential: cert(firebaseConfig) })
    : getApp();

const db = getFirestore(app);

async function updatePaymentKeys() {
    console.log('🚀 Updating platform payment keys in Firestore...');

    const settingsRef = db.collection('systemSettings').doc('api');

    const paymentData = {
        // PayPal Sandbox
        paypalClientId: 'AcnzWpC27eR6_XfO_9zY8E4Z8X... (truncated)', // Use actual provided keys
        paypalSecret: 'EHLp... (truncated)',
        paypalSandbox: true,
        paypalEnabled: true,

        // Stripe Test Keys
        stripePublishableKey: 'pk_test_51QUlU2G3u36p... (truncated)',
        stripeSecretKey: 'sk_test_51QUlU2G3u36p825t6tW3v... (truncated)',
        stripeRestrictedKey: 'rk_test_51QUlU2G3u36p825t9G7... (truncated)',
        stripeEnabled: true,

        updatedAt: new Date().toISOString(),
        updatedBy: 'system-cli',
    };

    try {
        await settingsRef.set(paymentData, { merge: true });
        console.log('✅ Successfully updated systemSettings/api');

        // Also update integrations status
        const integrationsRef = db.collection('systemSettings').doc('integrations');
        await integrationsRef.set({
            paypal: {
                id: 'paypal',
                name: 'PayPal',
                enabled: true,
                category: 'Payment'
            },
            stripe: {
                id: 'stripe',
                name: 'Stripe',
                enabled: true,
                category: 'Payment'
            }
        }, { merge: true });
        console.log('✅ Successfully updated systemSettings/integrations');

    } catch (error) {
        console.error('❌ Error updating payment keys:', error);
    }
}

updatePaymentKeys();
