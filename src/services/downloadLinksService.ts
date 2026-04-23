import { doc, getDoc, setDoc, addDoc, collection, query, where, getDocs, deleteDoc, Timestamp, orderBy } from 'firebase/firestore';
import { db } from '@/firebase';

export type DownloadType = 'desktop' | 'mobile' | 'android' | 'ios' | 'extension_chrome' | 'extension_edge' | 'extension_firefox' | 'other';

export interface DownloadLink {
  id?: string;
  type: DownloadType;
  name: string;
  description?: string;
  url: string;
  icon?: string; // Icon name or URL
  enabled: boolean;
  order: number; // For sorting
  fileSize?: string; // e.g., "50 MB"
  version?: string; // e.g., "1.0.0"
  releaseDate?: any; // Timestamp
  downloadCount?: number;
  createdAt: any;
  updatedAt: any;
}

class DownloadLinksService {
  private collectionPath = 'downloadLinks';

  /**
   * Get all download links (public - enabled only)
   * Uses in-memory filtering to avoid index requirements
   */
  async getDownloadLinks(enabledOnly: boolean = true): Promise<DownloadLink[]> {
    try {
      let q;
      if (enabledOnly) {
        // Query only enabled links to match security rules
        q = query(
          collection(db, this.collectionPath),
          where('enabled', '==', true)
        );
      } else {
        // Admin or internal use might need all links (will require auth/admin rules)
        q = collection(db, this.collectionPath);
      }

      const snapshot = await getDocs(q);
      const links = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DownloadLink));

      // Still sort in memory to avoid complex composite index requirements if not strictly necessary
      return links.sort((a, b) => (a.order || 0) - (b.order || 0));
    } catch (error) {
      console.error('Error getting download links:', error);
      return [];
    }
  }

  /**
   * Get download links by type
   */
  async getDownloadLinksByType(type: DownloadType): Promise<DownloadLink[]> {
    try {
      // Use query but fallback if it fails (likely due to missing index)
      const q = query(
        collection(db, this.collectionPath),
        where('type', '==', type),
        where('enabled', '==', true)
      );
      const snapshot = await getDocs(q);
      const links = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DownloadLink));
      return links.sort((a, b) => (a.order || 0) - (b.order || 0));
    } catch (error) {
      console.error('Error getting download links by type:', error);
      // Fallback to memory filtering
      const allLinks = await this.getDownloadLinks(true);
      return allLinks.filter(link => link.type === type);
    }
  }

  /**
   * Create download link (admin only)
   */
  async createDownloadLink(
    link: Omit<DownloadLink, 'id' | 'createdAt' | 'updatedAt' | 'downloadCount'>
  ): Promise<{ success: boolean; linkId?: string; error?: string }> {
    try {
      const linkData: Omit<DownloadLink, 'id'> = {
        ...link,
        downloadCount: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, this.collectionPath), linkData);
      return { success: true, linkId: docRef.id };
    } catch (error: any) {
      console.error('Error creating download link:', error);
      return { success: false, error: error.message || 'Failed to create download link' };
    }
  }

  /**
   * Update download link (admin only)
   */
  async updateDownloadLink(
    linkId: string,
    updates: Partial<DownloadLink>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await setDoc(
        doc(db, this.collectionPath, linkId),
        {
          ...updates,
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (error: any) {
      console.error('Error updating download link:', error);
      return { success: false, error: error.message || 'Failed to update download link' };
    }
  }

  /**
   * Delete download link (admin only)
   */
  async deleteDownloadLink(linkId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(db, this.collectionPath, linkId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting download link:', error);
      return { success: false, error: error.message || 'Failed to delete download link' };
    }
  }

  /**
   * Increment download count
   */
  async incrementDownloadCount(linkId: string): Promise<void> {
    try {
      const linkDoc = await getDoc(doc(db, this.collectionPath, linkId));
      if (linkDoc.exists()) {
        const currentCount = linkDoc.data().downloadCount || 0;
        await setDoc(
          doc(db, this.collectionPath, linkId),
          {
            downloadCount: currentCount + 1,
            updatedAt: Timestamp.now(),
          },
          { merge: true }
        );
      }
    } catch (error) {
      console.error('Error incrementing download count:', error);
    }
  }

  /**
   * Get type display name
   */
  getTypeDisplayName(type: DownloadType): string {
    const names: Record<DownloadType, string> = {
      desktop: 'Desktop App',
      mobile: 'Mobile App',
      android: 'Android',
      ios: 'iOS',
      extension_chrome: 'Chrome Extension',
      extension_edge: 'Edge Extension',
      extension_firefox: 'Firefox Extension',
      other: 'Other',
    };
    return names[type] || type;
  }

  /**
   * Get type icon
   */
  getTypeIcon(type: DownloadType): string {
    const icons: Record<DownloadType, string> = {
      desktop: 'Laptop',
      mobile: 'Smartphone',
      android: 'Smartphone',
      ios: 'Smartphone',
      extension_chrome: 'Puzzle',
      extension_edge: 'Puzzle',
      extension_firefox: 'Puzzle',
      other: 'Download',
    };
    return icons[type] || 'Download';
  }
}

export default new DownloadLinksService();

