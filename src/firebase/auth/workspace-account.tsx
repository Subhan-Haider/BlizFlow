'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase';
import { workspaceIdentity } from '@/services/roleService';

const emptyAccount = { ...workspaceIdentity(''), avatar: '', loading: true };
export const WorkspaceAccountContext = createContext(emptyAccount);

export function useWorkspaceAccount() {
  return useContext(WorkspaceAccountContext);
}

export function useWorkspaceAccountSnapshot(uid: string | undefined) {
  const [account, setAccount] = useState(emptyAccount);
  useEffect(() => {
    if (!uid) {
      setAccount(emptyAccount);
      return;
    }
    return onSnapshot(doc(db, 'users', uid), snapshot => {
      const data = snapshot.data();
      setAccount({
        ...workspaceIdentity(uid, data),
        avatar: typeof data?.avatar === 'string' ? data.avatar.trim() : '',
        loading: false,
      });
    }, error => {
      console.error('Could not load workspace account:', error);
      setAccount({ ...workspaceIdentity(uid), avatar: '', loading: false });
    });
  }, [uid]);

  return account.workspaceId === uid ? account : { ...emptyAccount, loading: !!uid };
}
