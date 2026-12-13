// Helper function to verify Firebase ID token in API routes
import { NextRequest } from 'next/server';
import adminApp, { adminAuth } from '@/lib/firebase-admin';

// Initialize Firebase Admin lazily - only at runtime, not during build
export function getAdminApp() {
  return adminApp;
}

/**
 * Verify Firebase ID token from request and return user ID
 * @param request Next.js request object
 * @returns User ID if token is valid, null otherwise
 */
export async function verifyAuthToken(request: NextRequest): Promise<string | null> {
  try {
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('[Auth] No authorization header found');
      return null;
    }

    const token = authHeader.replace('Bearer ', '');

    if (!token || token.length < 10) {
      console.warn('[Auth] Invalid token format');
      return null;
    }

    if (!adminAuth) {
      console.warn('[Auth] Firebase Admin not initialized. Cannot verify token.');
      return null;
    }

    const decodedToken = await adminAuth.verifyIdToken(token, true);
    return decodedToken.uid;
  } catch {
    return null;
  }
}

export const getUserIdFromRequest = verifyAuthToken;
