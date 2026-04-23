import { collection, getDocs, query, where, orderBy, limit, Timestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface Announcement {
  id?: string;
  title: string;
  content: string;
  type: 'feature' | 'promotion' | 'policy' | 'update' | 'maintenance';
  priority: 'low' | 'medium' | 'high';
  isActive: boolean;
  targetAudience?: 'all' | 'customers' | 'admins' | string[];
  publishedAt: any;
  expiresAt?: any;
  readBy?: string[];
  createdAt: any;
}

class AnnouncementService {
  /**
   * Get active announcements for user
   */
  async getAnnouncements(userId: string, userRole?: string): Promise<Announcement[]> {
    try {
      const announcementsRef = collection(db, 'announcements');
      const now = Timestamp.now();
      
      // Fetch all announcements and filter/sort in memory to avoid composite index requirement
      const snapshot = await getDocs(announcementsRef);
      
      const announcements: Announcement[] = [];
      snapshot.forEach((doc) => {
        const announcement = {
          id: doc.id,
          ...doc.data(),
        } as Announcement;
        
        // Filter active announcements
        if (!announcement.isActive) {
          return;
        }
        
        // Check if expired
        if (announcement.expiresAt && announcement.expiresAt.toMillis() < now.toMillis()) {
          return;
        }
        
        // Check target audience
        if (announcement.targetAudience) {
          if (announcement.targetAudience === 'all') {
            announcements.push(announcement);
          } else if (announcement.targetAudience === 'customers' && userRole === 'customer') {
            announcements.push(announcement);
          } else if (announcement.targetAudience === 'admins' && (userRole === 'admin' || userRole === 'super_admin')) {
            announcements.push(announcement);
          } else if (Array.isArray(announcement.targetAudience) && announcement.targetAudience.includes(userId)) {
            announcements.push(announcement);
          }
        } else {
          announcements.push(announcement);
        }
      });

      // Sort by publishedAt descending
      announcements.sort((a, b) => {
        const aTime = a.publishedAt?.toMillis?.() || a.publishedAt || 0;
        const bTime = b.publishedAt?.toMillis?.() || b.publishedAt || 0;
        return bTime - aTime;
      });

      // Limit to 20 most recent
      return announcements.slice(0, 20);
    } catch (error: any) {
      console.error('Error getting announcements:', error);
      return [];
    }
  }

  /**
   * Mark announcement as read
   */
  async markAsRead(announcementId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const announcementRef = doc(db, 'announcements', announcementId);
      const announcementDoc = await getDoc(announcementRef);
      
      if (!announcementDoc.exists()) {
        return { success: false, error: 'Announcement not found' };
      }

      const announcement = announcementDoc.data() as Announcement;
      const readBy = announcement.readBy || [];
      
      if (!readBy.includes(userId)) {
        readBy.push(userId);
        await updateDoc(announcementRef, {
          readBy,
        });
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error marking announcement as read:', error);
      return { success: false, error: error.message || 'Failed to mark as read' };
    }
  }

  /**
   * Get unread count
   */
  async getUnreadCount(userId: string, userRole?: string): Promise<number> {
    try {
      const announcements = await this.getAnnouncements(userId, userRole);
      return announcements.filter((a) => !a.readBy?.includes(userId)).length;
    } catch (error: any) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }
}

export default new AnnouncementService();

