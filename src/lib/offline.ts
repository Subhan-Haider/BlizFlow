/**
 * Offline support and local data caching
 */

const CACHE_NAME = 'blizflow-cache-v1';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

class OfflineCache {
  private cache: Map<string, CacheEntry<any>> = new Map();

  /**
   * Store data in cache
   */
  set<T>(key: string, data: T, ttl?: number): void {
    const now = Date.now();
    const expiresAt = now + (ttl || CACHE_DURATION);

    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt,
    });

    // Persist to localStorage
    try {
      localStorage.setItem(`cache_${key}`, JSON.stringify({
        data,
        timestamp: now,
        expiresAt,
      }));
    } catch (error) {
      console.warn('Failed to persist cache to localStorage:', error);
    }
  }

  /**
   * Get data from cache
   */
  get<T>(key: string): T | null {
    // Check memory cache first
    const entry = this.cache.get(key);
    if (entry) {
      if (Date.now() < entry.expiresAt) {
        return entry.data as T;
      } else {
        this.cache.delete(key);
      }
    }

    // Check localStorage
    try {
      const stored = localStorage.getItem(`cache_${key}`);
      if (stored) {
        const entry: CacheEntry<T> = JSON.parse(stored);
        if (Date.now() < entry.expiresAt) {
          // Restore to memory cache
          this.cache.set(key, entry);
          return entry.data;
        } else {
          localStorage.removeItem(`cache_${key}`);
        }
      }
    } catch (error) {
      console.warn('Failed to read cache from localStorage:', error);
    }

    return null;
  }

  /**
   * Remove data from cache
   */
  remove(key: string): void {
    this.cache.delete(key);
    try {
      localStorage.removeItem(`cache_${key}`);
    } catch (error) {
      console.warn('Failed to remove cache from localStorage:', error);
    }
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.warn('Failed to clear cache from localStorage:', error);
    }
  }

  /**
   * Check if online
   */
  isOnline(): boolean {
    return typeof navigator !== 'undefined' && navigator.onLine;
  }

  /**
   * Setup online/offline listeners
   */
  setupListeners(onOnline?: () => void, onOffline?: () => void): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', () => {
      console.log('Connection restored');
      onOnline?.();
    });

    window.addEventListener('offline', () => {
      console.log('Connection lost');
      onOffline?.();
    });
  }
}

export const offlineCache = new OfflineCache();

/**
 * Cache Firebase data for offline access
 */
export const cacheFirebaseData = <T>(collection: string, data: T): void => {
  offlineCache.set(`firebase_${collection}`, data);
};

/**
 * Get cached Firebase data
 */
export const getCachedFirebaseData = <T>(collection: string): T | null => {
  return offlineCache.get<T>(`firebase_${collection}`);
};

/**
 * Service Worker registration for offline support
 */
export const registerServiceWorker = async (): Promise<void> => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
    console.log('Service Worker registered:', registration);
  } catch (error) {
    console.warn('Service Worker registration failed:', error);
  }
};

