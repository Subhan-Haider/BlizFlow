import { db, auth } from '@/firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import DOMAIN_CONFIG from '@/config/domain';

class DropboxService {
    private accessToken: string | null = null;
    private refreshToken: string | null = null;

    // Use the credentials provided by the user
    private readonly APP_KEY = process.env.NEXT_PUBLIC_DROPBOX_APP_KEY || 'vckju4modo06xs9';

    /**
     * Get the Dropbox OAuth authorization URL
     */
    getAuthUrl(): string {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
        const redirectUri = `${baseUrl}/integrations/dropbox/callback`;

        // Expanded scopes based on user requirements
        const scopes = [
            'account_info.read',
            'files.content.write',
            'files.content.read',
            'files.metadata.write',
            'files.metadata.read',
            'sharing.write',
            'sharing.read',
            'openid',
            'profile',
            'email'
        ].join(' ');

        return `https://www.dropbox.com/oauth2/authorize?client_id=${this.APP_KEY}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&token_access_type=offline&scope=${encodeURIComponent(scopes)}`;
    }

    /**
     * Exchange authorization code for tokens via server-side API
     */
    async exchangeCodeForTokens(code: string, userId: string): Promise<boolean> {
        try {
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
            const redirectUri = `${baseUrl}/integrations/dropbox/callback`;

            const response = await fetch('/api/dropbox/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, redirectUri, userId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to exchange code for tokens');
            }

            this.accessToken = data.access_token;
            this.refreshToken = data.refresh_token;

            return true;
        } catch (error) {
            console.error('Dropbox exchange error:', error);
            return false;
        }
    }

    /**
     * Save manual token (if provided by user directly)
     */
    async saveManualToken(token: string, userId: string): Promise<void> {
        const userRef = doc(db, 'users', userId, 'settings', 'dropbox');
        await setDoc(userRef, {
            accessToken: token,
            connectedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            manual: true
        }, { merge: true });
    }

    /**
     * Get saved tokens from Firestore
     */
    async getSavedTokens(userId: string) {
        const tokensDoc = await getDoc(doc(db, 'users', userId, 'settings', 'dropbox'));
        if (tokensDoc.exists()) {
            return tokensDoc.data();
        }
        return null;
    }

    /**
     * Check if Dropbox is connected
     */
    async isConnected(userId: string): Promise<boolean> {
        const tokens = await this.getSavedTokens(userId);
        if (!tokens?.accessToken) return false;

        try {
            // Test the token by fetching current account info
            const response = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${tokens.accessToken}`,
                }
            });
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    /**
     * Disconnect Dropbox
     */
    async disconnect(userId: string): Promise<void> {
        await deleteDoc(doc(db, 'users', userId, 'settings', 'dropbox'));
        this.accessToken = null;
        this.refreshToken = null;
    }
}

export default new DropboxService();
