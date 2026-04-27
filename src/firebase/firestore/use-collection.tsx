'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { collection, onSnapshot, query, orderBy, limit, Query, where } from 'firebase/firestore';
import { db } from '@/firebase';

// Custom hook to memoize Firestore collection references
// This prevents unnecessary re-renders and ensures stable references
export function useMemoFirebase<T>(factory: () => T, deps: React.DependencyList): T {
  return useMemo(factory, deps);
}

interface UseCollectionOptions {
  limitCount?: number;
  enabled?: boolean;
  orderByField?: string;
  orderDirection?: 'asc' | 'desc';
  whereConditions?: { field: string; operator: any; value: any }[];
}

export function useCollection(path: string | null, options: UseCollectionOptions = {}) {
  const { limitCount, enabled = true, orderByField = 'createdAt', orderDirection = 'desc', whereConditions } = options;
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Memoize the collection reference using useMemoFirebase
  // This ensures the reference is stable and doesn't cause unnecessary re-renders
  const collectionRef = useMemoFirebase(() => {
    if (!path || !enabled) return null;
    return collection(db, path);
  }, [path, enabled]);

          // Memoize the query with optional limit and where conditions
          const firestoreQuery = useMemoFirebase(() => {
            if (!collectionRef) return null;
            
            // Always use limit to reduce data transfer (default to 20 if not specified)
            const effectiveLimit = limitCount || 20;
            
            try {
              let q = query(collectionRef as Query);

              // Apply where conditions if provided
              if (whereConditions && whereConditions.length > 0) {
                const wheres = whereConditions.map(w => where(w.field, w.operator, w.value));
                q = query(q, ...wheres);
              }

              // Apply orderBy
              q = query(q, orderBy(orderByField, orderDirection));
              
              // Apply limit
              return query(q, limit(effectiveLimit));
            } catch (err) {
              // If complex query fails (e.g. missing index), use simple query with limit
              return query(collectionRef as Query, limit(effectiveLimit));
            }
          }, [collectionRef, limitCount, orderByField, orderDirection, JSON.stringify(whereConditions)]);

  useEffect(() => {
    if (!firestoreQuery || !enabled) {
      setLoading(false);
      setData([]);
      return;
    }

    // Cleanup previous subscription
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
    }

    setLoading(true);
    setError(null);

    // Use requestIdleCallback for non-critical updates to improve performance
    const updateData = (snapshot: any) => {
      const docs = snapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data()
      }));
      setData(docs);
      setLoading(false);
    };

    const unsubscribe = onSnapshot(
      firestoreQuery,
      (snapshot) => {
        // Batch updates using requestIdleCallback for better performance
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          (window as any).requestIdleCallback(() => updateData(snapshot), { timeout: 100 });
        } else {
          // Fallback: use setTimeout with 0 delay
          setTimeout(() => updateData(snapshot), 0);
        }
      },
      (err: any) => {
        // Suppress expected errors (connection issues, permission denied, missing indexes)
        if (err.code === 'unavailable' || err.code === 'deadline-exceeded') {
          // Connection issues are handled automatically by Firestore offline mode
          setLoading(false);
          return;
        }
        
        // Suppress permission errors - they're expected when user isn't authenticated
        // or doesn't have access to certain collections
        if (err.code === 'permission-denied') {
          // Silently handle permission errors - set empty data
          setData([]);
          setLoading(false);
          // Don't set error for permission denied - it's expected in many cases
          return;
        }
        
        // Suppress missing index errors - these are handled by fetching all and sorting in memory
        if (err.code === 'failed-precondition' && err.message?.includes('index')) {
          // Try to fetch without orderBy
          const simpleQuery = limitCount 
            ? query(collectionRef as Query, limit(limitCount))
            : collectionRef as Query;
          
          // Re-subscribe with simpler query
          const simpleUnsubscribe = onSnapshot(
            simpleQuery,
            (snapshot) => {
              const docs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
              }));
              // Sort in memory by createdAt if it exists
              docs.sort((a: any, b: any) => {
                const aTime = a.createdAt?.toMillis?.() || a.createdAt || 0;
                const bTime = b.createdAt?.toMillis?.() || b.createdAt || 0;
                return bTime - aTime;
              });
              setData(docs);
              setLoading(false);
            },
            (retryErr: any) => {
              // If retry also fails, just set empty data
              if (retryErr.code === 'permission-denied') {
                setData([]);
                setLoading(false);
                return;
              }
              console.error('Firestore retry error:', retryErr);
              setData([]);
              setLoading(false);
            }
          );
          
          unsubscribeRef.current = simpleUnsubscribe;
          return;
        }
        
        // Log and set error for other unexpected errors
        console.error('Firestore error:', err);
        setError(err as Error);
        setLoading(false);
      }
    );

    unsubscribeRef.current = unsubscribe;

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [firestoreQuery, enabled]);

  return { data, loading, error };
}

