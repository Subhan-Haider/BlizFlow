import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { adminAuth } from '@/lib/firebase-admin';

export async function verifySignedInRequest(request: Request): Promise<boolean | null> {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return false;

  try {
    if (adminAuth) {
      await adminAuth.verifyIdToken(token, true);
    } else {
      // Signature, audience and expiry verification only needs the project ID.
      const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
      if (!projectId) return null;
      const name = 'request-token-verifier';
      const app = getApps().find(app => app.name === name) ?? initializeApp({ projectId }, name);
      await getAuth(app).verifyIdToken(token);
    }
    return true;
  } catch (error) {
    const code = (error as { code?: string }).code;
    return code?.startsWith('auth/') && code !== 'auth/internal-error' ? false : null;
  }
}
