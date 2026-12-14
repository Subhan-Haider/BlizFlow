import { doc, getDocFromServer } from 'firebase/firestore';
import { db } from '@/firebase';
import { emailRequest } from '@/lib/email-request';

export function signInDestination(value: string | null) {
  if (!value || !value.startsWith('/') || /[\\\s]/.test(value) || value.startsWith('//')) return '/dashboard';
  if (/^\/(sign-in|verify-otp)(?:[/?#]|$)/.test(value)) return '/dashboard';
  return value;
}

export function twoFactorDestination(redirect: string) {
  return `/verify-otp?redirect=${encodeURIComponent(redirect)}`;
}

export async function requestTwoFactor(action: 'status' | 'send' | 'verify' | 'enable-app' | 'disable', code?: string) {
  const response = await emailRequest('/api/auth/two-factor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, code }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'Two-factor verification is temporarily unavailable.');
  return result as { verified?: boolean; required?: boolean; method?: 'app' | 'email'; success?: boolean };
}

export async function needsTwoFactor(uid: string, legacyEnabled?: boolean): Promise<boolean> {
  const config = await getDocFromServer(doc(db, 'users', uid, 'security', 'twoFactor'));
  const enabled = config.exists()
    ? config.data().enabled === true
    : legacyEnabled ?? (await getDocFromServer(doc(db, 'users', uid))).data()?.twoFactorEnabled === true;
  if (!enabled) return false;
  return !(await requestTwoFactor('status')).verified;
}
