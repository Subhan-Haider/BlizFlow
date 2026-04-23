import { collection, getDocs, getDoc, addDoc, doc, setDoc, deleteDoc, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type GuideType = 'video' | 'article' | 'pdf' | 'interactive';
export type GuideDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Guide {
  id?: string;
  title: string;
  description: string;
  type: GuideType;
  category: string;
  difficulty: GuideDifficulty;
  author: string;
  rating?: number;
  views?: number;
  downloads?: number;
  duration?: string;
  tags: string[];
  youtubeUrl?: string;
  youtubeVideoId?: string;
  articleUrl?: string;
  pdfUrl?: string;
  interactiveUrl?: string;
  thumbnailUrl?: string;
  enabled: boolean;
  order: number;
  createdAt: any;
  updatedAt: any;
}

class GuidesService {
  private collectionPath = 'guides';

  /**
   * Extract YouTube video ID from URL
   */
  private extractYouTubeVideoId(url: string): string {
    if (!url) return '';

    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return '';
  }

  /**
   * Get all guides (public - enabled only)
   */
  async getGuides(enabledOnly: boolean = true): Promise<Guide[]> {
    try {
      let q;
      if (enabledOnly) {
        // Query only enabled guides to match security rules
        q = query(
          collection(db, this.collectionPath),
          where('enabled', '==', true)
        );
      } else {
        q = collection(db, this.collectionPath);
      }

      const snapshot = await getDocs(q);
      const guides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Guide));

      // Still sort in memory to avoid complex composite index requirements
      return guides.sort((a, b) => (a.order || 0) - (b.order || 0));
    } catch (error) {
      console.error('Error getting guides:', error);
      return [];
    }
  }

  /**
   * Get guides by category
   */
  async getGuidesByCategory(category: string): Promise<Guide[]> {
    try {
      const allGuides = await this.getGuides(true);
      return category === 'All' ? allGuides : allGuides.filter(g => g.category === category);
    } catch (error) {
      console.error('Error getting guides by category:', error);
      return [];
    }
  }

  /**
   * Get guides by type
   */
  async getGuidesByType(type: GuideType): Promise<Guide[]> {
    try {
      const allGuides = await this.getGuides(true);
      return allGuides.filter(g => g.type === type);
    } catch (error) {
      console.error('Error getting guides by type:', error);
      return [];
    }
  }

  /**
   * Create guide (admin only)
   */
  async createGuide(
    guide: Omit<Guide, 'id' | 'createdAt' | 'updatedAt' | 'views' | 'downloads'>
  ): Promise<{ success: boolean; guideId?: string; error?: string }> {
    try {
      // Extract YouTube video ID if URL provided
      let youtubeVideoId = guide.youtubeVideoId;
      if (guide.youtubeUrl && !youtubeVideoId) {
        youtubeVideoId = this.extractYouTubeVideoId(guide.youtubeUrl);
      }

      const guideData: Omit<Guide, 'id'> = {
        ...guide,
        youtubeVideoId,
        views: 0,
        ...(guide.type === 'pdf' && { downloads: 0 }),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, this.collectionPath), guideData);
      return { success: true, guideId: docRef.id };
    } catch (error: any) {
      console.error('Error creating guide:', error);
      return { success: false, error: error.message || 'Failed to create guide' };
    }
  }

  /**
   * Update guide (admin only)
   */
  async updateGuide(
    guideId: string,
    updates: Partial<Guide>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Extract YouTube video ID if URL provided
      let youtubeVideoId = updates.youtubeVideoId;
      if (updates.youtubeUrl && !youtubeVideoId) {
        youtubeVideoId = this.extractYouTubeVideoId(updates.youtubeUrl);
      }

      const updateData: Partial<Guide> = {
        ...updates,
        youtubeVideoId,
        updatedAt: Timestamp.now(),
      };

      await setDoc(
        doc(db, this.collectionPath, guideId),
        updateData,
        { merge: true }
      );
      return { success: true };
    } catch (error: any) {
      console.error('Error updating guide:', error);
      return { success: false, error: error.message || 'Failed to update guide' };
    }
  }

  /**
   * Delete guide (admin only)
   */
  async deleteGuide(guideId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(db, this.collectionPath, guideId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting guide:', error);
      return { success: false, error: error.message || 'Failed to delete guide' };
    }
  }

  /**
   * Increment views
   */
  async incrementViews(guideId: string): Promise<void> {
    try {
      const guideRef = doc(db, this.collectionPath, guideId);
      const guideDoc = await getDoc(guideRef);
      if (guideDoc.exists()) {
        const currentViews = guideDoc.data().views || 0;
        await setDoc(
          guideRef,
          {
            views: currentViews + 1,
            updatedAt: Timestamp.now(),
          },
          { merge: true }
        );
      }
    } catch (error) {
      console.error('Error incrementing views:', error);
    }
  }

  /**
   * Increment downloads
   */
  async incrementDownloads(guideId: string): Promise<void> {
    try {
      const guideRef = doc(db, this.collectionPath, guideId);
      const guideDoc = await getDoc(guideRef);
      if (guideDoc.exists()) {
        const currentDownloads = guideDoc.data().downloads || 0;
        await setDoc(
          guideRef,
          {
            downloads: currentDownloads + 1,
            updatedAt: Timestamp.now(),
          },
          { merge: true }
        );
      }
    } catch (error) {
      console.error('Error incrementing downloads:', error);
    }
  }

  /**
   * Get YouTube embed URL
   */
  getYouTubeEmbedUrl(videoId: string): string {
    return `https://www.youtube.com/embed/${videoId}`;
  }
}

export default new GuidesService();

