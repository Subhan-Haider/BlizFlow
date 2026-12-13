import { useEffect, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import featureManagementService from '@/services/featureManagementService';

export function useFeatureAccess(feature: string) {
  const { user, loading: userLoading } = useUser();
  const uid = user?.uid;
  const [checked, setChecked] = useState<{ uid: string; feature: string; allowed: boolean } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    featureManagementService.hasFeatureAccess(uid, feature).then((allowed) => {
      if (active) setChecked({ uid, feature, allowed });
    });
    return () => { active = false; };
  }, [uid, feature]);

  const current = checked?.uid === uid && checked?.feature === feature;
  return { hasAccess: current && checked.allowed, loading: userLoading || (!!uid && !current) };
}
