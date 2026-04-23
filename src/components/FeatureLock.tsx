'use client';

import { useState, useEffect } from 'react';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, ArrowUp, Package } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import subscriptionService from '@/services/subscriptionService';
import { SUBSCRIPTION_PLANS } from '@/services/subscriptionService';
import superAdminService from '@/services/superAdminService';
import { useUser } from '@/firebase/auth/use-user';



interface FeatureLockProps {
  feature: string;
  featureName: string;
  children: React.ReactNode;
  requiredPlan?: 'basic' | 'standard' | 'premium';
}

export function FeatureLock({ feature, featureName, children, requiredPlan }: FeatureLockProps) {
  const { hasAccess, loading, currentPlan } = useFeatureAccess(feature);
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const [plans, setPlans] = useState<any[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checkingSuperAdmin, setCheckingSuperAdmin] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState<string | null>(null);
  const [isStaffOrCustomer, setIsStaffOrCustomer] = useState(false);
  
  // Don't show feature lock card on subscription page - user is already there to upgrade
  const isSubscriptionPage = pathname === '/subscription';

  // Check super admin status and user role
  useEffect(() => {
    const checkUserInfo = async () => {
      if (!user) {
        setCheckingSuperAdmin(false);
        return;
      }
      try {
        const isSuper = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isSuper);
        
        // Check if user is staff or customer
        const roleService = (await import('@/services/roleService')).default;
        const role = await roleService.getUserRole(user.uid);
        setUserRole(role);
        
        if (role === 'staff' || role === 'customer') {
          setIsStaffOrCustomer(true);
          // Try to get owner name
          try {
            const ownerId = await roleService.getOwnerId(user.uid);
            if (ownerId) {
              const { doc, getDoc } = await import('firebase/firestore');
              const { db } = await import('@/firebase');
              const ownerDoc = await getDoc(doc(db, 'users', ownerId));
              if (ownerDoc.exists()) {
                const ownerData = ownerDoc.data();
                setOwnerName(ownerData.name || ownerData.companyName || ownerData.email || null);
              }
            }
          } catch (error) {
            console.error('Error loading owner info:', error);
          }
        }
      } catch (error) {
        console.error('Error checking user info:', error);
        setIsSuperAdmin(false);
      } finally {
        setCheckingSuperAdmin(false);
      }
    };
    checkUserInfo();
  }, [user]);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const allPlans = await subscriptionService.getAllPlans();
        setPlans(allPlans);
      } catch (error) {
        console.error('Error loading plans:', error);
        // Fallback to default plans from constant
        setPlans(Object.values(SUBSCRIPTION_PLANS));
      } finally {
        setPlansLoading(false);
      }
    };
    loadPlans();
  }, []);



  if (loading || plansLoading || checkingSuperAdmin) {
    return (
      <div className="flex items-center justify-center p-8">
        <p>Loading...</p>
      </div>
    );
  }

  // Super admins have access to all features - bypass lock screen
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  if (!hasAccess) {
    // Don't show feature lock card on subscription page - user is already there to upgrade
    if (isSubscriptionPage) {
      return null; // Hide the lock card on subscription page
    }
    
    const currentPlanDetails = plans.find(p => p.id === currentPlan);
    const requiredPlanDetails = requiredPlan ? plans.find(p => p.id === requiredPlan) : plans.find(p => p.id === 'basic');


    // Default plan-based lock message
    return (
      <div className="container mx-auto py-8 px-4">
        <Card className="max-w-2xl mx-auto border-2 border-orange-200">
          <CardHeader className="text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 flex items-center justify-center">
                <Lock className="h-8 w-8 text-orange-600" />
              </div>
              <div>
                <CardTitle className="text-2xl">Feature Locked</CardTitle>
                <CardDescription className="text-base mt-2">
                  <strong>{featureName}</strong> is not available in {isStaffOrCustomer ? 'your employer\'s' : 'your'} current plan
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg p-6 border border-orange-200">
              {isStaffOrCustomer && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> As a {userRole === 'staff' ? 'staff member' : 'customer'}, you're using {ownerName ? `${ownerName}'s` : 'your employer\'s'} plan. 
                    {ownerName ? ` Contact ${ownerName}` : ' Contact your employer'} to upgrade the plan.
                  </p>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                    {isStaffOrCustomer ? 'Employer\'s Current Plan' : 'Your Current Plan'}
                  </p>
                  <p className="text-lg font-bold text-gray-900">{currentPlanDetails?.name || 'Free'}</p>
                  {currentPlanDetails && (
                    <p className="text-sm text-gray-600 mt-1">
                      ${currentPlanDetails.monthlyPrice}/month
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Required Plan</p>
                  <p className="text-lg font-bold text-blue-600">{requiredPlanDetails?.name || 'Basic'}</p>
                  {requiredPlanDetails && (
                    <p className="text-sm text-gray-600 mt-1">
                      ${requiredPlanDetails.monthlyPrice}/month
                    </p>
                  )}
                </div>
              </div>
            </div>

            {requiredPlanDetails && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <p className="text-sm font-semibold text-blue-900 mb-2">What you'll get with {requiredPlanDetails.name}:</p>
                <ul className="space-y-1">
                  {requiredPlanDetails.features.slice(0, 5).map((feature: string, index: number) => (
                    <li key={index} className="text-sm text-blue-800 flex items-start gap-2">
                      <span className="text-blue-600 mt-0.5">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              {isStaffOrCustomer ? (
                <Button
                  onClick={() => router.push('/dashboard')}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-6 text-lg"
                  size="lg"
                >
                  <div className="icon-with-text">
                    <ArrowUp className="h-5 w-5" />
                    <span>Contact {ownerName || 'Employer'} to Upgrade</span>
                  </div>
                </Button>
              ) : (
                <Button
                  onClick={() => router.push('/subscription')}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-6 text-lg"
                  size="lg"
                >
                  <div className="icon-with-text">
                    <ArrowUp className="h-5 w-5" />
                    <span>Upgrade to {requiredPlanDetails?.name || 'Basic'} Plan</span>
                  </div>
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard')}
                className="py-6 text-lg"
                size="lg"
              >
                Back to Dashboard
              </Button>
            </div>

            <p className="text-xs text-center text-gray-500">
              Upgrade now to unlock {featureName} and many more features!
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

export default FeatureLock;