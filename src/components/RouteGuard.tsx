'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import roleService from '@/services/roleService';
import superAdminService from '@/services/superAdminService';
import { Loader2 } from 'lucide-react';

interface RouteGuardProps {
  children: React.ReactNode;
  allowedRoles?: ('owner' | 'staff' | 'customer' | 'admin')[];
  restrictedPaths?: string[];
  redirectTo?: string;
}

/**
 * Route Guard Component
 * Prevents staff/employees from accessing restricted pages by URL manipulation
 */
export function RouteGuard({
  children,
  allowedRoles = ['owner', 'admin'],
  restrictedPaths = ['/settings'],
  redirectTo = '/dashboard'
}: RouteGuardProps) {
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

        // Check if user is super admin - they have access to everything
        const isSuperAdmin = await superAdminService.isSuperAdmin(user.uid);
        if (isSuperAdmin) {
          setHasAccess(true);
          setChecking(false);
          return;
        }

        // Check if current path is restricted
        const isRestricted = restrictedPaths.some(path =>
          pathname.startsWith(path)
        );

        // If path is restricted and user is not in allowed roles, deny access
        if (isRestricted && userRole && !allowedRoles.includes(userRole as any)) {
          setHasAccess(false);
          // Redirect to dashboard or specified redirect path
          router.push(redirectTo);
          return;
        }

        // Allow access
        setHasAccess(true);
      } catch (error) {
        console.error('Error checking route access:', error);
        setHasAccess(false);
        router.push(redirectTo);
      } finally {
        setChecking(false);
      }
    };

    checkAccess();
  }, [user, userLoading, pathname, router, allowedRoles, restrictedPaths, redirectTo]);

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

