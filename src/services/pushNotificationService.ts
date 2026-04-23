/**
 * Push Notification Service
 * Handles web push notifications for user engagement
 */

import { collection, addDoc, query, where, getDocs, updateDoc, doc, Timestamp, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';

export interface PushNotification {
  id?: string;
  userId: string;
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  url?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  timestamp?: any;
  read?: boolean;
  archived?: boolean;
  deleted?: boolean;
  deletedAt?: any;
  createdAt?: any;
  type?: 'order' | 'invoice' | 'payment' | 'system' | 'invitation' | 'other';
}

class PushNotificationService {
  private notificationsCollection = collection(db, 'pushNotifications');
  private registration: ServiceWorkerRegistration | null = null;
  private subscription: PushSubscription | null = null;

  /**
   * Request notification permission
   */
  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission;
    }

    return Notification.permission;
  }

  /**
   * Register service worker for push notifications
   */
  async registerServiceWorker(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service workers are not supported');
      return false;
    }

    try {
      // Register service worker
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      this.registration = registration;
      console.log('Service Worker registered:', registration);

      // Subscribe to push notifications
      await this.subscribeToPush();

      return true;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return false;
    }
  }

  /**
   * Subscribe to push notifications
   */
  async subscribeToPush(): Promise<PushSubscription | null> {
    if (!this.registration) {
      await this.registerServiceWorker();
    }

    if (!this.registration) {
      return null;
    }

    try {
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
      if (!vapidKey) {
        console.warn('VAPID public key not configured');
        return null;
      }

      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(vapidKey),
      });

      this.subscription = subscription;
      console.log('Push subscription:', subscription);

      // Save subscription to Firestore
      await this.saveSubscription(subscription);

      return subscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      return null;
    }
  }

  /**
   * Convert VAPID key to Uint8Array
   */
  private urlBase64ToUint8Array(base64String: string): ArrayBuffer {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray.buffer;
  }

  /**
   * Save push subscription to Firestore
   */
  async saveSubscription(subscription: PushSubscription, userId?: string): Promise<boolean> {
    try {
      const subscriptionData = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: arrayBufferToBase64(subscription.getKey('p256dh')!),
          auth: arrayBufferToBase64(subscription.getKey('auth')!),
        },
        userId: userId || 'anonymous',
        createdAt: Timestamp.now(),
      };

      // Save to Firestore (you might want to create a separate collection for this)
      // For now, we'll store it in localStorage as well
      localStorage.setItem('pushSubscription', JSON.stringify(subscriptionData));

      return true;
    } catch (error) {
      console.error('Error saving subscription:', error);
      return false;
    }
  }

  /**
   * Send push notification
   */
  async sendNotification(notification: Omit<PushNotification, 'id' | 'createdAt'>): Promise<boolean> {
    try {
      // Save to Firestore
      await addDoc(this.notificationsCollection, {
        ...notification,
        read: false,
        createdAt: Timestamp.now(),
      });

      // Show browser notification if permission granted
      if (Notification.permission === 'granted' && this.registration) {
        const options: any = {
          body: notification.body,
          icon: notification.icon || '/icons/icon-192x192.png',
          badge: notification.badge || '/icons/icon-192x192.png',
          tag: notification.tag,
          requireInteraction: notification.requireInteraction || false,
          silent: notification.silent || false,
          data: {
            url: notification.url || '/',
          },
        };
        
        // Add image if provided (some browsers support this)
        if (notification.image) {
          options.image = notification.image;
        }

        await this.registration.showNotification(notification.title, options);
      }

      return true;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  /**
   * Get user notifications (limited)
   */
  async getUserNotifications(userId: string, limitCount: number = 20): Promise<PushNotification[]> {
    try {
      const q = query(
        this.notificationsCollection,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as PushNotification[];
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  /**
   * Get all user notifications (for notifications page)
   */
  async getAllUserNotifications(userId: string, includeArchived: boolean = false): Promise<PushNotification[]> {
    try {
      const q = query(
        this.notificationsCollection,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as PushNotification[];
      
      // Filter out deleted and optionally archived notifications
      return notifications.filter(n => {
        if (n.deleted) return false;
        if (!includeArchived && n.archived) return false;
        return true;
      });
    } catch (error) {
      console.error('Error getting all notifications:', error);
      return [];
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string): Promise<boolean> {
    try {
      await updateDoc(doc(this.notificationsCollection, notificationId), {
        deleted: true,
        deletedAt: Timestamp.now(),
      });
      return true;
    } catch (error) {
      console.error('Error deleting notification:', error);
      return false;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<boolean> {
    try {
      await updateDoc(doc(this.notificationsCollection, notificationId), {
        read: true,
      });
      return true;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  }

  /**
   * Mark notification as unread
   */
  async markAsUnread(notificationId: string): Promise<boolean> {
    try {
      await updateDoc(doc(this.notificationsCollection, notificationId), {
        read: false,
      });
      return true;
    } catch (error) {
      console.error('Error marking notification as unread:', error);
      return false;
    }
  }

  /**
   * Archive notification
   */
  async archiveNotification(notificationId: string): Promise<boolean> {
    try {
      await updateDoc(doc(this.notificationsCollection, notificationId), {
        archived: true,
        archivedAt: Timestamp.now(),
      });
      return true;
    } catch (error) {
      console.error('Error archiving notification:', error);
      return false;
    }
  }

  /**
   * Unarchive notification
   */
  async unarchiveNotification(notificationId: string): Promise<boolean> {
    try {
      await updateDoc(doc(this.notificationsCollection, notificationId), {
        archived: false,
        archivedAt: null,
      });
      return true;
    } catch (error) {
      console.error('Error unarchiving notification:', error);
      return false;
    }
  }

  /**
   * Initialize push notifications
   */
  async initialize(userId?: string): Promise<boolean> {
    const permission = await this.requestPermission();
    
    if (permission !== 'granted') {
      console.warn('Notification permission not granted');
      return false;
    }

    const registered = await this.registerServiceWorker();
    
    if (registered && userId) {
      // Save subscription with user ID
      if (this.subscription) {
        await this.saveSubscription(this.subscription, userId);
      }
    }

    return registered;
  }
}

// Helper function to convert ArrayBuffer to base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}


const pushNotificationService = new PushNotificationService();

// Export standalone functions for convenience
export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  return await pushNotificationService.requestPermission();
};

export const saveFCMTokenToFirestore = async (userId: string, token: string): Promise<boolean> => {
  try {
    // Save FCM token to Firestore
    const tokensCollection = collection(db, 'fcmTokens');
    await addDoc(tokensCollection, {
      userId,
      token,
      createdAt: Timestamp.now(),
    });
    return true;
  } catch (error) {
    console.error('Error saving FCM token:', error);
    return false;
  }
};

export default pushNotificationService;
