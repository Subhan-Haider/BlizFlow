'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, AlertTriangle, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import permissionService, { Permission } from '@/services/permissionService';
import roleService from '@/services/roleService';
import superAdminService from '@/services/superAdminService';

interface PermissionGuardProps {
  permission: Permission;
  feature: string;
  featureName: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showFallback?: boolean;
}

export function PermissionGuard({
  permission,
  feature,
  featureName,
  children,
  fallback,
  showFallback = true
}: PermissionGuardProps) {
  const { user } = useUser();
  const router = useRouter();
  const [hasPermission, setHasPermission] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState<string | null>(null);
  const [isStaffOrCustomer, setIsStaffOrCustomer] = useState(false);

  useEffect(() => {
    const checkPermission = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        // Check if user is super admin first
        const superAdmin = await superAdminService.isSuperAdmin(user.uid);
        if (superAdmin) {
          setIsSuperAdmin(true);
          setHasPermission(true);
          setLoading(false);
          return;
        }

        // Get user role
        const currentUserRole = await roleService.getUserRole(user.uid);
        setUserRole(currentUserRole);

        // Owners and admins have all permissions
        if (currentUserRole === 'owner' || currentUserRole === 'admin') {
          setHasPermission(true);
          setLoading(false);
          return;
        }

        // Check specific permission for staff/customers
        const userPermissions = await permissionService.getUserPermissions(user.uid);
        if (userPermissions && userPermissions.permissions.includes(permission)) {
          setHasPermission(true);
        } else {
          setHasPermission(false);
        }
      } catch (error) {
        console.error('Error checking permission:', error);
        setHasPermission(false);
      } finally {
        setLoading(false);
      }
    };

    checkPermission();
  }, [user, permission]);

  // Check super admin status and user role
  useEffect(() => {
    const checkUserInfo = async () => {
      if (!user) {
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
      }
    };
    checkUserInfo();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (isSuperAdmin || hasPermission) {
    return <>{children}</>;
  }

  if (!showFallback) {
    return null;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  // Default permission denied UI
  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center">
            <Lock className="h-5 w-5 text-orange-600" />
          </div>
          <div>
            <CardTitle className="text-lg">Access Restricted</CardTitle>
            <CardDescription>
              You don't have permission to access <strong>"{featureName}"</strong>.
              {isStaffOrCustomer ? (
                <>
                  {' '}This feature is not enabled for your account. Contact {ownerName ? `${ownerName}` : 'your employer'} to grant you access.
                </>
              ) : (
                <> Contact your administrator to request access.</>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {isStaffOrCustomer && feature === 'employee_portal_overview' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Employee Portal Access:</strong> If you're trying to access the Employee Portal,
                make sure your employer has granted you the "Employee Portal" permission in Settings → Permissions.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => router.push('/settings/permissions')}
              className="flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              View My Permissions
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push(isStaffOrCustomer ? '/employee-portal' : '/dashboard')}
            >
              Back to {isStaffOrCustomer ? 'Portal' : 'Dashboard'}
            </Button>
          </div>

          {isStaffOrCustomer && (
            <p className="text-xs text-gray-500">
              💡 <strong>Need help?</strong> Ask your employer to go to Settings → Permissions and enable "{featureName}" for your account.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
