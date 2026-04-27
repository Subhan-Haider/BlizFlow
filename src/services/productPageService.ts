import { doc, getDoc, setDoc, addDoc, collection, query, where, getDocs, Timestamp, increment } from 'firebase/firestore';
import { db } from '@/firebase';

export interface ProductPageConfig {
  id?: string;
  ownerId: string;
  name: string;
  slug: string; // URL-friendly identifier
  description?: string;
  layout: 'grid' | 'list' | 'carousel' | 'bento' | 'showcase';
  theme: {
    primaryColor: string;
    backgroundColor: string;
    textColor: string;
    cardStyle: 'minimal' | 'modern' | 'classic';
  };
  showPrices: boolean;
  showDescriptions: boolean;
  showImages: boolean;
  enableSearch: boolean;
  enableFilters: boolean;
  enableNewsletter?: boolean;
  categories?: string[]; // Filter by categories
  published: boolean;
  trackVisits?: boolean;
  notifyOnVisit?: boolean;
  notifyOnOrder?: boolean;
  logoUrl?: string; // Custom store logo
  showNameInHeader?: boolean; // Whether to show the store name text in the header
  taxPercentage?: number; // Store-wide tax percentage
  banners?: any[]; // Array of strings or objects with url, title, subtitle, buttonText, buttonLink
  publicUrl?: string; // Generated public URL
  footerDescription?: string; // Long description for the footer about section
  footerLinks?: { label: string, url: string }[];
  categoriesList?: string[]; // Custom labels like Trending, New Arrivals
  categoryImages?: Record<string, string>; // Map category name to image URL
  categoryFeaturedProducts?: Record<string, string[]>; // Map category name to product IDs
  about?: {
    enabled?: boolean;
    title?: string;
    heading?: string;
    feature1Title?: string;
    feature1Desc?: string;
    feature2Title?: string;
    feature2Desc?: string;
    imageUrl?: string;
  };
  businessPhone?: string;
  businessEmail?: string;
  businessLocation?: string;
  policies?: {
    shipping?: string;
    returns?: string;
    privacy?: string;
    terms?: string;
  };
  discountCodes?: string[] | DiscountCode[]; // Array of coupon codes (legacy) or discount code objects
  enableDiscountCodes?: boolean; // Whether to show discount code input on this page
  announcement?: {
    text: string;
    color: string;
    enabled: boolean;
  };
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    tiktok?: string;
    whatsapp?: string;
  };
  testimonials?: {
    name: string;
    role: string;
    content: string;
    rating: number;
    imageUrl?: string;
  }[];
  faviconUrl?: string;
  customFont?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface DiscountCode {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minPurchase?: number;
  maxDiscount?: number;
  expiryDate?: string;
  usageLimit?: number;
  description?: string;
  createdAt: any;
  updatedAt: any;
}

class ProductPageService {
  /**
   * Get product pages for an owner
   */
  async getProductPages(ownerId: string, onlyPublished: boolean = false): Promise<ProductPageConfig[]> {
    try {
      let q = query(collection(db, 'users', ownerId, 'productPages'));
      if (onlyPublished) {
        q = query(q, where('published', '==', true));
      }
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProductPageConfig));
    } catch (error) {
      console.error('Error getting product pages:', error);
      return [];
    }
  }

  /**
   * Get published product page by slug
   */
  async getPublishedPage(shopIdentifier: string, slug: string): Promise<ProductPageConfig | null> {
    try {
      let ownerId = shopIdentifier;

      // If shopIdentifier doesn't look like a UID (e.g. no uppercase or special length), 
      // or if we just want to be sure, check if it's a shopSlug
      const slugOwnerId = await this.getUserIdByShopSlug(shopIdentifier);
      if (slugOwnerId) {
        ownerId = slugOwnerId;
      }

      const q = query(
        collection(db, 'users', ownerId, 'productPages'),
        where('slug', '==', slug),
        where('published', '==', true)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as ProductPageConfig;
      }
      return null;
    } catch (error) {
      console.error('Error getting published page:', error);
      return null;
    }
  }

  /**
   * Resolve userId from shopSlug
   */
  async getUserIdByShopSlug(shopSlug: string): Promise<string | null> {
    try {
      // 1. Try high-performance direct lookup (avoids list permissions)
      const slugDoc = await getDoc(doc(db, 'slugs', shopSlug.toLowerCase()));
      if (slugDoc.exists()) {
        return slugDoc.data().ownerId;
      }

      // 2. Fallback to query if mapping doesn't exist yet
      const q = query(
        collection(db, 'users'),
        where('shopSlug', '==', shopSlug)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        return snapshot.docs[0].id;
      }
      return null;
    } catch (error) {
      console.warn('Error resolving shopSlug (likely permission-based):', error);
      return null;
    }
  }

  /**
   * Create product page
   */
  async createProductPage(
    ownerId: string,
    config: Omit<ProductPageConfig, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; pageId?: string; error?: string }> {
    try {
      // Generate public URL
      const publicUrl = `/store/${ownerId}/${config.slug}`;

      const pageData: Omit<ProductPageConfig, 'id'> = {
        ...config,
        ownerId,
        publicUrl,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(
        collection(db, 'users', ownerId, 'productPages'),
        pageData
      );

      // Send notification if page is published
      if (config.published) {
        try {
          const pushNotificationService = (await import('./pushNotificationService')).default;
          await pushNotificationService.sendNotification({
            userId: ownerId,
            title: '🎨 Product Page Published',
            body: `Your product page "${config.name}" is now live at ${publicUrl}`,
            icon: '/icons/icon-192x192.png',
            url: publicUrl,
            tag: 'product_page_published',
            type: 'system',
            requireInteraction: false,
          });
        } catch (notificationError) {
          console.error('Failed to send product page notification:', notificationError);
          // Don't fail if notification fails
        }
      }

      return { success: true, pageId: docRef.id };
    } catch (error: any) {
      console.error('Error creating product page:', error);
      return { success: false, error: error.message || 'Failed to create product page' };
    }
  }

  /**
   * Update product page
   */
  async updateProductPage(
    ownerId: string,
    pageId: string,
    updates: Partial<ProductPageConfig>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current page data to check if published status changed
      const pageRef = doc(db, 'users', ownerId, 'productPages', pageId);
      const pageDoc = await getDoc(pageRef);
      const currentData = pageDoc.exists() ? pageDoc.data() as ProductPageConfig : null;
      const wasPublished = currentData?.published || false;
      const willBePublished = updates.published !== undefined ? updates.published : wasPublished;

      await setDoc(
        pageRef,
        {
          ...updates,
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      );

      // Send notification if page was just published
      if (!wasPublished && willBePublished && currentData) {
        try {
          const pushNotificationService = (await import('./pushNotificationService')).default;
          await pushNotificationService.sendNotification({
            userId: ownerId,
            title: '🎨 Product Page Published',
            body: `Your product page "${currentData.name}" is now live`,
            icon: '/icons/icon-192x192.png',
            url: currentData.publicUrl || `/store/${ownerId}/${currentData.slug}`,
            tag: 'product_page_published',
            type: 'system',
            requireInteraction: false,
          });
        } catch (notificationError) {
          console.error('Failed to send product page notification:', notificationError);
          // Don't fail if notification fails
        }
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error updating product page:', error);
      return { success: false, error: error.message || 'Failed to update product page' };
    }
  }

  /**
   * Delete product page
   */
  async deleteProductPage(
    ownerId: string,
    pageId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { deleteDoc } = await import('firebase/firestore');
      const pageRef = doc(db, 'users', ownerId, 'productPages', pageId);
      await deleteDoc(pageRef);
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting product page:', error);
      return { success: false, error: error.message || 'Failed to delete product page' };
    }
  }

  /**
   * Track a visit to the product page
   */
  async trackVisit(ownerId: string, pageId: string, pageName: string, notify: boolean) {
    try {
      const pageRef = doc(db, 'users', ownerId, 'productPages', pageId);
      await setDoc(pageRef, {
        visits: increment(1),
        updatedAt: Timestamp.now()
      }, { merge: true });

      if (notify) {
        // Get owner email
        const ownerDoc = await getDoc(doc(db, 'users', ownerId));
        const ownerData = ownerDoc.data();
        if (ownerData?.email) {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');
          await emailNotifications.sendAutomatedEmail({
            to: ownerData.email,
            templateId: 'store_visit',
            variables: { pageName }
          });
        }
      }
      return { success: true };
    } catch (error) {
      console.error('Error tracking visit:', error);
      return { success: false };
    }
  }

  /**
   * Generate unique slug
   */
  generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
}

export default new ProductPageService();

