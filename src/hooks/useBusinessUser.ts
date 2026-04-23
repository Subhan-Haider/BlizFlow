import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import roleService, { UserRole } from '@/services/roleService';

export interface BusinessUser {
    user: any | null;
    userId: string | null;
    businessId: string | null;
    role: UserRole | null;
    loading: boolean;
    isOwner: boolean;
    isStaff: boolean;
}

/**
 * Hook to get the current user's business context.
 * For owners, businessId == userId.
 * For staff, businessId == ownerId.
 */
export function useBusinessUser(): BusinessUser {
    const { user, loading: authLoading } = useUser();
    const [businessId, setBusinessId] = useState<string | null>(null);
    const [role, setRole] = useState<UserRole | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchBusinessData() {
            if (!user) {
                setBusinessId(null);
                setRole(null);
                setLoading(false);
                return;
            }

            try {
                const userRole = await roleService.getUserRole(user.uid);
                setRole(userRole);

                if (userRole === 'staff' || userRole === 'customer') {
                    const ownerId = await roleService.getOwnerId(user.uid);
                    setBusinessId(ownerId);
                } else {
                    setBusinessId(user.uid);
                }
            } catch (error) {
                console.error('Error fetching business user data:', error);
            } finally {
                setLoading(false);
            }
        }

        if (!authLoading) {
            fetchBusinessData();
        }
    }, [user, authLoading]);

    return {
        user,
        userId: user?.uid || null,
        businessId,
        role,
        loading: authLoading || loading,
        isOwner: role === 'owner',
        isStaff: role === 'staff',
    };
}
