import { db } from '@/firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';

class StripeIntegrationService {
    /**
     * Validate Stripe keys by attempting to retrieve account info
     */
    async validateKeys(secretKey: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch('https://api.stripe.com/v1/account', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${secretKey}`,
                },
            });

            if (!response.ok) {
                const data = await response.json();
                return { success: false, error: data.error?.message || 'Invalid Stripe keys' };
            }

            return { success: true };
        } catch (error: any) {
            console.error('Stripe validation error:', error);
            return { success: false, error: error.message || 'Network error during validation' };
        }
    }

    /**
     * Save Stripe credentials to Firestore
     */
    async saveCredentials(userId: string, config: { publishableKey: string; secretKey: string; restrictedKey?: string }): Promise<void> {
        const userRef = doc(db, 'users', userId, 'settings', 'stripe');
        await setDoc(userRef, {
            ...config,
            connectedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            enabled: true,
        }, { merge: true });

        // Also update the general integrations record
        await setDoc(doc(db, 'userIntegrations', `${userId}_stripe`), {
            userId,
            integrationId: 'stripe',
            enabled: true,
            updatedAt: new Date().toISOString(),
        }, { merge: true });
    }

    /**
     * Get saved Stripe config
     */
    async getConfig(userId: string) {
        const docSnap = await getDoc(doc(db, 'users', userId, 'settings', 'stripe'));
        if (docSnap.exists()) {
            return docSnap.data();
        }
        return null;
    }

    /**
     * Disconnect Stripe
     */
    async disconnect(userId: string): Promise<void> {
        await deleteDoc(doc(db, 'users', userId, 'settings', 'stripe'));

        // Update userIntegrations record
        await setDoc(doc(db, 'userIntegrations', `${userId}_stripe`), {
            enabled: false,
            updatedAt: new Date().toISOString(),
        }, { merge: true });
    }
}

export default new StripeIntegrationService();
