'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import roleService from '@/services/roleService';
import permissionService from '@/services/permissionService';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface FeatureRouteGuardProps {
  children: React.ReactNode;
  requiredFeature: string;
  redirectTo?: string;
}

/**
 * Feature Route Guard Component
 * Protects routes based on feature permissions
 * Staff/employees can only access if owner explicitly granted permission
 */
export function FeatureRouteGuard({ 
  children, 
  requiredFeature,
  redirectTo = '/dashboard'
}: FeatureRouteGuardProps) {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const checkAccess = async () => {
      if (userLoading || !user) {
        setChecking(false);
        return;
      }

      try {
        const userRole = await roleService.getUserRole(user.uid);
        
        // Owners and admins have access to everything
        if (userRole === 'owner' || userRole === 'admin') {
          setHasAccess(true);
          setChecking(false);
          return;
        }

        // For staff/customers, check explicit permissions
        if (userRole === 'staff' || userRole === 'customer') {
          const userPermissions = await permissionService.getUserPermissions(user.uid);
          
          if (!userPermissions) {
            // No permissions set - deny access
            toast.error('You do not have access to this feature');
            router.push(redirectTo);
            return;
          }

          // Check if feature is explicitly denied
          if (userPermissions.deniedPermissions.includes(requiredFeature as any)) {
            toast.error('Access to this feature has been restricted');
            router.push(redirectTo);
            return;
          }

          // Check if feature is explicitly allowed
          if (!userPermissions.permissions.includes(requiredFeature as any)) {
            toast.error('You do not have permission to access this feature');
            router.push(redirectTo);
            return;
          }

          // Has permission
          setHasAccess(true);
        } else {
          // Unknown role - deny access
          router.push(redirectTo);
        }
      } catch (error) {
        console.error('Error checking feature access:', error);
        toast.error('Failed to verify access');
        router.push(redirectTo);
      } finally {
        setChecking(false);
      }
    };

    checkAccess();
  }, [user, userLoading, requiredFeature, router, redirectTo]);

  if (userLoading || checking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    router.push('/sign-in');
    return null;
  }

  if (!hasAccess) {
    return null; // Will redirect
  }

  return <>{children}</>;
}

