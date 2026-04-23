import { collection, addDoc, getDocs, query, where, orderBy, limit, Timestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface LoginActivity {
  id?: string;
  userId: string;
  deviceInfo?: {
    userAgent: string;
    platform: string;
    language: string;
  };
  ipAddress?: string;
  location?: {
    country?: string;
    city?: string;
  };
  loginMethod: 'email' | 'google' | 'facebook' | 'apple';
  isActive: boolean;
  sessionId: string;
  loginAt: any;
  lastActivityAt?: any;
  logoutAt?: any;
}

class LoginActivityService {
  /**
   * Log a login activity
   */
  async logLogin(
    userId: string,
    loginMethod: 'email' | 'google' | 'facebook' | 'apple',
    deviceInfo?: {
      userAgent: string;
      platform: string;
      language: string;
    },
    ipAddress?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const sessionId = `${userId}-${Date.now()}`;
      
      await addDoc(collection(db, 'users', userId, 'loginActivities'), {
        userId,
        deviceInfo: deviceInfo || {
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
          platform: typeof navigator !== 'undefined' ? navigator.platform : 'Unknown',
          language: typeof navigator !== 'undefined' ? navigator.language : 'Unknown',
        },
        ipAddress,
        loginMethod,
        isActive: true,
        sessionId,
        loginAt: Timestamp.now(),
        lastActivityAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error logging login activity:', error);
      return { success: false, error: error.message || 'Failed to log login activity' };
    }
  }

  /**
   * Get user's login activities
   */
  async getLoginActivities(userId: string, limitCount: number = 50): Promise<LoginActivity[]> {
    try {
      const activitiesRef = collection(db, 'users', userId, 'loginActivities');
      const snapshot = await getDocs(
        query(activitiesRef, orderBy('loginAt', 'desc'), limit(limitCount))
      );
      
      const activities: LoginActivity[] = [];
      snapshot.forEach((doc) => {
        activities.push({
          id: doc.id,
          ...doc.data(),
        } as LoginActivity);
      });

      return activities;
    } catch (error: any) {
      console.error('Error getting login activities:', error);
      return [];
    }
  }

  /**
   * Get active sessions
   */
  async getActiveSessions(userId: string): Promise<LoginActivity[]> {
    try {
      const activitiesRef = collection(db, 'users', userId, 'loginActivities');
      // Fetch all activities and filter/sort in memory to avoid composite index requirement
      const snapshot = await getDocs(activitiesRef);
      
      const sessions: LoginActivity[] = [];
      snapshot.forEach((doc) => {
        const activity = {
          id: doc.id,
          ...doc.data(),
        } as LoginActivity;
        
        // Filter active sessions
        if (activity.isActive) {
          sessions.push(activity);
        }
      });

      // Sort by loginAt descending
      sessions.sort((a, b) => {
        const aTime = a.loginAt?.toMillis?.() || a.loginAt || 0;
        const bTime = b.loginAt?.toMillis?.() || b.loginAt || 0;
        return bTime - aTime;
      });

      return sessions;
    } catch (error: any) {
      console.error('Error getting active sessions:', error);
      return [];
    }
  }

  /**
   * End a session (logout)
   */
  async endSession(userId: string, sessionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const activitiesRef = collection(db, 'users', userId, 'loginActivities');
      const snapshot = await getDocs(
        query(activitiesRef, where('sessionId', '==', sessionId))
      );
      
      if (snapshot.empty) {
        return { success: false, error: 'Session not found' };
      }

      const docRef = snapshot.docs[0].ref;
      await updateDoc(docRef, {
        isActive: false,
        logoutAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error ending session:', error);
      return { success: false, error: error.message || 'Failed to end session' };
    }
  }

  /**
   * End all sessions except current
   */
  async endAllOtherSessions(userId: string, currentSessionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const activitiesRef = collection(db, 'users', userId, 'loginActivities');
      // Fetch all and filter in memory to avoid index requirement
      const snapshot = await getDocs(activitiesRef);
      
      const updates = snapshot.docs
        .filter((doc) => {
          const data = doc.data();
          return data.isActive === true && data.sessionId !== currentSessionId;
        })
        .map((doc) =>
          updateDoc(doc.ref, {
            isActive: false,
            logoutAt: Timestamp.now(),
          })
        );

      await Promise.all(updates);

      return { success: true };
    } catch (error: any) {
      console.error('Error ending all sessions:', error);
      return { success: false, error: error.message || 'Failed to end sessions' };
    }
  }
}

export default new LoginActivityService();

