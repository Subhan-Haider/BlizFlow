// AI API Failover Service - Manages multiple API keys and automatic failover

import { doc, getDoc, collection, getDocs, query, where, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface ApiKeyConfig {
  id?: string;
  provider: 'openrouter';
  apiKey: string;
  name: string; // User-friendly name for this key
  enabled: boolean;
  priority: number; // Lower number = higher priority
  usageCount: number;
  lastUsed?: Date;
  lastError?: string;
  errorCount: number;
  maxUsage?: number; // Optional usage limit
  accountId?: string; // Optional account identifier
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiCallResult {
  success: boolean;
  content?: string;
  error?: string;
  apiKeyId?: string;
}

class AIApiFailoverService {
  private cache: Map<string, ApiKeyConfig[]> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Get all API keys for a provider, ordered by priority
   */
  async getApiKeys(provider: string, enabledOnly: boolean = true): Promise<ApiKeyConfig[]> {
    const cacheKey = `${provider}-${enabledOnly}`;
    const now = Date.now();
    
    // Check cache
    if (this.cache.has(cacheKey)) {
      const expiry = this.cacheExpiry.get(cacheKey) || 0;
      if (now < expiry) {
        return this.cache.get(cacheKey)!;
      }
    }

    try {
      const q = query(
        collection(db, 'systemSettings', 'api', 'apiKeys'),
        where('provider', '==', provider)
      );
      const snapshot = await getDocs(q);
      
      let keys: ApiKeyConfig[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        lastUsed: doc.data().lastUsed?.toDate(),
      })) as ApiKeyConfig[];

      // Filter by enabled if requested
      if (enabledOnly) {
        keys = keys.filter(k => k.enabled);
      }

      // Sort by priority (lower number = higher priority)
      keys.sort((a, b) => a.priority - b.priority);

      // Cache the result
      this.cache.set(cacheKey, keys);
      this.cacheExpiry.set(cacheKey, now + this.CACHE_TTL);

      return keys;
    } catch (error: any) {
      // Handle permission errors gracefully - fall back to empty array
      if (error.code === 'permission-denied' || error.code === 'permissions-denied') {
        // Don't log permission errors - they're expected if user doesn't have access
        // The service will fall back to single API key from settings
        return [];
      }
      // Only log non-permission errors
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        console.error(`Error loading API keys for ${provider}:`, error);
      }
      return [];
    }
  }

  /**
   * Get the best available API key for a provider
   */
  async getBestApiKey(provider: string): Promise<ApiKeyConfig | null> {
    const keys = await this.getApiKeys(provider, true);
    
    if (keys.length === 0) {
      return null;
    }

    // Filter out keys that have hit their usage limit
    const availableKeys = keys.filter(key => {
      if (key.maxUsage && key.usageCount >= key.maxUsage) {
        return false; // Hit usage limit
      }
      if (key.errorCount > 5) {
        return false; // Too many errors
      }
      return true;
    });

    if (availableKeys.length === 0) {
      // If all keys hit limits, return the first one anyway (might be temporary)
      return keys[0];
    }

    // Return the highest priority available key
    return availableKeys[0];
  }

  /**
   * Record API key usage
   */
  async recordUsage(apiKeyId: string, success: boolean, error?: string): Promise<void> {
    try {
      const keyRef = doc(db, 'systemSettings', 'api', 'apiKeys', apiKeyId);
      const updateData: any = {
        lastUsed: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (success) {
        updateData.usageCount = (await this.getCurrentUsageCount(apiKeyId)) + 1;
        updateData.errorCount = 0; // Reset error count on success
        updateData.lastError = null;
      } else {
        updateData.errorCount = (await this.getCurrentErrorCount(apiKeyId)) + 1;
        if (error) {
          updateData.lastError = error;
        }
      }

      await updateDoc(keyRef, updateData);

      // Clear cache to force refresh
      this.clearCache();
    } catch (error) {
      console.error('Error recording API usage:', error);
    }
  }

  /**
   * Get current usage count for an API key
   */
  private async getCurrentUsageCount(apiKeyId: string): Promise<number> {
    try {
      const keyRef = doc(db, 'systemSettings', 'api', 'apiKeys', apiKeyId);
      const keyDoc = await getDoc(keyRef);
      if (keyDoc.exists()) {
        return keyDoc.data().usageCount || 0;
      }
    } catch (error) {
      console.error('Error getting usage count:', error);
    }
    return 0;
  }

  /**
   * Get current error count for an API key
   */
  private async getCurrentErrorCount(apiKeyId: string): Promise<number> {
    try {
      const keyRef = doc(db, 'systemSettings', 'api', 'apiKeys', apiKeyId);
      const keyDoc = await getDoc(keyRef);
      if (keyDoc.exists()) {
        return keyDoc.data().errorCount || 0;
      }
    } catch (error) {
      console.error('Error getting error count:', error);
    }
    return 0;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
  }

  /**
   * Call API with automatic failover (within same provider)
   */
  async callWithFailover<T>(
    provider: string,
    callFn: (apiKey: string, apiKeyId: string) => Promise<T>,
    maxRetries: number = 3
  ): Promise<ApiCallResult> {
    const keys = await this.getApiKeys(provider, true);
    
    if (keys.length === 0) {
      return {
        success: false,
        error: `No API keys available for ${provider}`,
      };
    }

    // Try each key in priority order
    for (let attempt = 0; attempt < Math.min(keys.length, maxRetries); attempt++) {
      const key = keys[attempt];
      
      // Skip keys that have hit limits
      if (key.maxUsage && key.usageCount >= key.maxUsage) {
        continue;
      }
      if (key.errorCount > 5) {
        continue;
      }

      try {
        const result = await callFn(key.apiKey, key.id!);
        await this.recordUsage(key.id!, true);
        
        return {
          success: true,
          content: result as any,
          apiKeyId: key.id,
        };
      } catch (error: any) {
        const errorMessage = error.message || 'Unknown error';
        const isQuotaError = error.isQuotaError || error.isRateLimitError || 
                             errorMessage.includes('QUOTA_EXCEEDED') ||
                             errorMessage.includes('RATE_LIMIT') ||
                             errorMessage.toLowerCase().includes('quota') || 
                             errorMessage.toLowerCase().includes('rate limit') || 
                             errorMessage.toLowerCase().includes('limit exceeded') ||
                             errorMessage.includes('429') ||
                             errorMessage.toLowerCase().includes('exceeded your current quota');
        
        console.warn(`[AiApiFailover] API key ${key.name} (${key.id}) failed:`, errorMessage);
        
        await this.recordUsage(key.id!, false, errorMessage);

        // If it's a rate limit or quota error, try next key or provider
        if (isQuotaError) {
          console.warn(`[AiApiFailover] Quota/rate limit exceeded for key ${key.name}. Trying next key or provider...`);
          continue; // Try next key
        }

        // If it's an auth error, skip this key
        const isAuthError = errorMessage.includes('401') || 
            errorMessage.includes('403') || 
            errorMessage === 'OPENROUTER_AUTH_FAILED' ||
            errorMessage.toLowerCase().includes('unauthorized') ||
            errorMessage.toLowerCase().includes('forbidden') ||
            errorMessage.toLowerCase().includes('invalid api key') ||
            errorMessage.toLowerCase().includes('authentication failed') ||
            (error as any)?.isAuthError === true;
            
        if (isAuthError) {
          console.warn(`[AiApiFailover] Authentication error for key ${key.name}. Trying next key...`);
          continue; // Try next key
        }

        // For other errors, also try next key
        console.warn(`[AiApiFailover] Other error for key ${key.name}. Trying next key...`);
        continue;
      }
    }

    // All keys failed
    return {
      success: false,
      error: `All API keys for ${provider} failed or are unavailable`,
    };
  }

  /**
   * Call API with automatic cross-provider failover
   * Tries multiple providers in order until one succeeds
   */
  async callWithProviderFailover<T>(
    providers: Array<{ provider: 'openrouter'; callFn: (apiKey: string, apiKeyId: string) => Promise<T> }>
  ): Promise<ApiCallResult> {
    // Try each provider in order
    for (const { provider, callFn } of providers) {
      console.log(`[AIApiFailover] Trying provider: ${provider}`);
      
      const result = await this.callWithFailover(provider, callFn);
      
      if (result.success) {
        console.log(`[AIApiFailover] Success with provider: ${provider}`);
        return result;
      }
      
      console.warn(`[AIApiFailover] Provider ${provider} failed: ${result.error}`);
    }

    // All providers failed
    return {
      success: false,
      error: `All AI providers failed. Tried: ${providers.map(p => p.provider).join(', ')}`,
    };
  }
}

export default new AIApiFailoverService();

