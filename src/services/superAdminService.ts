import { createUserWithEmailAndPassword, signInWithEmailAndPassword, getAuth } from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { doc, setDoc, getDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/firebase';

const DEFAULT_SUPER_ADMIN_EMAIL = 'info@santabox.shop';
const DEFAULT_SUPER_ADMIN_PASSWORD = 'Syed@2023';

// Additional super admin emails
const SUPER_ADMIN_EMAILS = [
  'info@santabox.shop',
  'setupg98@gmail.com',
];

export interface SuperAdminProfile {
  uid: string;
  email: string;
  role: 'super_admin';
  isSuperAdmin: boolean;
  fullAccess: boolean;
  canManageAdmins: boolean;
  canManageEverything: boolean;
  createdAt: any;
}

class SuperAdminService {
  /**
   * Activate admin account (only for existing accounts created by super admin)
   * Does NOT create new accounts - only activates existing ones
   * @param email - Email address for admin
   * @param password - Password for admin
   */
  async activateAdminAccount(
    email: string,
    password: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Try to sign in to check if account exists in Auth
      // Use a temporary secondary Firebase app for admin activation
      // to avoid affecting the main authentication state
      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAeNtTbMxVB8bXEnVEhAqVgAXT-TkyxSGU",
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "invoicing-system-1889d.firebaseapp.com",
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "invoicing-system-1889d",
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "invoicing-system-1889d.firebasestorage.app",
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "395808219706",
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:395808219706:web:babdc911a85ab9e308cb03",
      };

      const secondaryAppName = `TempAdminApp_${Date.now()}`;
      let secondaryApp;

      try {
        secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
        const secondaryAuth = getAuth(secondaryApp);

        const userCredential = await signInWithEmailAndPassword(secondaryAuth, email, password);
        const user = userCredential.user;
        if (user) {
          // Check if this user is already an admin in Firestore
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            // If already admin, just confirm
            if (userData.role === 'admin' || userData.role === 'super_admin' || userData.isSuperAdmin) {
              await deleteApp(secondaryApp);
              return { success: true, message: 'Admin account is already active. You can sign in now.' };
            }

            // If not admin yet, promote to admin (account was created by super admin)
            await this.promoteToSuperAdmin(user.uid, email);
            await deleteApp(secondaryApp);
            return { success: true, message: 'Admin account activated successfully! You can now sign in.' };
          } else {
            // User exists in Auth but not in Firestore - this shouldn't happen for admin accounts
            await deleteApp(secondaryApp);
            return { success: false, message: 'Account not found. Please contact a super admin to create your admin account first.' };
          }
        }

        return { success: false, message: 'Failed to access user account during activation' };
      } catch (error: any) {
        if (secondaryApp) await deleteApp(secondaryApp);
        // Account doesn't exist or wrong password
        if (error.code === 'auth/user-not-found') {
          return { success: false, message: 'Account not found. Please contact a super admin to create your admin account first.' };
        } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
          return { success: false, message: 'Invalid email or password. Please check your credentials.' };
        } else {
          throw error;
        }
      }

      return { success: false, message: 'Failed to activate admin account' };
    } catch (error: any) {
      console.error('Error activating admin account:', error);
      let errorMessage = 'Failed to activate admin account';

      if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address. Please check your email.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      return { success: false, message: errorMessage };
    }
  }

  /**
   * Initialize super admin account
   * Creates the account if it doesn't exist
   * @param email - Email address for super admin (optional, defaults to default email)
   * @param password - Password for super admin (optional, defaults to default password)
   */
  async initializeSuperAdmin(
    email?: string,
    password?: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const adminEmail = email || DEFAULT_SUPER_ADMIN_EMAIL;
      const adminPassword = password || DEFAULT_SUPER_ADMIN_PASSWORD;

      // Check if super admin already exists in Firestore
      const existingAdmin = await this.getSuperAdminByEmail(adminEmail);
      if (existingAdmin) {
        return { success: true, message: 'Super admin already exists. You can sign in with your credentials.' };
      }

      // Use a temporary secondary Firebase app for super admin initialization
      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAeNtTbMxVB8bXEnVEhAqVgAXT-TkyxSGU",
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "invoicing-system-1889d.firebaseapp.com",
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "invoicing-system-1889d",
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "invoicing-system-1889d.firebasestorage.app",
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "395808219706",
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:395808219706:web:babdc911a85ab9e308cb03",
      };

      const secondaryAppName = `TempSuperAdminApp_${Date.now()}`;
      let secondaryApp;

      try {
        secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
        const secondaryAuth = getAuth(secondaryApp);

        // Try to sign in to check if account exists in Auth
        try {
          const userCredential = await signInWithEmailAndPassword(secondaryAuth, adminEmail, adminPassword);
          const user = userCredential.user;
          if (user) {
            // Account exists in Auth, update Firestore
            await this.promoteToSuperAdmin(user.uid, adminEmail);
            await deleteApp(secondaryApp);
            return { success: true, message: 'Super admin account activated successfully!' };
          }
        } catch (error: any) {
          // Account doesn't exist, create it
          if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
            // Create new super admin account
            const userCredential = await createUserWithEmailAndPassword(
              secondaryAuth,
              adminEmail,
              adminPassword,
            );

            if (userCredential.user) {
              await this.promoteToSuperAdmin(userCredential.user.uid, adminEmail);
              await deleteApp(secondaryApp);
              return { success: true, message: 'Super admin account created successfully! You can now sign in.' };
            }
          } else {
            throw error;
          }
        }

        return { success: false, message: 'Failed to access user account during initialization' };
      } catch (error: any) {
        if (secondaryApp) await deleteApp(secondaryApp);
        console.error('Error initializing super admin:', error);
        let errorMessage = 'Failed to initialize super admin';

        if (error.code === 'auth/email-already-in-use') {
          errorMessage = 'This email is already registered. Please sign in instead.';
        } else if (error.code === 'auth/weak-password') {
          errorMessage = 'Password is too weak. Please use a stronger password.';
        } else if (error.code === 'auth/invalid-email') {
          errorMessage = 'Invalid email address. Please check your email.';
        } else if (error.message) {
          errorMessage = error.message;
        }

        return { success: false, message: errorMessage };
      }
    } catch (error: any) {
      console.error('Fatal error in initializeSuperAdmin:', error);
      return { success: false, message: 'Failed to initialize super admin: ' + error.message };
    }
  }

  /**
   * Promote user to super admin
   * @param userId - User ID to promote
   * @param email - Email address (optional, defaults to default email)
   */
  async promoteToSuperAdmin(userId: string, email?: string): Promise<boolean> {
    try {
      const adminEmail = email || DEFAULT_SUPER_ADMIN_EMAIL;

      await setDoc(
        doc(db, 'users', userId),
        {
          email: adminEmail,
          role: 'super_admin',
          isSuperAdmin: true,
          fullAccess: true,
          canManageAdmins: true,
          canManageEverything: true,
          permissions: ['*'], // All permissions
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        },
        { merge: true }
      );

      return true;
    } catch (error) {
      console.error('Error promoting to super admin:', error);
      return false;
    }
  }

  /**
   * Check if user is super admin
   */
  async isSuperAdmin(userId: string): Promise<boolean> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) return false;

      const userData = userDoc.data();
      return userData.isSuperAdmin === true || userData.role === 'super_admin';
    } catch (error: any) {
      // Suppress permission errors - they're expected if user doesn't have access
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        console.error('Error checking super admin:', error);
      }
      return false;
    }
  }

  /**
   * Check if user is admin (regular admin or super admin)
   */
  async isAdmin(userId: string): Promise<boolean> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) return false;

      const userData = userDoc.data();
      return userData.isSuperAdmin === true ||
        userData.role === 'super_admin' ||
        userData.role === 'admin' ||
        userData.isAdmin === true;
    } catch (error: any) {
      // Suppress permission errors - they're expected if user doesn't have access
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        console.error('Error checking admin:', error);
      }
      return false;
    }
  }

  /**
   * Get super admin by email
   */
  async getSuperAdminByEmail(email: string): Promise<SuperAdminProfile | null> {
    try {
      // We need to find user by email - this is a simplified version
      // In production, you might want to create an index or use a different approach
      const userDoc = await getDoc(doc(db, 'superAdmins', email));
      if (userDoc.exists()) {
        return userDoc.data() as SuperAdminProfile;
      }
      return null;
    } catch (error) {
      console.error('Error getting super admin:', error);
      return null;
    }
  }

  /**
   * Get super admin profile
   */
  async getSuperAdminProfile(userId: string): Promise<SuperAdminProfile | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (!userDoc.exists()) return null;

      const userData = userDoc.data();
      if (userData.isSuperAdmin || userData.role === 'super_admin') {
        return {
          uid: userId,
          email: userData.email || '',
          role: 'super_admin',
          isSuperAdmin: true,
          fullAccess: true,
          canManageAdmins: true,
          canManageEverything: true,
          createdAt: userData.createdAt,
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting super admin profile:', error);
      return null;
    }
  }

  /**
   * Check if email is super admin email
   * Checks if the email belongs to a super admin in Firestore
   */
  async isSuperAdminEmail(email: string): Promise<boolean> {
    try {
      const emailLower = email.toLowerCase();

      // Check if it's one of the super admin emails
      if (SUPER_ADMIN_EMAILS.some(e => e.toLowerCase() === emailLower)) {
        return true;
      }

      // Query users collection to check if any user with this email is a super admin
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', emailLower));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        // Check if any user with this email is a super admin
        for (const docSnapshot of querySnapshot.docs) {
          const userData = docSnapshot.data();
          if (userData.isSuperAdmin === true || userData.role === 'super_admin') {
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      console.error('Error checking super admin email:', error);
      return false;
    }
  }

  /**
   * Assign a free plan to a user
   * @param userId - User ID to assign plan to
   * @param plan - Plan name to assign
   */
  async assignFreePlan(userId: string, plan: string): Promise<boolean> {
    try {
      const userRef = doc(db, 'users', userId);
      await setDoc(
        userRef,
        {
          subscriptionPlan: plan,
          subscriptionStatus: 'active',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      return true;
    } catch (error) {
      console.error('Error assigning free plan:', error);
      return false;
    }
  }

  /**
   * Remove admin privileges from a user
   * Only super admins can remove other admins
   * Cannot remove super admins
   * @param adminUserId - User ID of the admin to remove
   * @param currentUserId - User ID of the current user (must be super admin)
   */
  async removeAdmin(adminUserId: string, currentUserId: string): Promise<{ success: boolean; message: string }> {
    try {
      // Verify current user is super admin
      const isCurrentUserSuperAdmin = await this.isSuperAdmin(currentUserId);
      if (!isCurrentUserSuperAdmin) {
        return { success: false, message: 'Only super admins can remove other admins' };
      }

      // Get the admin user to remove
      const adminUserRef = doc(db, 'users', adminUserId);
      const adminUserDoc = await getDoc(adminUserRef);

      if (!adminUserDoc.exists()) {
        return { success: false, message: 'Admin user not found' };
      }

      const adminUserData = adminUserDoc.data();

      // Cannot remove super admins
      if (adminUserData.isSuperAdmin === true || adminUserData.role === 'super_admin') {
        return { success: false, message: 'Cannot remove super admin privileges' };
      }

      // Cannot remove yourself
      if (adminUserId === currentUserId) {
        return { success: false, message: 'Cannot remove your own admin privileges' };
      }

      // Remove admin role - demote to customer
      await updateDoc(adminUserRef, {
        role: 'customer',
        isAdmin: false,
        updatedAt: new Date().toISOString(),
      });

      return { success: true, message: 'Admin privileges removed successfully' };
    } catch (error: any) {
      console.error('Error removing admin:', error);
      return { success: false, message: error.message || 'Failed to remove admin privileges' };
    }
  }

  /**
   * Get system settings
   * @param category - Settings category (e.g., 'security', 'global')
   */
  async getSystemSettings(category: string): Promise<any> {
    try {
      const settingsRef = doc(db, 'systemSettings', category);
      const settingsDoc = await getDoc(settingsRef);
      if (settingsDoc.exists()) {
        return settingsDoc.data();
      }
      return null;
    } catch (error) {
      console.error(`Error getting ${category} settings:`, error);
      return null;
    }
  }

  /**
   * Update system settings
   * @param category - Settings category
   * @param settings - Settings data
   */
  async updateSystemSettings(category: string, settings: any): Promise<boolean> {
    try {
      const settingsRef = doc(db, 'systemSettings', category);
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      return true;
    } catch (error) {
      console.error(`Error updating ${category} settings:`, error);
      return false;
    }
  }
}

const superAdminServiceInstance = new SuperAdminService();
export default superAdminServiceInstance;
