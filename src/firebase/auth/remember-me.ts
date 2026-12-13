import {
  browserLocalPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { COOKIE_KEYS, getCookie, setCookie } from '@/lib/cookies';

const legacyKey = 'rememberMe';

export function readRememberMePreference(): boolean {
  if (typeof window === 'undefined') return true;

  try {
    const cookie = getCookie(COOKIE_KEYS.REMEMBER_ME);
    if (cookie === 'true' || cookie === 'false') return cookie === 'true';
  } catch {
    // A blocked or malformed cookie should not prevent sign-in.
  }

  try {
    return window.localStorage.getItem(legacyKey) !== 'false';
  } catch {
    return true;
  }
}

export function saveRememberMePreference(remember: boolean): void {
  if (typeof window === 'undefined') return;

  try {
    setCookie(COOKIE_KEYS.REMEMBER_ME, String(remember), {
      expires: 365,
      sameSite: 'lax',
      secure: window.location.protocol === 'https:',
    });
  } catch {
    // The local preference can still be saved if cookies are disabled.
  }

  try {
    window.localStorage.setItem(legacyKey, String(remember));
  } catch {
    // Some browsers restrict local storage.
  }
}

export async function applyRememberMePreference(auth: Auth, remember: boolean): Promise<void> {
  if (!remember) {
    await setPersistence(auth, browserSessionPersistence);
    return;
  }

  try {
    await setPersistence(auth, indexedDBLocalPersistence);
  } catch {
    await setPersistence(auth, browserLocalPersistence);
  }
}
