'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase';
import type { UserRole } from '@/services/roleService';

const noPermissions: string[] = [];
const emptyAccount = {
  role: null as UserRole | null,
  isSuperAdmin: false,
  ownerId: null as string | null,
  avatar: '',
  permissions: noPermissions,
  deniedPermissions: noPermissions,
  loading: true,
};

export const WorkspaceAccountContext = createContext(emptyAccount);

export function useWorkspaceAccount() {
  return useContext(WorkspaceAccountContext);
}

export function useWorkspaceAccountSnapshot(uid: string | undefined) {
  const [profile, setProfile] = useState<(Pick<typeof emptyAccount, 'role' | 'isSuperAdmin' | 'ownerId' | 'avatar'> & { uid: string }) | null>(null);
  const [access, setAccess] = useState<(Pick<typeof emptyAccount, 'permissions' | 'deniedPermissions'> & { uid: string; ownerId: string }) | null>(null);

  useEffect(() => {
    if (!uid) {
      setProfile(null);
      return;
    }
    return onSnapshot(doc(db, 'users', uid), snapshot => {
      const data = snapshot.data();
      setProfile({
        uid,
        role: data ? data.role || 'owner' : null,
        isSuperAdmin: data?.isSuperAdmin === true || data?.role === 'super_admin',
        ownerId: typeof data?.ownerId === 'string' ? data.ownerId || null : null,
        avatar: typeof data?.avatar === 'string' ? data.avatar.trim() : '',
      });
    }, error => {
      console.error('Could not load workspace account:', error);
      setProfile({ ...emptyAccount, uid });
    });
  }, [uid]);

  const current = uid && profile?.uid === uid ? profile : null;
  const isStaffOrCustomer = current?.role === 'staff' || current?.role === 'customer';
  const ownerId = isStaffOrCustomer ? current?.ownerId ?? null : null;

  useEffect(() => {
    if (!uid || !ownerId) {
      setAccess(null);
      return;
    }
    return onSnapshot(doc(db, 'userPermissions', uid), snapshot => {
      const data = snapshot.data();
      setAccess({
        uid,
        ownerId,
        permissions: Array.isArray(data?.permissions) ? data.permissions : noPermissions,
        deniedPermissions: Array.isArray(data?.deniedPermissions) ? data.deniedPermissions : noPermissions,
      });
    }, error => {
      console.error('Could not load workspace permissions:', error);
      setAccess({ uid, ownerId, permissions: noPermissions, deniedPermissions: noPermissions });
    });
  }, [uid, ownerId]);

  const permissions = access && access.uid === uid && access.ownerId === ownerId ? access : null;
  return {
    role: current?.role ?? null,
    isSuperAdmin: current?.isSuperAdmin ?? false,
    ownerId,
    avatar: current?.avatar ?? '',
    permissions: permissions?.permissions ?? noPermissions,
    deniedPermissions: permissions?.deniedPermissions ?? noPermissions,
    loading: !!uid && (!current || (!!ownerId && !permissions)),
  };
}
