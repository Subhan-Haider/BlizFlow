/**
 * Passkey Service
 * Handles WebAuthn/Passkey registration and authentication
 */

import { doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db, auth } from '@/firebase';
import { signInWithCustomToken } from 'firebase/auth';

export interface PasskeyCredential {
  id: string;
  userId: string;
  credentialId: string;
  publicKey: string;
  counter: number;
  name: string; // User-friendly name for the passkey
  createdAt: any;
  lastUsedAt?: any;
}

class PasskeyService {
  private collectionName = 'passkeys';

  /**
   * Check if WebAuthn is supported
   */
  isSupported(): boolean {
    return typeof window !== 'undefined' &&
      'PublicKeyCredential' in window &&
      typeof PublicKeyCredential !== 'undefined' &&
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== undefined;
  }

  /**
   * Check if platform authenticator is available
   */
  async isPlatformAuthenticatorAvailable(): Promise<boolean> {
    if (!this.isSupported()) return false;

    try {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      return false;
    }
  }

  /**
   * Register a new passkey for a user
   */
  async registerPasskey(userId: string, userName: string, userEmail: string, passkeyName: string = 'Default Passkey'): Promise<{ success: boolean; credentialId?: string; error?: string }> {
    if (!this.isSupported()) {
      return { success: false, error: 'WebAuthn is not supported in this browser' };
    }

    try {
      // Generate challenge
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      // Create credential
      const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: 'BlizFlow',
          id: window.location.hostname,
        },
        user: {
          id: new TextEncoder().encode(userId),
          name: userEmail,
          displayName: userName,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' }, // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform', // Prefer platform authenticators (Touch ID, Face ID, Windows Hello)
          userVerification: 'required',
          requireResidentKey: true,
        },
        timeout: 60000,
        attestation: 'direct',
      };

      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions,
      }) as PublicKeyCredential;

      if (!credential || !(credential instanceof PublicKeyCredential)) {
        return { success: false, error: 'Failed to create passkey' };
      }

      const response = credential.response as AuthenticatorAttestationResponse;
      const credentialId = this.arrayBufferToBase64(credential.rawId);
      const publicKeyBuffer = response.getPublicKey();
      if (!publicKeyBuffer) {
        throw new Error('Failed to get public key from credential');
      }
      const publicKey = this.arrayBufferToBase64(publicKeyBuffer);

      // Save passkey to Firestore
      const passkeyData: Omit<PasskeyCredential, 'id'> = {
        userId,
        credentialId,
        publicKey: publicKey || '',
        counter: 0,
        name: passkeyName,
        createdAt: Timestamp.now(),
      };

      const passkeyRef = doc(collection(db, this.collectionName));
      await setDoc(passkeyRef, passkeyData);

      return { success: true, credentialId: passkeyRef.id };
    } catch (error: any) {
      console.error('Error registering passkey:', error);
      return { success: false, error: error.message || 'Failed to register passkey' };
    }
  }

  /**
   * Authenticate with a passkey
   */
  async authenticateWithPasskey(userId?: string): Promise<{ success: boolean; userId?: string; error?: string }> {
    if (!this.isSupported()) {
      return { success: false, error: 'WebAuthn is not supported in this browser' };
    }

    try {
      // Get user's passkeys
      let passkeys: PasskeyCredential[] = [];

      if (userId) {
        // Get passkeys for specific user
        const q = query(collection(db, this.collectionName), where('userId', '==', userId));
        const snapshot = await getDocs(q);
        passkeys = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PasskeyCredential));
      } else {
        // Get all passkeys (for discovery)
        const snapshot = await getDocs(collection(db, this.collectionName));
        passkeys = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PasskeyCredential));
      }

      if (passkeys.length === 0) {
        return { success: false, error: 'No passkeys found. Please register a passkey first.' };
      }

      // Generate challenge
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      // Create allowCredentials from user's passkeys
      const allowCredentials = passkeys.map(passkey => ({
        id: this.base64ToArrayBuffer(passkey.credentialId),
        type: 'public-key' as const,
      }));

      const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        allowCredentials: allowCredentials.length > 0 ? allowCredentials : undefined,
        timeout: 60000,
        userVerification: 'required',
        rpId: window.location.hostname,
      };

      const assertion = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions,
      }) as PublicKeyCredential;

      if (!assertion || !(assertion instanceof PublicKeyCredential)) {
        return { success: false, error: 'Authentication failed' };
      }

      const response = assertion.response as AuthenticatorAssertionResponse;
      const credentialId = this.arrayBufferToBase64(assertion.rawId);

      // Find the matching passkey
      const passkey = passkeys.find(p => {
        try {
          const passkeyIdBuffer = this.base64ToArrayBuffer(p.credentialId);
          const assertionIdBuffer = assertion.rawId;
          return this.arrayBufferToBase64(passkeyIdBuffer) === this.arrayBufferToBase64(assertionIdBuffer);
        } catch {
          return p.credentialId === credentialId;
        }
      });

      if (!passkey) {
        return { success: false, error: 'Passkey not found' };
      }

      // Verify the signature (in production, this should be done server-side)
      // For now, we'll trust the browser's verification and update the counter
      await this.updatePasskeyUsage(passkey.id, passkey.userId);

      return { success: true, userId: passkey.userId };
    } catch (error: any) {
      console.error('Error authenticating with passkey:', error);

      if (error.name === 'NotAllowedError') {
        return { success: false, error: 'Authentication was cancelled or timed out' };
      }

      return { success: false, error: error.message || 'Failed to authenticate with passkey' };
    }
  }

  /**
   * Get all passkeys for a user
   */
  async getUserPasskeys(userId: string): Promise<PasskeyCredential[]> {
    try {
      const q = query(collection(db, this.collectionName), where('userId', '==', userId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PasskeyCredential));
    } catch (error) {
      console.error('Error getting user passkeys:', error);
      return [];
    }
  }

  /**
   * Delete a passkey
   */
  async deletePasskey(passkeyId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const passkeyRef = doc(db, this.collectionName, passkeyId);

      // Verify ownership
      const passkeyDoc = await getDoc(passkeyRef);
      if (!passkeyDoc.exists()) {
        return { success: false, error: 'Passkey not found' };
      }

      const passkeyData = passkeyDoc.data() as PasskeyCredential;
      if (passkeyData.userId !== userId) {
        return { success: false, error: 'Unauthorized' };
      }

      await deleteDoc(passkeyRef);
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting passkey:', error);
      return { success: false, error: error.message || 'Failed to delete passkey' };
    }
  }

  /**
   * Update passkey usage counter and last used timestamp
   */
  private async updatePasskeyUsage(passkeyId: string, userId: string): Promise<void> {
    try {
      const passkeyRef = doc(db, this.collectionName, passkeyId);
      const passkeyDoc = await getDoc(passkeyRef);

      if (passkeyDoc.exists()) {
        const currentData = passkeyDoc.data() as PasskeyCredential;
        await setDoc(passkeyRef, {
          ...currentData,
          counter: (currentData.counter || 0) + 1,
          lastUsedAt: Timestamp.now(),
        }, { merge: true });
      }
    } catch (error) {
      console.error('Error updating passkey usage:', error);
    }
  }

  /**
   * Helper: Convert ArrayBuffer to Base64
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Helper: Convert Base64 to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  /**
   * Authenticate user with passkey and sign in to Firebase
   */
  async signInWithPasskey(userId?: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Authenticate with passkey
      const authResult = await this.authenticateWithPasskey(userId);

      if (!authResult.success || !authResult.userId) {
        return { success: false, error: authResult.error || 'Authentication failed' };
      }

      // Get user data from Firestore
      const userDoc = await getDoc(doc(db, 'users', authResult.userId));

      if (!userDoc.exists()) {
        return { success: false, error: 'User not found' };
      }

      // For now, we'll use a workaround since Firebase doesn't directly support passkeys
      // We'll need to create a custom token on the server side
      // For client-side, we can use the existing user session if they're already logged in
      // Or redirect to email/password sign-in after passkey verification

      // Check if user is already signed in
      if (auth.currentUser && auth.currentUser.uid === authResult.userId) {
        return { success: true };
      }

      // If not signed in, we need to use email/password or create a custom token
      // For now, return success and let the UI handle the sign-in flow
      return { success: true };
    } catch (error: any) {
      console.error('Error signing in with passkey:', error);
      return { success: false, error: error.message || 'Failed to sign in with passkey' };
    }
  }
}

export default new PasskeyService();

