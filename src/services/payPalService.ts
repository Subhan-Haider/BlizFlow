import { db } from '@/firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';

class PayPalService {
    /**
     * Validate PayPal credentials by attempting to get an Oauth2 token
     */
    async validateCredentials(clientId: string, clientSecret: string, isSandbox: boolean = true): Promise<{ success: boolean; error?: string }> {
        try {
            const auth = btoa(`${clientId}:${clientSecret}`);
            const baseUrl = isSandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';

            const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: 'grant_type=client_credentials',
            });

            if (!response.ok) {
                const data = await response.json();
                return { success: false, error: data.error_description || data.error || 'Invalid credentials' };
            }

            return { success: true };
        } catch (error: any) {
            console.error('PayPal validation error:', error);
            return { success: false, error: error.message || 'Network error during validation' };
        }
    }

    /**
     * Save PayPal credentials to Firestore
     */
    async saveCredentials(userId: string, config: { clientId: string; clientSecret: string; isSandbox: boolean }): Promise<void> {
        const userRef = doc(db, 'users', userId, 'settings', 'paypal');
        await setDoc(userRef, {
            ...config,
            connectedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            enabled: true,
        }, { merge: true });

        // Also update the general integrations record
        await setDoc(doc(db, 'userIntegrations', `${userId}_paypal`), {
            userId,
            integrationId: 'paypal',
            enabled: true,
            updatedAt: new Date().toISOString(),
        }, { merge: true });
    }

    /**
     * Get saved PayPal config
     */
    async getConfig(userId: string) {
        const docSnap = await getDoc(doc(db, 'users', userId, 'settings', 'paypal'));
        if (docSnap.exists()) {
            return docSnap.data();
        }
        return null;
    }

    /**
     * Disconnect PayPal
     */
    async disconnect(userId: string): Promise<void> {
        await deleteDoc(doc(db, 'users', userId, 'settings', 'paypal'));

        // Update userIntegrations record
        await setDoc(doc(db, 'userIntegrations', `${userId}_paypal`), {
            enabled: false,
            updatedAt: new Date().toISOString(),
        }, { merge: true });
    }
}

export default new PayPalService();
