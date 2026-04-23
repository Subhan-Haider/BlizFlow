import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import subscriptionService, { SubscriptionPlan } from './subscriptionService';
import freeSubscriptionService from './freeSubscriptionService';
import subscriptionLimitsService from './subscriptionLimitsService';

export type UserRole = 'owner' | 'staff' | 'customer' | 'admin' | 'super_admin';

export interface UserRoleData {
  userId: string;
  role: UserRole;
  ownerId?: string; // For staff/customers, the owner's userId
  invitedBy?: string;
  invitedAt?: any;
  createdAt: any;
  updatedAt: any;
}

class RoleService {
  /**
   * Get user role
   */
  async getUserRole(userId: string): Promise<UserRole | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return data.role || 'owner'; // Default to owner if no role set
      }
      return null;
    } catch (error) {
      console.error('Error getting user role:', error);
      return null;
    }
  }

  /**
   * Set user role
   */
  async setUserRole(userId: string, role: UserRole, ownerId?: string, permissions?: string[]): Promise<boolean> {
    try {
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);

      const updateData: any = {
        role,
        ownerId: ownerId || null,
        updatedAt: Timestamp.now(),
      };

      // Store permissions for staff
      if (role === 'staff' && permissions && Array.isArray(permissions)) {
        updateData.staffPermissions = permissions;
      }

      if (userDoc.exists()) {
        // Document exists - update it
        await updateDoc(userRef, updateData);
      } else {
        // Document doesn't exist - create it with setDoc
        await setDoc(userRef, {
          ...updateData,
          createdAt: Timestamp.now(),
        }, { merge: true });
      }
      return true;
    } catch (error) {
      console.error('Error setting user role:', error);
      return false;
    }
  }

  /**
   * Get staff permissions
   */
  async getStaffPermissions(userId: string): Promise<string[]> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return data.permissions || data.staffPermissions || [];
      }
      return [];
    } catch (error) {
      console.error('Error getting staff permissions:', error);
      return [];
    }
  }

  /**
   * Update staff permissions
   */
  async updateStaffPermissions(staffUserId: string, permissions: string[]): Promise<{ success: boolean; error?: string }> {
    try {
      const userRef = doc(db, 'users', staffUserId);
      const userDoc = await getDoc(userRef);

      if (!userDoc.exists()) {
        return { success: false, error: 'Staff user not found' };
      }

      const userData = userDoc.data();
      if (userData.role !== 'staff') {
        return { success: false, error: 'User is not a staff member' };
      }

      // Update permissions
      await updateDoc(userRef, {
        permissions,
        staffPermissions: permissions, // Keep both for backwards compatibility
        updatedAt: new Date().toISOString(),
      });

      // Permissions updated successfully

      return { success: true };
    } catch (error: any) {
      console.error('Error updating staff permissions:', error);
      return { success: false, error: error.message || 'Failed to update permissions' };
    }
  }



  /**
   * Check if user is owner
   */
  async isOwner(userId: string): Promise<boolean> {
    const role = await this.getUserRole(userId);
    return role === 'owner';
  }

  /**
   * Check if user is staff
   */
  async isStaff(userId: string): Promise<boolean> {
    const role = await this.getUserRole(userId);
    return role === 'staff';
  }

  /**
   * Check if user is customer
   */
  async isCustomer(userId: string): Promise<boolean> {
    const role = await this.getUserRole(userId);
    return role === 'customer';
  }

  /**
   * Get owner ID for staff/customer
   */
  async getOwnerId(userId: string): Promise<string | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return data.ownerId || null;
      }
      return null;
    } catch (error) {
      console.error('Error getting owner ID:', error);
      return null;
    }
  }

  /**
   * Get staff user from employee record
   * Since employeeId = staffUserId, we can get the staff user directly
   */
  async getStaffFromEmployee(ownerId: string, employeeId: string): Promise<any | null> {
    try {
      // employeeId IS the staff user ID
      const staff = await this.getStaff(ownerId);
      return staff.find(s => (s.id || s.userId) === employeeId) || null;
    } catch (error) {
      console.error('Error getting staff from employee:', error);
      return null;
    }
  }

  /**
   * Get all staff for an owner
   */
  async getStaff(ownerId: string): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'users'),
        where('role', '==', 'staff'),
        where('ownerId', '==', ownerId)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting staff:', error);
      return [];
    }
  }

  /**
   * Get all customers for an owner
   */
  async getCustomers(ownerId: string): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'users'),
        where('role', '==', 'customer'),
        where('ownerId', '==', ownerId)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting customers:', error);
      return [];
    }
  }

  /**
   * Check staff limit based on subscription plan
   */
  async canAddStaff(ownerId: string): Promise<{ canAdd: boolean; currentCount: number; maxCount: number; plan: SubscriptionPlan }> {
    try {
      const staff = await this.getStaff(ownerId);
      const currentCount = staff.length;

      // Get owner's subscription plan
      const subscription = await subscriptionService.getUserSubscription(ownerId);
      const plan: SubscriptionPlan = subscription?.plan || 'free';

      // Define staff limits based on plan
      let maxCount = 0;

      // Check if user is on free plan and free subscription is enabled
      if (plan === 'free') {
        const freeEnabled = await freeSubscriptionService.isEnabled();
        if (freeEnabled) {
          const freeSettings = await freeSubscriptionService.getSettings();
          // If staff feature is enabled in free subscription, use that limit
          if (freeSettings.features.staff.enabled) {
            maxCount = freeSettings.features.staff.limit === -1 ? 999999 : freeSettings.features.staff.limit;
          } else {
            maxCount = 0; // Staff feature disabled in free plan
          }
        } else {
          maxCount = 0; // Free subscription not enabled, no staff allowed
        }
      } else {
        // For paid plans, use configurable limits from admin settings
        try {
          const planLimits = await subscriptionLimitsService.getStaffLimit(plan);
          maxCount = planLimits === -1 ? 999999 : planLimits;
        } catch (error) {
          console.error('Error getting subscription limits, using defaults:', error);
          // Fallback to default limits if service fails
          switch (plan) {
            case 'basic':
              maxCount = 1;
              break;
            case 'standard':
              maxCount = 2;
              break;
            case 'premium':
              maxCount = 5;
              break;
            default:
              maxCount = 0;
          }
        }
      }

      return {
        canAdd: currentCount < maxCount,
        currentCount,
        maxCount,
        plan,
      };
    } catch (error) {
      console.error('Error checking staff limit:', error);
      return { canAdd: false, currentCount: 0, maxCount: 0, plan: 'free' };
    }
  }

  /**
   * Remove staff member from owner
   */
  async removeStaff(ownerId: string, staffUserId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Verify the staff member belongs to this owner
      const staffUserDoc = await getDoc(doc(db, 'users', staffUserId));
      if (!staffUserDoc.exists()) {
        return { success: false, error: 'Staff member not found' };
      }

      const staffData = staffUserDoc.data();
      if (staffData.role !== 'staff' || staffData.ownerId !== ownerId) {
        return { success: false, error: 'This user is not a staff member of your organization' };
      }

      // Remove the ownerId and reset role (or keep as staff but remove ownerId)
      // Option 1: Remove ownerId but keep role as staff (allows them to be reassigned)
      // Option 2: Change role to something else
      // We'll remove ownerId and clear staff permissions
      await updateDoc(doc(db, 'users', staffUserId), {
        ownerId: null,
        staffPermissions: [],
        updatedAt: Timestamp.now(),
      });

      // Send notification to owner about staff removal
      try {
        const pushNotificationService = (await import('./pushNotificationService')).default;
        const staffName = staffData.name || staffData.displayName || staffData.email || 'Staff member';

        await pushNotificationService.sendNotification({
          userId: ownerId,
          title: '👤 Staff Member Removed',
          body: `${staffName} has been removed from your staff`,
          icon: '/icons/icon-192x192.png',
          url: `/business`,
          tag: 'staff_removed',
          type: 'system',
          requireInteraction: false,
        });
      } catch (notificationError) {
        console.error('Failed to send staff removal notification:', notificationError);
        // Don't fail if notification fails
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error removing staff member:', error);
      return { success: false, error: error.message || 'Failed to remove staff member' };
    }
  }

  /**
   * Remove customer from owner
   */
  async removeCustomer(ownerId: string, customerUserId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Verify the customer belongs to this owner
      const customerDoc = await getDoc(doc(db, 'users', customerUserId));
      if (!customerDoc.exists()) {
        return { success: false, error: 'Customer not found' };
      }

      const customerData = customerDoc.data();
      if (customerData.role !== 'customer' || customerData.ownerId !== ownerId) {
        return { success: false, error: 'This user is not a customer of your organization' };
      }

      // Remove the ownerId
      await updateDoc(doc(db, 'users', customerUserId), {
        ownerId: null,
        updatedAt: Timestamp.now(),
      });

      // Send notification to owner about customer removal
      try {
        const pushNotificationService = (await import('./pushNotificationService')).default;
        const customerName = customerData.name || customerData.displayName || customerData.email || 'Customer';

        await pushNotificationService.sendNotification({
          userId: ownerId,
          title: '👤 Customer Removed',
          body: `${customerName} has been removed from your customers`,
          icon: '/icons/icon-192x192.png',
          url: `/business`,
          tag: 'customer_removed',
          type: 'system',
          requireInteraction: false,
        });
      } catch (notificationError) {
        console.error('Failed to send customer removal notification:', notificationError);
        // Don't fail if notification fails
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error removing customer:', error);
      return { success: false, error: error.message || 'Failed to remove customer' };
    }
  }
}

export default new RoleService();
