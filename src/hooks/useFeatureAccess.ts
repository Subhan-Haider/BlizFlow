import { useUser } from '@/firebase/auth/use-user';
import { useWorkspaceAccount } from '@/firebase/auth/workspace-account';

export function useFeatureAccess(feature: string) {
  const { user, loading } = useUser();
  const account = useWorkspaceAccount();
  return {
    hasAccess: !!user && (feature !== 'admin' || (account.workspaceId === user.uid && account.isSuperAdmin)),
    loading: loading || (feature === 'admin' && account.loading),
  };
}
