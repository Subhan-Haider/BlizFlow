import { doc, getDoc, setDoc, collection, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type PageType = 'homepage' | 'pricing' | 'features' | 'contact' | 'about';

/**
 * Safely convert Firestore timestamp to Date
 */
function toDate(value: any): Date {
  if (!value) return new Date();

  // If it's already a Date object
  if (value instanceof Date) return value;

  // If it's a Firestore Timestamp
  if (value && typeof value.toDate === 'function') {
    return value.toDate();
  }

  // If it's a number (timestamp)
  if (typeof value === 'number') {
    return new Date(value);
  }

  // If it's a string
  if (typeof value === 'string') {
    const date = new Date(value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  return new Date();
}

export interface Block {
  id: string;
  type: 'hero' | 'features' | 'pricing' | 'testimonials' | 'cta' | 'contact-form' | 'about' | 'faq' | 'stats' | 'gallery' | 'text' | 'image' | 'video' | 'button' | 'divider';
  order: number;
  data: Record<string, any>;
  styles?: Record<string, any>;
}

export interface LandingPage {
  id: string;
  pageType: PageType;
  title: string;
  slug: string;
  blocks: Block[];
  meta?: {
    title?: string;
    description?: string;
    keywords?: string;
    ogImage?: string;
  };
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

class LandingPageBuilderService {
  /**
   * Get all landing pages
   */
  async getAllPages(): Promise<LandingPage[]> {
    try {
      const snapshot = await getDocs(collection(db, 'landingPages'));
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      }) as LandingPage[];
    } catch (error) {
      console.error('Error getting landing pages:', error);
      return [];
    }
  }

  /**
   * Get page by type
   */
  async getPageByType(pageType: PageType): Promise<LandingPage | null> {
    try {
      const snapshot = await getDocs(collection(db, 'landingPages'));
      const pages = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      }) as LandingPage[];

      return pages.find(p => p.pageType === pageType) || null;
    } catch (error) {
      console.error('Error getting page by type:', error);
      return null;
    }
  }

  /**
   * Get page by slug (for public pages)
   */
  async getPageBySlug(slug: string): Promise<LandingPage | null> {
    try {
      const snapshot = await getDocs(collection(db, 'landingPages'));
      const pages = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      }) as LandingPage[];

      return pages.find(p => p.slug === slug && p.published) || null;
    } catch (error) {
      console.error('Error getting page by slug:', error);
      return null;
    }
  }

  /**
   * Save or update landing page
   */
  async savePage(page: Omit<LandingPage, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const pageData = {
        ...page,
        updatedAt: Timestamp.now(),
        createdAt: page.id ? undefined : Timestamp.now(), // Only set on create
      };

      if (page.id) {
        // Update existing page
        await setDoc(doc(db, 'landingPages', page.id), pageData, { merge: true });
        return { success: true, id: page.id };
      } else {
        // Create new page
        const docRef = doc(collection(db, 'landingPages'));
        await setDoc(docRef, {
          ...pageData,
          createdAt: Timestamp.now(),
        });
        return { success: true, id: docRef.id };
      }
    } catch (error: any) {
      console.error('Error saving landing page:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete landing page
   */
  async deletePage(pageId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'landingPages', pageId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting landing page:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Publish/unpublish page
   */
  async togglePublish(pageId: string, published: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      await setDoc(
        doc(db, 'landingPages', pageId),
        { published, updatedAt: Timestamp.now() },
        { merge: true }
      );
      return { success: true };
    } catch (error: any) {
      console.error('Error toggling publish:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get default blocks for page type
   */
  getDefaultBlocks(pageType: PageType): Block[] {
    const defaults: Record<PageType, Block[]> = {
      homepage: [
        {
          id: 'hero-1',
          type: 'hero',
          order: 0,
          data: {
            title: 'Welcome to BlizFlow',
            subtitle: 'Manage your business operations with ease',
            description: 'All-in-one invoicing, CRM, inventory, and reporting solution.',
            primaryButton: { text: 'Get Started', link: '/sign-up' },
            secondaryButton: { text: 'Learn More', link: '/#features' },
            backgroundImage: '',
          },
        },
      ],
      pricing: [
        {
          id: 'pricing-1',
          type: 'pricing',
          order: 0,
          data: {
            title: 'Choose Your Plan',
            description: 'Select the perfect plan for your business needs',
            plans: [],
          },
        },
      ],
      features: [
        {
          id: 'features-1',
          type: 'features',
          order: 0,
          data: {
            title: 'Powerful Features',
            description: 'Everything you need to run your business',
            features: [],
          },
        },
      ],
      contact: [
        {
          id: 'contact-1',
          type: 'contact-form',
          order: 0,
          data: {
            title: 'Get in Touch',
            description: 'We\'d love to hear from you',
            fields: ['name', 'email', 'message'],
          },
        },
      ],
      about: [
        {
          id: 'about-1',
          type: 'about',
          order: 0,
          data: {
            title: 'About Us',
            description: 'Learn more about our company',
            content: '',
          },
        },
      ],
    };

    return defaults[pageType] || [];
  }
}

export default new LandingPageBuilderService();

