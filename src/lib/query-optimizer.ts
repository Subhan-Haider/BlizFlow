/**
 * Firestore query optimizer
 * Implements caching, batching, and request deduplication
 */

import { Query, getDocs, QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';

interface QueryCache {
  [key: string]: {
    data: any[];
    timestamp: number;
    lastDoc?: QueryDocumentSnapshot<DocumentData>;
  };
}

const queryCache: QueryCache = {};
const pendingQueries = new Map<string, Promise<any>>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Generate cache key from query
function getCacheKey(query: Query): string {
  // Use type assertion to access private properties for cache key generation
  const queryAny = query as any;
  const path = queryAny._query?.path?.segments?.join('/') || 'unknown';
  const constraints = queryAny._query?.explicitOrderBy?.map((c: any) => c.field?.path) || [];
  return JSON.stringify({ path, constraints });
}

// Deduplicate concurrent queries
export async function optimizedGetDocs(query: Query, useCache = true): Promise<any> {
  const cacheKey = getCacheKey(query);

  // Check cache
  if (useCache && queryCache[cacheKey]) {
    const cached = queryCache[cacheKey];
    if (Date.now() - cached.timestamp < CACHE_TTL) {
      return {
        docs: cached.data.map((item) => ({
          id: item.id,
          data: () => item.data,
        })),
      };
    }
  }

  // Deduplicate concurrent requests
  if (pendingQueries.has(cacheKey)) {
    return pendingQueries.get(cacheKey)!;
  }

  // Execute query
  const queryPromise = getDocs(query).then((snapshot) => {
    // Cache result
    if (useCache) {
      queryCache[cacheKey] = {
        data: snapshot.docs.map((doc) => ({
          id: doc.id,
          data: doc.data(),
        })),
        timestamp: Date.now(),
        lastDoc: snapshot.docs[snapshot.docs.length - 1],
      };
    }

    pendingQueries.delete(cacheKey);
    return snapshot;
  });

  pendingQueries.set(cacheKey, queryPromise);
  return queryPromise;
}

// Clear cache
export function clearQueryCache(path?: string): void {
  if (path) {
    Object.keys(queryCache).forEach((key) => {
      if (key.includes(path)) {
        delete queryCache[key];
      }
    });
  } else {
    Object.keys(queryCache).forEach((key) => delete queryCache[key]);
  }
}

// Batch multiple queries
export async function batchQueries(queries: Query[]): Promise<any[]> {
  return Promise.all(queries.map((q) => optimizedGetDocs(q)));
}

