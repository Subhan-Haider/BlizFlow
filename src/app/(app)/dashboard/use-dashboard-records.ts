import { useEffect, useState } from 'react';
import { collection, onSnapshot, type DocumentData } from 'firebase/firestore';
import { db } from '@/firebase';

type RecordsState = {
  path: string;
  data: DocumentData[];
  cached: boolean;
  failed: boolean;
};

const empty: DocumentData[] = [];

export function useDashboardRecords(path: string | null) {
  const [state, setState] = useState<RecordsState>();

  useEffect(() => {
    setState(undefined);
    if (!path) return;

    // Ordering by createdAt would exclude older records without that field.
    let data: DocumentData[] | undefined;
    return onSnapshot(collection(db, path), { includeMetadataChanges: true }, snapshot => {
      // A cache-to-server confirmation alone should not recompute dashboard totals.
      if (!data || snapshot.docChanges().length > 0) {
        data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      }
      setState({ path, data, cached: snapshot.metadata.fromCache, failed: false });
    }, () => setState({ path, data: empty, cached: false, failed: true }));
  }, [path]);

  const current = state?.path === path ? state : undefined;
  return {
    data: current?.data ?? empty,
    loading: !current,
    cached: current?.cached,
    failed: current?.failed,
  };
}
