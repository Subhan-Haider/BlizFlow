import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionService from '@/services/subscriptionService';
import featureManagementService from '@/services/featureManagementService';
import superAdminService from '@/services/superAdminService';

export function useFeatureAccess(feature: string) {
  const { user } = useUser();
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPlan, setCurrentPlan] = useState<string>('free');

  useEffect(() => {
    const checkAccess = async () => {
      if (!user) {
        setHasAccess(false);
        setLoading(false);
        return;
      }

      try {
        // FIRST: Check if user is super admin - super admins have access to ALL features
        const isSuperAdmin = await superAdminService.isSuperAdmin(user.uid);
        if (isSuperAdmin) {
          console.log('[useFeatureAccess] Super admin detected - granting access to all features');
          setHasAccess(true);
          setCurrentPlan('premium'); // Super admins get premium plan access
          setLoading(false);
          return;
        }

        // Then check subscription-based access
        let access = await featureManagementService.hasFeatureAccess(user.uid, feature);
        const plan = await subscriptionService.getCurrentPlan(user.uid);
        
        setHasAccess(access);
        setCurrentPlan(plan);
      } catch (error) {
        console.error('Error checking feature access:', error);
        setHasAccess(false);
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [user, feature]);

  return { hasAccess, loading, currentPlan };
}

