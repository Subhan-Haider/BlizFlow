export type UserRole = 'user' | 'customer' | 'super_admin';

type Profile = { role?: unknown; isSuperAdmin?: unknown; ownerId?: unknown };

export function workspaceIdentity(uid: string, profile?: Profile) {
  const isSuperAdmin = profile?.isSuperAdmin === true || profile?.role === 'super_admin';
  const role: UserRole = isSuperAdmin ? 'super_admin' : profile?.role === 'customer' ? 'customer' : 'user';
  // Legacy ownerId identifies a shop only. It never determines the business workspace.
  const storeId = role === 'customer' && typeof profile?.ownerId === 'string' && profile.ownerId
    ? profile.ownerId : null;
  return { role, isSuperAdmin, workspaceId: uid, storeId };
}
