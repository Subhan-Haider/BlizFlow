import { collection, getDocs, addDoc, doc, setDoc, deleteDoc, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface TrustedPartner {
  id?: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
  enabled: boolean;
  order: number;
  createdAt: any;
  updatedAt: any;
}

class TrustedPartnersService {
  private collectionPath = 'trustedPartners';

  /**
   * Get all trusted partners (public - enabled only)
   */
  async getTrustedPartners(enabledOnly: boolean = true): Promise<TrustedPartner[]> {
    try {
      const snapshot = await getDocs(collection(db, this.collectionPath));
      const partners = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TrustedPartner));
      
      const filtered = enabledOnly ? partners.filter(p => p.enabled) : partners;
      return filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
    } catch (error) {
      console.error('Error getting trusted partners:', error);
      return [];
    }
  }

  /**
   * Create trusted partner (admin only)
   */
  async createTrustedPartner(
    partner: Omit<TrustedPartner, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; partnerId?: string; error?: string }> {
    try {
      const partnerData: Omit<TrustedPartner, 'id'> = {
        ...partner,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, this.collectionPath), partnerData);
      return { success: true, partnerId: docRef.id };
    } catch (error: any) {
      console.error('Error creating trusted partner:', error);
      return { success: false, error: error.message || 'Failed to create trusted partner' };
    }
  }

  /**
   * Update trusted partner (admin only)
   */
  async updateTrustedPartner(
    partnerId: string,
    updates: Partial<TrustedPartner>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await setDoc(
        doc(db, this.collectionPath, partnerId),
        {
          ...updates,
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (error: any) {
      console.error('Error updating trusted partner:', error);
      return { success: false, error: error.message || 'Failed to update trusted partner' };
    }
  }

  /**
   * Delete trusted partner (admin only)
   */
  async deleteTrustedPartner(partnerId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(db, this.collectionPath, partnerId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting trusted partner:', error);
      return { success: false, error: error.message || 'Failed to delete trusted partner' };
    }
  }
}

const trustedPartnersService = new TrustedPartnersService();
export default trustedPartnersService;
