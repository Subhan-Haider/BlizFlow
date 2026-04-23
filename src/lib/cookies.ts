/**
 * Cookie utility functions for managing browser cookies
 * Supports setting, getting, and deleting cookies with expiration dates
 */

export interface CookieOptions {
  expires?: number | Date; // Days (number) or specific date (Date)
  path?: string;
  domain?: string;
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
}

/**
 * Set a cookie with optional expiration and other options
 */
export function setCookie(
  name: string,
  value: string,
  options: CookieOptions = {}
): void {
  if (typeof window === 'undefined') return;

  const {
    expires,
    path = '/',
    domain,
    secure = false,
    sameSite = 'lax',
  } = options;

  let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

  // Handle expiration
  if (expires) {
    let expirationDate: Date;
    if (typeof expires === 'number') {
      // Number of days
      expirationDate = new Date();
      expirationDate.setTime(expirationDate.getTime() + expires * 24 * 60 * 60 * 1000);
    } else {
      // Specific date
      expirationDate = expires;
    }
    cookieString += `; expires=${expirationDate.toUTCString()}`;
  }

  // Add path
  cookieString += `; path=${path}`;

  // Add domain if specified
  if (domain) {
    cookieString += `; domain=${domain}`;
  }

  // Add secure flag
  if (secure) {
    cookieString += '; secure';
  }

  // Add sameSite
  cookieString += `; sameSite=${sameSite}`;

  document.cookie = cookieString;
}

/**
 * Get a cookie value by name
 */
export function getCookie(name: string): string | null {
  if (typeof window === 'undefined') return null;

  const nameEQ = `${encodeURIComponent(name)}=`;
  const cookies = document.cookie.split(';');

  for (let i = 0; i < cookies.length; i++) {
    let cookie = cookies[i];
    while (cookie.charAt(0) === ' ') {
      cookie = cookie.substring(1, cookie.length);
    }
    if (cookie.indexOf(nameEQ) === 0) {
      return decodeURIComponent(cookie.substring(nameEQ.length, cookie.length));
    }
  }

  return null;
}

/**
 * Delete a cookie by name
 */
export function deleteCookie(name: string, options: Omit<CookieOptions, 'expires'> = {}): void {
  if (typeof window === 'undefined') return;

  setCookie(name, '', {
    ...options,
    expires: new Date(0), // Set to past date to delete
  });
}

/**
 * Check if a cookie exists
 */
export function hasCookie(name: string): boolean {
  return getCookie(name) !== null;
}

/**
 * Get all cookies as an object
 */
export function getAllCookies(): Record<string, string> {
  if (typeof window === 'undefined') return {};

  const cookies: Record<string, string> = {};
  const cookieArray = document.cookie.split(';');

  for (let i = 0; i < cookieArray.length; i++) {
    let cookie = cookieArray[i];
    while (cookie.charAt(0) === ' ') {
      cookie = cookie.substring(1, cookie.length);
    }
    const [name, ...valueParts] = cookie.split('=');
    if (name) {
      cookies[decodeURIComponent(name)] = decodeURIComponent(valueParts.join('='));
    }
  }

  return cookies;
}

/**
 * Cookie keys for the application
 */
export const COOKIE_KEYS = {
  REMEMBER_ME: 'blizflow_remember_me',
  REMEMBER_EMAIL: 'blizflow_remember_email',
  COOKIE_CONSENT: 'blizflow_cookie_consent',
  COOKIE_CONSENT_DATE: 'blizflow_cookie_consent_date',
  THEME: 'blizflow_theme',
  LANGUAGE: 'blizflow_language',
  USER_PREFERENCES: 'blizflow_user_preferences',
} as const;

/**
 * Set remember me cookie (30 days)
 */
export function setRememberMeCookie(email: string, remember: boolean): void {
  if (remember) {
    setCookie(COOKIE_KEYS.REMEMBER_ME, 'true', { expires: 30 });
    setCookie(COOKIE_KEYS.REMEMBER_EMAIL, email, { expires: 30 });
  } else {
    deleteCookie(COOKIE_KEYS.REMEMBER_ME);
    deleteCookie(COOKIE_KEYS.REMEMBER_EMAIL);
  }
}

/**
 * Get remembered email from cookie
 */
export function getRememberedEmail(): string | null {
  const rememberMe = getCookie(COOKIE_KEYS.REMEMBER_ME);
  if (rememberMe === 'true') {
    return getCookie(COOKIE_KEYS.REMEMBER_EMAIL);
  }
  return null;
}

/**
 * Check if remember me is enabled
 */
export function isRememberMeEnabled(): boolean {
  return getCookie(COOKIE_KEYS.REMEMBER_ME) === 'true';
}

/**
 * Set cookie consent
 */
export function setCookieConsent(consented: boolean): void {
  if (consented) {
    setCookie(COOKIE_KEYS.COOKIE_CONSENT, 'accepted', { expires: 365 });
    setCookie(COOKIE_KEYS.COOKIE_CONSENT_DATE, new Date().toISOString(), { expires: 365 });
  } else {
    setCookie(COOKIE_KEYS.COOKIE_CONSENT, 'declined', { expires: 365 });
    setCookie(COOKIE_KEYS.COOKIE_CONSENT_DATE, new Date().toISOString(), { expires: 365 });
  }
}

/**
 * Get cookie consent status
 */
export function getCookieConsent(): 'accepted' | 'declined' | null {
  const consent = getCookie(COOKIE_KEYS.COOKIE_CONSENT);
  if (consent === 'accepted' || consent === 'declined') {
    return consent;
  }
  return null;
}

/**
 * Set theme preference
 */
export function setThemeCookie(theme: 'light' | 'dark' | 'system'): void {
  setCookie(COOKIE_KEYS.THEME, theme, { expires: 365 });
}

/**
 * Get theme preference
 */
export function getThemeCookie(): 'light' | 'dark' | 'system' | null {
  const theme = getCookie(COOKIE_KEYS.THEME);
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    return theme;
  }
  return null;
}

/**
 * Set language preference
 */
export function setLanguageCookie(language: string): void {
  setCookie(COOKIE_KEYS.LANGUAGE, language, { expires: 365 });
}

/**
 * Get language preference
 */
export function getLanguageCookie(): string | null {
  return getCookie(COOKIE_KEYS.LANGUAGE);
}

