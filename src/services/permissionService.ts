import { doc, getDoc, updateDoc, collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type Permission =
  // Core Features
  | 'dashboard' | 'invoices' | 'clients' | 'reports'
  // Business Features
  | 'expenses' | 'inventory' | 'pos' | 'orders' | 'crm' | 'email_marketing' | 'budgeting' | 'sales_forecasting'

  // Productivity
  | 'tasks' | 'notes' | 'calendar' | 'time_tracking' | 'projects' | 'file_manager' | 'documents' | 'workflows'
  // Document & Scanning
  | 'document_scanner' | 'receipt_scanner'
  // Integrations & Add-ons
  | 'white_label'
  // System (Limited access for staff)
  | 'settings' | 'billing' | 'profile';

export interface UserPermissions {
  userId: string;
  ownerId: string;
  role: 'staff' | 'customer';
  permissions: Permission[];
  deniedPermissions: Permission[]; // Explicitly denied permissions
  createdAt: any;
  updatedAt: any;
}

class PermissionService {
  /**
   * Get all available permissions
   */
  getAllAvailablePermissions(): { category: string; permissions: { value: Permission; label: string; description: string }[] }[] {
    return [
      {
        category: 'Core Features',
        permissions: [
          { value: 'dashboard', label: 'Dashboard', description: 'View dashboard and analytics' },
          { value: 'invoices', label: 'Invoices', description: 'Create, view, and manage invoices' },
          { value: 'clients', label: 'Clients', description: 'Manage client information' },
          { value: 'reports', label: 'Reports & Analytics', description: 'View reports and analytics' },
        ],
      },
      {
        category: 'Business Features',
        permissions: [
          { value: 'expenses', label: 'Expense Tracking', description: 'Track and manage expenses' },
          { value: 'inventory', label: 'Inventory', description: 'Manage inventory and products' },
          { value: 'pos', label: 'Point of Sale', description: 'Process sales and transactions' },
          { value: 'orders', label: 'Orders', description: 'View and manage orders' },
          { value: 'crm', label: 'CRM', description: 'Customer relationship management' },
          { value: 'email_marketing', label: 'Email Marketing', description: 'Send marketing emails' },
          { value: 'budgeting', label: 'Budgeting', description: 'Track budgets and financial planning' },
          { value: 'sales_forecasting', label: 'Sales Forecasting', description: 'View sales forecasts and predictions' },
        ],
      },

      {
        category: 'Productivity',
        permissions: [
          { value: 'tasks', label: 'Tasks', description: 'Create and manage tasks' },
          { value: 'notes', label: 'Notes', description: 'Take and manage notes' },
          { value: 'calendar', label: 'Calendar', description: 'View and manage calendar events' },
          { value: 'time_tracking', label: 'Time Tracking', description: 'Track time spent on tasks' },
          { value: 'projects', label: 'Projects', description: 'Manage projects and project tasks' },
          { value: 'file_manager', label: 'File Manager', description: 'Organize and manage files' },
          { value: 'documents', label: 'Documents', description: 'Manage documents' },
          { value: 'workflows', label: 'Workflows', description: 'Create and manage workflows' },
        ],
      },
      {
        category: 'Document & Scanning',
        permissions: [
          { value: 'document_scanner', label: 'Document Scanner', description: 'Scan and manage documents' },
          { value: 'receipt_scanner', label: 'Receipt Scanner', description: 'Scan expense receipts' },
        ],
      },

      {
        category: 'Integrations & Add-ons',
        permissions: [
          { value: 'white_label', label: 'White Label', description: 'White label customization' },
        ],
      },
      {
        category: 'System Access',
        permissions: [
          { value: 'profile', label: 'Profile', description: 'View and edit own profile' },
          { value: 'billing', label: 'Billing (Read-only)', description: 'View billing information (read-only)' },
        ],
      },
    ];
  }

  /**
   * Get user permissions
   */
  async getUserPermissions(userId: string): Promise<UserPermissions | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) {
        return null;
      }

      const data = userDoc.data();
      const role = data.role;
      const ownerId = data.ownerId;

      if (role !== 'staff' && role !== 'customer') {
        // Owner has all permissions
        return null;
      }

      if (!ownerId) {
        return null;
      }

      // Check if permissions document exists
      const permissionsRef = doc(db, 'userPermissions', userId);
      const permissionsDoc = await getDoc(permissionsRef);

      if (permissionsDoc.exists()) {
        const permData = permissionsDoc.data();
        return {
          userId,
          ownerId,
          role: role as 'staff' | 'customer',
          permissions: permData.permissions || [],
          deniedPermissions: permData.deniedPermissions || [],
          createdAt: permData.createdAt,
          updatedAt: permData.updatedAt,
        };
      }

      // Return default permissions (empty - owner must set them)
      return {
        userId,
        ownerId,
        role: role as 'staff' | 'customer',
        permissions: [],
        deniedPermissions: [],
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };
    } catch (error) {
      console.error('Error getting user permissions:', error);
      return null;
    }
  }

  /**
   * Set user permissions (owner only)
   */
  async setUserPermissions(
    ownerId: string,
    userId: string,
    permissions: Permission[],
    deniedPermissions: Permission[] = []
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Verify owner
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) {
        return { success: false, error: 'User not found' };
      }

      const userData = userDoc.data();
      if (userData.ownerId !== ownerId) {
        return { success: false, error: 'Unauthorized: You can only set permissions for your own staff/customers' };
      }

      // Update or create permissions document
      const permissionsRef = doc(db, 'userPermissions', userId);
      const { setDoc } = await import('firebase/firestore');
      
      // Check if document exists
      const existingDoc = await getDoc(permissionsRef);
      
      if (existingDoc.exists()) {
        // Update existing document
        await updateDoc(permissionsRef, {
          permissions,
          deniedPermissions,
          updatedAt: Timestamp.now(),
        });
      } else {
        // Create new document
        await setDoc(permissionsRef, {
          userId,
          ownerId,
          role: userData.role,
          permissions,
          deniedPermissions,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
      }

      console.log(`[PermissionService] ✅ Updated permissions for user ${userId}:`, {
        allowed: permissions.length,
        denied: deniedPermissions.length,
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error setting user permissions:', error);
      return { success: false, error: error.message || 'Failed to set permissions' };
    }
  }

  /**
   * Check if user has permission
   */
  async hasPermission(userId: string, permission: Permission): Promise<boolean> {
    try {
      const userPermissions = await this.getUserPermissions(userId);
      
      if (!userPermissions) {
        // Owner or user without permissions - check role
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (data.role === 'owner' || !data.role) {
            // Owner has all permissions
            return true;
          }
        }
        // Staff/customer without permissions set - default to no access
        return false;
      }

      // Check denied permissions first
      if (userPermissions.deniedPermissions.includes(permission)) {
        return false;
      }

      // Check allowed permissions
      return userPermissions.permissions.includes(permission);
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  }

  /**
   * Get all staff/customers for an owner with their permissions
   */
  async getUsersWithPermissions(ownerId: string): Promise<(UserPermissions & { name?: string; email?: string })[]> {
    try {
      const usersQuery = query(
        collection(db, 'users'),
        where('ownerId', '==', ownerId)
      );
      const usersSnapshot = await getDocs(usersQuery);

      const usersWithPermissions = await Promise.all(
        usersSnapshot.docs.map(async (userDoc) => {
          const userData = userDoc.data();
          const userId = userDoc.id;

          const permissions = await this.getUserPermissions(userId);
          
          return {
            ...(permissions || {
              userId,
              ownerId,
              role: userData.role as 'staff' | 'customer',
              permissions: [],
              deniedPermissions: [],
              createdAt: Timestamp.now(),
              updatedAt: Timestamp.now(),
            }),
            name: userData.name,
            email: userData.email,
          };
        })
      );

      return usersWithPermissions;
    } catch (error) {
      console.error('Error getting users with permissions:', error);
      return [];
    }
  }
}

export default new PermissionService();

