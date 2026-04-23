import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface SubscriptionLimits {
  free: {
    invoiceLimit: number; // -1 for unlimited
    staffLimit: number; // -1 for unlimited
  };
  basic: {
    invoiceLimit: number; // -1 for unlimited
    staffLimit: number; // -1 for unlimited
  };
  standard: {
    invoiceLimit: number; // -1 for unlimited
    staffLimit: number; // -1 for unlimited
  };
  premium: {
    invoiceLimit: number; // -1 for unlimited
    staffLimit: number; // -1 for unlimited
  };
  updatedAt?: string;
}

const DEFAULT_LIMITS: SubscriptionLimits = {
  free: {
    invoiceLimit: 7, // Default: 7 invoices per month
    staffLimit: 0, // Default: 0 staff members
  },
  basic: {
    invoiceLimit: -1, // Default: unlimited invoices
    staffLimit: 1, // Default: 1 staff member
  },
  standard: {
    invoiceLimit: -1, // Default: unlimited invoices
    staffLimit: 2, // Default: 2 staff members
  },
  premium: {
    invoiceLimit: -1, // Default: unlimited invoices
    staffLimit: 5, // Default: 5 staff members
  },
};

class SubscriptionLimitsService {
  /**
   * Get subscription limits settings
   */
  async getLimits(): Promise<SubscriptionLimits> {
    try {
      const limitsRef = doc(db, 'systemSettings', 'subscriptionLimits');
      const limitsDoc = await getDoc(limitsRef);
      
      if (limitsDoc.exists()) {
        return { ...DEFAULT_LIMITS, ...limitsDoc.data() } as SubscriptionLimits;
      }
      
      return DEFAULT_LIMITS;
    } catch (error) {
      console.error('Error getting subscription limits:', error);
      return DEFAULT_LIMITS;
    }
  }

  /**
   * Update subscription limits settings
   */
  async updateLimits(limits: Partial<SubscriptionLimits>): Promise<boolean> {
    try {
      const limitsRef = doc(db, 'systemSettings', 'subscriptionLimits');
      const currentLimits = await this.getLimits();
      
      await setDoc(limitsRef, {
        ...currentLimits,
        ...limits,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      
      return true;
    } catch (error) {
      console.error('Error updating subscription limits:', error);
      return false;
    }
  }

  /**
   * Get invoice limit for a specific plan
   */
  async getInvoiceLimit(plan: 'free' | 'basic' | 'standard' | 'premium'): Promise<number> {
    const limits = await this.getLimits();
    return limits[plan]?.invoiceLimit ?? -1;
  }

  /**
   * Update invoice limit for a specific plan
   */
  async updateInvoiceLimit(plan: 'free' | 'basic' | 'standard' | 'premium', limit: number): Promise<boolean> {
    const limits = await this.getLimits();
    return await this.updateLimits({
      [plan]: {
        ...limits[plan],
        invoiceLimit: limit,
      },
    });
  }

  /**
   * Get staff limit for a specific plan
   */
  async getStaffLimit(plan: 'basic' | 'standard' | 'premium'): Promise<number> {
    const limits = await this.getLimits();
    return limits[plan].staffLimit;
  }

  /**
   * Update staff limit for a specific plan
   */
  async updateStaffLimit(plan: 'basic' | 'standard' | 'premium', limit: number): Promise<boolean> {
    const limits = await this.getLimits();
    return await this.updateLimits({
      [plan]: {
        ...limits[plan],
        staffLimit: limit,
      },
    });
  }
}

const subscriptionLimitsService = new SubscriptionLimitsService();
export default subscriptionLimitsService;

