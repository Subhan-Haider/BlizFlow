import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

class SuperAdminService {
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
