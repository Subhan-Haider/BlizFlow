import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, Timestamp, query, where } from 'firebase/firestore';
import { db } from '@/firebase';

export type ContentType = 'blog' | 'announcement' | 'faq' | 'page' | 'article';

export interface ContentItem {
  id?: string;
  type: ContentType;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  featuredImage?: string;
  author?: string;
  authorId?: string;
  tags?: string[];
  category?: string;
  published: boolean;
  publishedAt?: any;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
  };
  createdAt: any;
  updatedAt: any;
  createdBy: string;
}

class ContentManagerService {
  private collectionRef = collection(db, 'content');

  async getContent(contentId: string): Promise<ContentItem | null> {
    try {
      const docRef = doc(this.collectionRef, contentId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as ContentItem;
      }
      return null;
    } catch (error) {
      console.error('Error getting content:', error);
      return null;
    }
  }

  async getContentBySlug(slug: string): Promise<ContentItem | null> {
    try {
      const q = query(this.collectionRef, where('slug', '==', slug), where('published', '==', true));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() } as ContentItem;
      }
      return null;
    } catch (error) {
      console.error('Error getting content by slug:', error);
      return null;
    }
  }

  async getAllContent(type?: ContentType, published?: boolean): Promise<ContentItem[]> {
    try {
      let q: any = this.collectionRef;
      
      if (type) {
        q = query(q, where('type', '==', type));
      }
      if (published !== undefined) {
        q = query(q, where('published', '==', published));
      }
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) } as ContentItem));
    } catch (error) {
      console.error('Error getting content:', error);
      return [];
    }
  }

  async saveContent(content: Omit<ContentItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; contentId?: string; error?: string }> {
    try {
      // Generate slug if not provided
      if (!content.slug) {
        content.slug = content.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      }

      const contentData = {
        ...content,
        updatedAt: Timestamp.now(),
        publishedAt: content.published && !content.id ? Timestamp.now() : content.publishedAt,
        createdAt: content.id ? undefined : Timestamp.now(),
      };

      if (content.id) {
        await setDoc(doc(this.collectionRef, content.id), contentData, { merge: true });
        return { success: true, contentId: content.id };
      } else {
        const newDocRef = doc(this.collectionRef);
        await setDoc(newDocRef, { ...contentData, id: newDocRef.id });
        return { success: true, contentId: newDocRef.id };
      }
    } catch (error: any) {
      console.error('Error saving content:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteContent(contentId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(this.collectionRef, contentId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting content:', error);
      return { success: false, error: error.message };
    }
  }
}

export default new ContentManagerService();

