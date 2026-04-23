/**
 * Optimized collection hook with pagination, caching, and virtual scrolling
 */

'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { collection, query, orderBy, limit, startAfter, getDocs, Query, DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '@/firebase';

interface UseOptimizedCollectionOptions {
  pageSize?: number;
  enabled?: boolean;
  cacheKey?: string;
  maxCacheAge?: number; // in milliseconds
}

interface CacheEntry {
  data: any[];
  timestamp: number;
  lastDoc?: QueryDocumentSnapshot<DocumentData>;
}

// Simple in-memory cache
const cache = new Map<string, CacheEntry>();

export function useOptimizedCollection(
  path: string | null,
  options: UseOptimizedCollectionOptions = {}
) {
  const { pageSize = 20, enabled = true, cacheKey, maxCacheAge = 5 * 60 * 1000 } = options;
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const lastDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const loadingRef = useRef(false);

  // Memoize collection reference
  const collectionRef = useMemo(() => {
    if (!path || !enabled) return null;
    return collection(db, path);
  }, [path, enabled]);

  // Memoize base query
  const baseQuery = useMemo(() => {
    if (!collectionRef) return null;
    try {
      return query(collectionRef as Query, orderBy('createdAt', 'desc'), limit(pageSize));
    } catch (err) {
      // If orderBy fails, use simple query
      return query(collectionRef as Query, limit(pageSize));
    }
  }, [collectionRef, pageSize]);

  // Load initial data with cache
  const loadInitialData = useCallback(async () => {
    if (!baseQuery || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      // Check cache
      if (cacheKey) {
        const cached = cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < maxCacheAge) {
          setData(cached.data);
          lastDocRef.current = cached.lastDoc || null;
          setLoading(false);
          loadingRef.current = false;
          return;
        }
      }

      const snapshot = await getDocs(baseQuery);
      const docs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      const lastDoc = snapshot.docs[snapshot.docs.length - 1];
      lastDocRef.current = lastDoc || null;
      setHasMore(snapshot.docs.length === pageSize);

      setData(docs);
      setLoading(false);

      // Update cache
      if (cacheKey) {
        cache.set(cacheKey, {
          data: docs,
          timestamp: Date.now(),
          lastDoc: lastDoc || undefined,
        });
      }
    } catch (err: any) {
      console.error('Error loading collection:', err);
      setError(err as Error);
      setData([]);
    } finally {
      loadingRef.current = false;
    }
  }, [baseQuery, cacheKey, maxCacheAge, pageSize]);

  // Load more data (pagination)
  const loadMore = useCallback(async () => {
    if (!collectionRef || !hasMore || loadingRef.current || !lastDocRef.current) return;

    loadingRef.current = true;

    try {
      const nextQuery = query(
        collectionRef as Query,
        orderBy('createdAt', 'desc'),
        startAfter(lastDocRef.current),
        limit(pageSize)
      );

      const snapshot = await getDocs(nextQuery);
      const newDocs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      const lastDoc = snapshot.docs[snapshot.docs.length - 1];
      lastDocRef.current = lastDoc || null;
      setHasMore(snapshot.docs.length === pageSize);

      setData((prev) => [...prev, ...newDocs]);
    } catch (err: any) {
      console.error('Error loading more:', err);
      setError(err as Error);
    } finally {
      loadingRef.current = false;
    }
  }, [collectionRef, hasMore, pageSize]);

  // Refresh data
  const refresh = useCallback(() => {
    if (cacheKey) {
      cache.delete(cacheKey);
    }
    lastDocRef.current = null;
    loadInitialData();
  }, [cacheKey, loadInitialData]);

  useEffect(() => {
    if (enabled && baseQuery) {
      loadInitialData();
    } else {
      setLoading(false);
      setData([]);
    }
  }, [enabled, baseQuery, loadInitialData]);

  return {
    data,
    loading,
    error,
    hasMore,
    loadMore,
    refresh,
  };
}

