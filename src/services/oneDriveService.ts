import { db, auth } from '@/firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import DOMAIN_CONFIG from '@/config/domain';

class OneDriveService {
    private accessToken: string | null = null;
    private refreshToken: string | null = null;

    private readonly CLIENT_ID = process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID || 'b35fc88a-45fe-4518-9fe4-b055c715be69';
    private readonly TENANT_ID = '310d15b8-2222-453f-ab8b-f44e21b1ad66'; // Provided by user

    /**
     * Get the OneDrive (Microsoft Graph) OAuth authorization URL
     */
    getAuthUrl(): string {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;

        // Using integrations path to match established pattern in BlizFlow
        const redirectUri = `${baseUrl}/integrations/onedrive/callback`;

        // Scopes needed for files and profile access
        const scopes = [
            'offline_access',
            'Files.ReadWrite',
            'User.Read'
        ].join(' ');

        return `https://login.microsoftonline.com/${this.TENANT_ID}/oauth2/v2.0/authorize?client_id=${this.CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&response_mode=query&scope=${encodeURIComponent(scopes)}&prompt=consent`;
    }

    /**
     * Exchange authorization code for tokens via server-side API
     */
    async exchangeCodeForTokens(code: string, userId: string): Promise<boolean> {
        try {
            const baseUrl = window.location.origin;
            const redirectUri = `${baseUrl}/integrations/onedrive/callback`;

            const response = await fetch('/api/onedrive/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, redirectUri, userId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to exchange code for tokens');
            }

            return true;
        } catch (error) {
            console.error('OneDrive exchange error:', error);
            return false;
        }
    }

    /**
     * Get saved tokens from Firestore
     */
    async getSavedTokens(userId: string) {
        const tokensDoc = await getDoc(doc(db, 'users', userId, 'settings', 'onedrive'));
        if (tokensDoc.exists()) {
            return tokensDoc.data();
        }
        return null;
    }

    /**
     * Check if OneDrive is connected
     */
    async isConnected(userId: string): Promise<boolean> {
        const tokens = await this.getSavedTokens(userId);
        if (!tokens?.accessToken) return false;

        try {
            // Test the token by fetching me info
            const response = await fetch('https://graph.microsoft.com/v1.0/me', {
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
     * Upload image to OneDrive
     */
    async uploadImage(file: File, fileName: string, folderPath: string = '', onProgress?: (progress: number) => void): Promise<{ success: boolean; id?: string; webUrl?: string; error?: string }> {
        return this.uploadFile(file, fileName, folderPath);
    }

    /**
     * Upload file to OneDrive
     */
    async uploadFile(file: File, fileName: string, folderPath: string = ''): Promise<{ success: boolean; id?: string; webUrl?: string; error?: string }> {
        try {
            if (!this.accessToken) {
                return { success: false, error: 'Not connected to OneDrive' };
            }

            // Create folder path if specified
            let uploadPath = '/me/drive/root:/';
            if (folderPath) {
                uploadPath += folderPath.replace(/^\/+|\/+$/g, '') + '/';
            }
            uploadPath += fileName;

            const response = await fetch(`https://graph.microsoft.com/v1.0${uploadPath}:/content`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': file.type || 'application/octet-stream',
                },
                body: file,
            });

            if (response.ok) {
                const data = await response.json();
                return {
                    success: true,
                    id: data.id,
                    webUrl: data.webUrl,
                };
            } else {
                const error = await response.json();
                return { success: false, error: error.error?.message || 'Upload failed' };
            }
        } catch (error: any) {
            return { success: false, error: error.message || 'Upload failed' };
        }
    }

    /**
     * Disconnect OneDrive
     */
    async disconnect(userId: string): Promise<void> {
        await deleteDoc(doc(db, 'users', userId, 'settings', 'onedrive'));
    }
}

export default new OneDriveService();
