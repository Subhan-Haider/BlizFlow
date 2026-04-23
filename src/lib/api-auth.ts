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

    const decodedToken = await adminAuth.verifyIdToken(token);

    console.log('[Auth] Token verified successfully for user:', decodedToken.uid);
    return decodedToken.uid;
  } catch (error: any) {
    console.error('[Auth] Token verification error:', error.message || error);
    return null;
  }
}

/**
 * Get user ID from request (tries token first, then body/query params)
 * Note: This function can only read the request body once, so if you need the body,
 * read it first and pass it as a parameter
 * @param request Next.js request object
 * @param body Optional pre-read request body
 * @returns User ID or null
 */
export async function getUserIdFromRequest(request: NextRequest, body?: any): Promise<string | null> {
  // First try to verify token
  const userIdFromToken = await verifyAuthToken(request);
  if (userIdFromToken) {
    return userIdFromToken;
  }

  // Fallback: try to get from provided body or read it
  if (body && body.userId) {
    return body.userId;
  }

  // If body not provided, try to read it (for POST requests)
  if (!body) {
    try {
      const requestBody = await request.json();
      if (requestBody.userId) {
        return requestBody.userId;
      }
    } catch (error) {
      // Not JSON or no body
    }
  }

  // Fallback: try to get from query params (for GET requests)
  const userIdFromQuery = request.nextUrl.searchParams.get('userId');
  if (userIdFromQuery) {
    return userIdFromQuery;
  }

  return null;
}
