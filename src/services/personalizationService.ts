/**
 * Personalization Service
 * Provides AI-powered personalization features including:
 * - Personalized recommendations
 * - Customized dashboards
 * - Location-based offers
 * - User behavior analysis
 */

import { collection, query, where, getDocs, orderBy, limit, doc, getDoc, addDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface UserPreference {
  id?: string;
  userId: string;
  preferences: {
    dashboardLayout?: 'compact' | 'detailed' | 'minimal';
    favoriteFeatures?: string[];
    notificationSettings?: {
      email?: boolean;
      push?: boolean;
      sms?: boolean;
    };
    theme?: 'light' | 'dark' | 'auto';
    language?: string;
    timezone?: string;
  };
  behavior: {
    mostUsedFeatures?: string[];
    lastActive?: any;
    loginCount?: number;
    averageSessionTime?: number;
  };
  location?: {
    country?: string;
    city?: string;
    timezone?: string;
  };
  createdAt?: any;
  updatedAt?: any;
}

export interface Recommendation {
  id: string;
  type: 'feature' | 'tip' | 'offer' | 'tutorial' | 'integration';
  title: string;
  description: string;
  actionUrl?: string;
  priority: number;
  relevanceScore: number;
  expiresAt?: any;
}

class PersonalizationService {
  private preferencesCollection = collection(db, 'userPreferences');
  private recommendationsCollection = collection(db, 'recommendations');

  /**
   * Get or create user preferences
   */
  async getUserPreferences(userId: string): Promise<UserPreference | null> {
    try {
      const q = query(this.preferencesCollection, where('userId', '==', userId), limit(1));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() } as UserPreference;
      }
      
      // Create default preferences
      return await this.createDefaultPreferences(userId);
    } catch (error) {
      console.error('Error getting user preferences:', error);
      return null;
    }
  }

  /**
   * Create default user preferences
   */
  async createDefaultPreferences(userId: string): Promise<UserPreference> {
    const defaultPrefs: Omit<UserPreference, 'id'> = {
      userId,
      preferences: {
        dashboardLayout: 'detailed',
        favoriteFeatures: [],
        notificationSettings: {
          email: true,
          push: true,
          sms: false,
        },
        theme: 'auto',
        language: 'en',
      },
      behavior: {
        mostUsedFeatures: [],
        loginCount: 0,
        averageSessionTime: 0,
      },
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    const docRef = await addDoc(this.preferencesCollection, defaultPrefs);
    return { id: docRef.id, ...defaultPrefs } as UserPreference;
  }

  /**
   * Update user preferences
   */
  async updatePreferences(userId: string, updates: Partial<UserPreference>): Promise<boolean> {
    try {
      const q = query(this.preferencesCollection, where('userId', '==', userId), limit(1));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        await this.createDefaultPreferences(userId);
        return this.updatePreferences(userId, updates);
      }

      const prefDoc = snapshot.docs[0];
      await updateDoc(doc(this.preferencesCollection, prefDoc.id), {
        ...updates,
        updatedAt: Timestamp.now(),
      });

      return true;
    } catch (error) {
      console.error('Error updating preferences:', error);
      return false;
    }
  }

  /**
   * Track feature usage for personalization
   */
  async trackFeatureUsage(userId: string, featureName: string): Promise<void> {
    try {
      const preferences = await this.getUserPreferences(userId);
      if (!preferences) return;

      const mostUsed = preferences.behavior.mostUsedFeatures || [];
      const featureIndex = mostUsed.findIndex(f => f === featureName);
      
      if (featureIndex >= 0) {
        // Move to front (more recent = higher priority)
        mostUsed.splice(featureIndex, 1);
      }
      mostUsed.unshift(featureName);
      
      // Keep only top 10
      const updatedMostUsed = mostUsed.slice(0, 10);

      await this.updatePreferences(userId, {
        behavior: {
          ...preferences.behavior,
          mostUsedFeatures: updatedMostUsed,
        },
      });
    } catch (error) {
      console.error('Error tracking feature usage:', error);
    }
  }

  /**
   * Get personalized recommendations based on user behavior
   */
  async getRecommendations(userId: string, limitCount: number = 5): Promise<Recommendation[]> {
    try {
      const preferences = await this.getUserPreferences(userId);
      if (!preferences) return [];

      const recommendations: Recommendation[] = [];
      const mostUsed = preferences.behavior.mostUsedFeatures || [];

      // Feature recommendations based on usage patterns
      const allFeatures = [
        { name: 'invoices', title: 'Invoice Management', description: 'Create and manage professional invoices', url: '/invoices' },
        { name: 'clients', title: 'Client Management', description: 'Manage your client relationships', url: '/clients' },
        { name: 'inventory', title: 'Inventory Tracking', description: 'Track your products and stock', url: '/inventory' },
        { name: 'reports', title: 'Analytics & Reports', description: 'Get insights into your business', url: '/reports' },
        { name: 'projects', title: 'Project Management', description: 'Organize and track your projects', url: '/projects' },
        { name: 'crm', title: 'CRM System', description: 'Manage customer relationships', url: '/crm' },
        { name: 'email', title: 'Email Marketing', description: 'Send targeted email campaigns', url: '/email' },
        { name: 'documents', title: 'Document Management', description: 'Store and organize your documents', url: '/documents' },
      ];

      // Recommend unused features
      const unusedFeatures = allFeatures.filter(f => !mostUsed.includes(f.name));
      unusedFeatures.slice(0, 3).forEach((feature, index) => {
        recommendations.push({
          id: `feature-${feature.name}`,
          type: 'feature',
          title: `Try ${feature.title}`,
          description: feature.description,
          actionUrl: feature.url,
          priority: 5 - index,
          relevanceScore: 0.7 - (index * 0.1),
        });
      });

      // Add tips and tutorials
      if (mostUsed.length > 0) {
        const topFeature = mostUsed[0];
        recommendations.push({
          id: `tip-${topFeature}`,
          type: 'tip',
          title: `Pro Tip: Master ${topFeature.charAt(0).toUpperCase() + topFeature.slice(1)}`,
          description: `You use ${topFeature} frequently. Here are some advanced tips to boost productivity.`,
          actionUrl: `/help/${topFeature}`,
          priority: 4,
          relevanceScore: 0.8,
        });
      }

      // Sort by priority and relevance
      recommendations.sort((a, b) => {
        const scoreA = a.priority * a.relevanceScore;
        const scoreB = b.priority * b.relevanceScore;
        return scoreB - scoreA;
      });

      return recommendations.slice(0, limitCount);
    } catch (error) {
      console.error('Error getting recommendations:', error);
      return [];
    }
  }

  /**
   * Get location-based offers (if location is available)
   */
  async getLocationBasedOffers(userId: string): Promise<Recommendation[]> {
    try {
      const preferences = await this.getUserPreferences(userId);
      if (!preferences || !preferences.location) return [];

      const offers: Recommendation[] = [];
      const { country, city } = preferences.location;

      // Example: Location-based offers
      if (country) {
        offers.push({
          id: `offer-${country}`,
          type: 'offer',
          title: `Special Offer for ${country}`,
          description: `Exclusive deals available in your region`,
          actionUrl: '/offers',
          priority: 3,
          relevanceScore: 0.6,
        });
      }

      return offers;
    } catch (error) {
      console.error('Error getting location offers:', error);
      return [];
    }
  }

  /**
   * Update user location
   */
  async updateLocation(userId: string, location: { country?: string; city?: string; timezone?: string }): Promise<boolean> {
    try {
      const preferences = await this.getUserPreferences(userId);
      if (!preferences) {
        await this.createDefaultPreferences(userId);
        return this.updateLocation(userId, location);
      }

      return await this.updatePreferences(userId, {
        location: {
          ...preferences.location,
          ...location,
        },
      });
    } catch (error) {
      console.error('Error updating location:', error);
      return false;
    }
  }

  /**
   * Get customized dashboard layout
   */
  async getDashboardLayout(userId: string): Promise<'compact' | 'detailed' | 'minimal'> {
    try {
      const preferences = await this.getUserPreferences(userId);
      return preferences?.preferences.dashboardLayout || 'detailed';
    } catch (error) {
      return 'detailed';
    }
  }

  /**
   * Update dashboard layout preference
   */
  async updateDashboardLayout(userId: string, layout: 'compact' | 'detailed' | 'minimal'): Promise<boolean> {
    try {
      const preferences = await this.getUserPreferences(userId);
      if (!preferences) return false;

      return await this.updatePreferences(userId, {
        preferences: {
          ...preferences.preferences,
          dashboardLayout: layout,
        },
      });
    } catch (error) {
      console.error('Error updating dashboard layout:', error);
      return false;
    }
  }
}

export default new PersonalizationService();

