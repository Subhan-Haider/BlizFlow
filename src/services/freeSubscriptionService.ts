import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface FreeSubscriptionSettings {
  enabled: boolean;
  features: {
    invoices: {
      enabled: boolean;
      limit: number; // -1 for unlimited
    };
    customers: {
      enabled: boolean;
      limit: number; // -1 for unlimited
    };
    inventory: {
      enabled: boolean;
    };
    reports: {
      enabled: boolean;
    };
    aiAssistant: {
      enabled: boolean;
    };
    emailMarketing: {
      enabled: boolean;
    };
    storage: {
      enabled: boolean;
      limitGB: number; // -1 for unlimited
    };
    staff: {
      enabled: boolean;
      limit: number; // -1 for unlimited
    };
  };
  ads: {
    enabled: boolean;
    showInDashboard: boolean;
    showInInvoices: boolean;
    showInReports: boolean;
  };
  branding: {
    showPoweredBy: boolean;
    watermark: boolean;
  };
  support: {
    emailSupport: boolean;
    prioritySupport: boolean;
  };
  updatedAt?: string;
}

const DEFAULT_SETTINGS: FreeSubscriptionSettings = {
  enabled: false,
  features: {
    invoices: {
      enabled: true,
      limit: 7, // 7 invoices per month
    },
    customers: {
      enabled: true,
      limit: 20, // 20 customers
    },
    inventory: {
      enabled: true,
    },
    reports: {
      enabled: true,
    },
    aiAssistant: {
      enabled: false,
    },
    emailMarketing: {
      enabled: false,
    },
    storage: {
      enabled: true,
      limitGB: 1, // 1GB storage
    },
    staff: {
      enabled: false,
      limit: 0,
    },
  },
  ads: {
    enabled: true,
    showInDashboard: true,
    showInInvoices: true,
    showInReports: true,
  },
  branding: {
    showPoweredBy: true,
    watermark: true,
  },
  support: {
    emailSupport: true,
    prioritySupport: false,
  },
};

class FreeSubscriptionService {
  /**
   * Get free subscription settings
   */
  async getSettings(): Promise<FreeSubscriptionSettings> {
    try {
      const settingsRef = doc(db, 'systemSettings', 'freeSubscription');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        return { ...DEFAULT_SETTINGS, ...settingsDoc.data() } as FreeSubscriptionSettings;
      }
      
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Error getting free subscription settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Update free subscription settings
   */
  async updateSettings(settings: Partial<FreeSubscriptionSettings>): Promise<boolean> {
    try {
      const settingsRef = doc(db, 'systemSettings', 'freeSubscription');
      const currentSettings = await this.getSettings();
      
      await setDoc(settingsRef, {
        ...currentSettings,
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      
      return true;
    } catch (error) {
      console.error('Error updating free subscription settings:', error);
      return false;
    }
  }

  /**
   * Check if free subscription is enabled
   */
  async isEnabled(): Promise<boolean> {
    const settings = await this.getSettings();
    return settings.enabled;
  }

  /**
   * Get free plan features list for display
   */
  getFreePlanFeatures(settings: FreeSubscriptionSettings): string[] {
    const features: string[] = [];
    
    if (settings.features.invoices.enabled) {
      const limit = settings.features.invoices.limit === -1 
        ? 'Unlimited' 
        : `${settings.features.invoices.limit} invoices/month`;
      features.push(limit);
    }
    
    if (settings.features.customers.enabled) {
      const limit = settings.features.customers.limit === -1 
        ? 'Unlimited customers' 
        : `${settings.features.customers.limit} customers`;
      features.push(limit);
    }
    
    if (settings.features.inventory.enabled) {
      features.push('Basic inventory management');
    }
    
    if (settings.features.reports.enabled) {
      features.push('Basic reports');
    }
    
    if (settings.features.storage.enabled) {
      const limit = settings.features.storage.limitGB === -1 
        ? 'Unlimited storage' 
        : `${settings.features.storage.limitGB}GB storage`;
      features.push(limit);
    }
    
    if (settings.support.emailSupport) {
      features.push('Email support');
    }
    
    return features;
  }

  /**
   * Check if user can create invoice (for all plans)
   */
  async canCreateInvoice(userId: string): Promise<{ canCreate: boolean; currentCount: number; limit: number; message?: string }> {
    try {
      const subscriptionService = (await import('./subscriptionService')).default;
      const subscriptionLimitsService = (await import('./subscriptionLimitsService')).default;
      const plan = await subscriptionService.getCurrentPlan(userId);
      
      // Get invoice limit for the user's plan
      let limit: number;
      
      if (plan === 'free') {
        // Check if free subscription is enabled
        const freeEnabled = await this.isEnabled();
        if (freeEnabled) {
          // Get limit from free subscription settings
          const settings = await this.getSettings();
          limit = settings.features.invoices.limit;
        } else {
          // Use default limit from subscription limits service
          limit = await subscriptionLimitsService.getInvoiceLimit('free');
        }
      } else {
        // Get limit from subscription limits service for paid plans
        limit = await subscriptionLimitsService.getInvoiceLimit(plan);
      }
      
      // If limit is -1, unlimited invoices
      if (limit === -1) {
        return { canCreate: true, currentCount: 0, limit: -1 };
      }

      // Count invoices created this month
      const { collection, getDocs } = await import('firebase/firestore');
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      // Get all invoices and filter in memory to handle both string and timestamp formats
      const invoicesRef = collection(db, `users/${userId}/invoices`);
      const snapshot = await getDocs(invoicesRef);
      
      // Filter invoices created this month
      let currentCount = 0;
      snapshot.forEach((doc) => {
        const data = doc.data();
        const createdAt = data.createdAt;
        
        if (!createdAt) return;
        
        // Handle both ISO string and Timestamp formats
        let invoiceDate: Date;
        if (typeof createdAt === 'string') {
          invoiceDate = new Date(createdAt);
        } else if (createdAt.toDate) {
          invoiceDate = createdAt.toDate();
        } else {
          invoiceDate = new Date(createdAt);
        }
        
        // Check if invoice was created this month
        if (invoiceDate >= startOfMonth) {
          currentCount++;
        }
      });
      
      if (currentCount >= limit) {
        return {
          canCreate: false,
          currentCount,
          limit,
          message: `You've reached your monthly limit of ${limit} invoices. ${plan === 'free' ? 'Upgrade' : 'Contact support'} to increase your limit.`
        };
      }
      
      return { canCreate: true, currentCount, limit };
    } catch (error) {
      console.error('Error checking invoice limit:', error);
      // On error, allow creation (fail open for better UX)
      return { canCreate: true, currentCount: 0, limit: -1 };
    }
  }
}

const freeSubscriptionService = new FreeSubscriptionService();
export default freeSubscriptionService;

