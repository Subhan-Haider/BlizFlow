import { collection, addDoc, getDocs, doc, getDoc, setDoc, deleteDoc, updateDoc, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type AdType = 'banner' | 'sidebar' | 'popup' | 'inline' | 'video';
export type AdPosition = 'top' | 'bottom' | 'left' | 'right' | 'center' | 'header' | 'footer';
export type SubscriptionPlan = 'free' | 'basic' | 'standard' | 'premium';

export interface Ad {
  id?: string;
  name: string;
  description: string;
  type: AdType;
  position: AdPosition;
  content: string; // HTML content or ad code
  imageUrl?: string;
  linkUrl?: string;
  enabled: boolean;
  // Subscription control
  showToPlans: SubscriptionPlan[]; // Which plans should see this ad
  hideFromPlans: SubscriptionPlan[]; // Which plans should NOT see this ad
  // User control
  showToUsers?: string[]; // Specific user IDs to show ad to
  hideFromUsers?: string[]; // Specific user IDs to hide ad from
  // Scheduling
  startDate?: Date;
  endDate?: Date;
  // Targeting
  showOnPages?: string[]; // Specific pages to show on
  hideOnPages?: string[]; // Specific pages to hide on
  // Display settings
  width?: string;
  height?: string;
  maxViews?: number; // Max times ad can be shown
  currentViews: number;
  maxClicks?: number; // Max clicks allowed
  currentClicks: number;
  // Ad blocker detection
  requireAdBlockerOff: boolean; // Show message if ad blocker detected
  adBlockerMessage?: string; // Custom message for ad blocker
  // Analytics
  impressions: number;
  clicks: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

class AdsService {
  private adsCollection = collection(db, 'ads');

  /**
   * Get all ads
   */
  async getAllAds(): Promise<Ad[]> {
    try {
      const snapshot = await getDocs(this.adsCollection);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        startDate: doc.data().startDate?.toDate(),
        endDate: doc.data().endDate?.toDate(),
      })) as Ad[];
    } catch (error) {
      console.error('Error getting ads:', error);
      return [];
    }
  }

  /**
   * Get enabled ads
   */
  async getEnabledAds(): Promise<Ad[]> {
    try {
      const q = query(this.adsCollection, where('enabled', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        startDate: doc.data().startDate?.toDate(),
        endDate: doc.data().endDate?.toDate(),
      })) as Ad[];
    } catch (error) {
      console.error('Error getting enabled ads:', error);
      return [];
    }
  }

  /**
   * Get ads for a specific user based on subscription and settings
   */
  async getAdsForUser(userId: string, userPlan: SubscriptionPlan, currentPage?: string): Promise<Ad[]> {
    try {
      const allAds = await this.getEnabledAds();
      console.log('[AdsService] getAdsForUser - Total enabled ads:', allAds.length, {
        userId,
        userPlan,
        currentPage,
        ads: allAds.map(ad => ({
          name: ad.name,
          type: ad.type,
          position: ad.position,
          enabled: ad.enabled,
          showToPlans: ad.showToPlans,
          hideFromPlans: ad.hideFromPlans,
        }))
      });
      
      const now = new Date();
      const normalizedPage = currentPage ? currentPage.replace(/^\//, '') : undefined;
      
      const filteredAds = allAds.filter(ad => {
        // Check if ad is enabled
        if (!ad.enabled) {
          console.log('[AdsService] Ad filtered out (disabled):', ad.name);
          return false;
        }

        // Check date range
        if (ad.startDate && now < ad.startDate) {
          console.log('[AdsService] Ad filtered out (not started):', ad.name);
          return false;
        }
        if (ad.endDate && now > ad.endDate) {
          console.log('[AdsService] Ad filtered out (ended):', ad.name);
          return false;
        }

        // Check page targeting - normalize paths
        if (normalizedPage) {
          if (ad.hideOnPages && ad.hideOnPages.length > 0) {
            const hideMatch = ad.hideOnPages.some(page => 
              normalizedPage === page || normalizedPage.startsWith(page + '/') || page === normalizedPage
            );
            if (hideMatch) {
              console.log('[AdsService] Ad filtered out (hidden on page):', ad.name, normalizedPage);
              return false;
            }
          }
          if (ad.showOnPages && ad.showOnPages.length > 0) {
            const showMatch = ad.showOnPages.some(page => 
              normalizedPage === page || normalizedPage.startsWith(page + '/') || page === normalizedPage
            );
            if (!showMatch) {
              console.log('[AdsService] Ad filtered out (not shown on page):', ad.name, normalizedPage, ad.showOnPages);
              return false;
            }
          }
        }

        // Check subscription plan visibility
        // If showToPlans is empty/undefined, show to all plans (default behavior)
        // If hideFromPlans includes user plan, hide it
        if (ad.hideFromPlans && Array.isArray(ad.hideFromPlans) && ad.hideFromPlans.length > 0 && ad.hideFromPlans.includes(userPlan)) {
          console.log('[AdsService] Ad filtered out (hidden from plan):', ad.name, userPlan);
          return false;
        }
        // Only filter by showToPlans if it's explicitly set and not empty
        // Empty array or undefined means show to all plans
        // IMPORTANT: If showToPlans is empty array [], it means show to all (don't filter)
        if (ad.showToPlans && Array.isArray(ad.showToPlans) && ad.showToPlans.length > 0) {
          if (!ad.showToPlans.includes(userPlan)) {
            console.log('[AdsService] Ad filtered out (not shown to plan):', ad.name, userPlan, ad.showToPlans);
            return false;
          }
        }
        // If showToPlans is empty array or undefined, show to all plans

        // Check user-specific visibility (skip for anonymous users)
        if (userId !== 'anonymous') {
          if (ad.hideFromUsers && ad.hideFromUsers.length > 0 && ad.hideFromUsers.includes(userId)) {
            console.log('[AdsService] Ad filtered out (hidden from user):', ad.name);
            return false;
          }
          if (ad.showToUsers && ad.showToUsers.length > 0 && !ad.showToUsers.includes(userId)) {
            console.log('[AdsService] Ad filtered out (not shown to user):', ad.name);
            return false;
          }
        }

        // Check view limits
        if (ad.maxViews && ad.currentViews >= ad.maxViews) {
          console.log('[AdsService] Ad filtered out (max views reached):', ad.name);
          return false;
        }

        console.log('[AdsService] Ad passed all filters:', ad.name);
        return true;
      });
      
      console.log('[AdsService] Final filtered ads count:', filteredAds.length);
      return filteredAds;
    } catch (error: any) {
      console.error('[AdsService] Error getting ads for user:', error);
      console.error('[AdsService] Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      return [];
    }
  }

  /**
   * Get ad by ID
   */
  async getAdById(adId: string): Promise<Ad | null> {
    try {
      const docRef = doc(this.adsCollection, adId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate() || new Date(),
          updatedAt: docSnap.data().updatedAt?.toDate() || new Date(),
          startDate: docSnap.data().startDate?.toDate(),
          endDate: docSnap.data().endDate?.toDate(),
        } as Ad;
      }
      return null;
    } catch (error) {
      console.error('Error getting ad:', error);
      return null;
    }
  }

  /**
   * Create ad
   */
  async createAd(ad: Omit<Ad, 'id' | 'createdAt' | 'updatedAt' | 'currentViews' | 'currentClicks' | 'impressions' | 'clicks'>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const adData: any = {
        ...ad,
        currentViews: 0,
        currentClicks: 0,
        impressions: 0,
        clicks: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      // Only include startDate and endDate if they are defined
      if (ad.startDate) {
        adData.startDate = Timestamp.fromDate(ad.startDate);
      }
      if (ad.endDate) {
        adData.endDate = Timestamp.fromDate(ad.endDate);
      }

      // Remove undefined fields
      Object.keys(adData).forEach(key => {
        if (adData[key] === undefined) {
          delete adData[key];
        }
      });

      const docRef = await addDoc(this.adsCollection, adData);
      return { success: true, id: docRef.id };
    } catch (error: any) {
      console.error('Error creating ad:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update ad
   */
  async updateAd(adId: string, updates: Partial<Ad>): Promise<{ success: boolean; error?: string }> {
    try {
      const updateData: any = {
        ...updates,
        updatedAt: Timestamp.now(),
      };

      if (updates.startDate) {
        updateData.startDate = Timestamp.fromDate(updates.startDate);
      }
      if (updates.endDate) {
        updateData.endDate = Timestamp.fromDate(updates.endDate);
      }

      // Remove undefined fields
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      await updateDoc(doc(this.adsCollection, adId), updateData);
      return { success: true };
    } catch (error: any) {
      console.error('Error updating ad:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete ad
   */
  async deleteAd(adId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(this.adsCollection, adId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting ad:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Track ad impression
   */
  async trackImpression(adId: string): Promise<void> {
    try {
      const ad = await this.getAdById(adId);
      if (ad) {
        await updateDoc(doc(this.adsCollection, adId), {
          impressions: (ad.impressions || 0) + 1,
          currentViews: (ad.currentViews || 0) + 1,
          updatedAt: Timestamp.now(),
        });
      }
    } catch (error) {
      console.error('Error tracking impression:', error);
    }
  }

  /**
   * Track ad click
   */
  async trackClick(adId: string): Promise<void> {
    try {
      const ad = await this.getAdById(adId);
      if (ad) {
        await updateDoc(doc(this.adsCollection, adId), {
          clicks: (ad.clicks || 0) + 1,
          currentClicks: (ad.currentClicks || 0) + 1,
          updatedAt: Timestamp.now(),
        });
      }
    } catch (error) {
      console.error('Error tracking click:', error);
    }
  }

  /**
   * Get ads by type
   */
  async getAdsByType(type: AdType): Promise<Ad[]> {
    try {
      const q = query(this.adsCollection, where('type', '==', type), where('enabled', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        startDate: doc.data().startDate?.toDate(),
        endDate: doc.data().endDate?.toDate(),
      })) as Ad[];
    } catch (error) {
      console.error('Error getting ads by type:', error);
      return [];
    }
  }

  /**
   * Get ads by position
   */
  async getAdsByPosition(position: AdPosition): Promise<Ad[]> {
    try {
      const q = query(this.adsCollection, where('position', '==', position), where('enabled', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        startDate: doc.data().startDate?.toDate(),
        endDate: doc.data().endDate?.toDate(),
      })) as Ad[];
    } catch (error) {
      console.error('Error getting ads by position:', error);
      return [];
    }
  }
}

export default new AdsService();

