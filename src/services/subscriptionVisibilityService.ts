import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { SubscriptionPlan } from './subscriptionService';

export interface PlanVisibilitySettings {
  enabled: boolean;
  features: string[]; // Array of feature IDs that are visible
}

export interface SubscriptionVisibilitySettings {
  plans: {
    free?: PlanVisibilitySettings;
    basic?: PlanVisibilitySettings;
    standard?: PlanVisibilitySettings;
    premium?: PlanVisibilitySettings;
  };
  updatedAt?: string;
}

const DEFAULT_SETTINGS: SubscriptionVisibilitySettings = {
  plans: {
    free: {
      enabled: false,
      features: [],
    },
    basic: {
      enabled: true,
      features: [], // Empty array means show all default features
    },
    standard: {
      enabled: true,
      features: [],
    },
    premium: {
      enabled: true,
      features: [],
    },
  },
};

// Available features that can be toggled per plan
export const AVAILABLE_FEATURES = [
  { id: 'unlimited_invoices', label: 'Unlimited Invoices', description: 'Create unlimited invoices' },
  { id: 'basic_crm', label: 'Basic CRM', description: 'Customer relationship management (up to 50 clients)' },
  { id: 'advanced_crm', label: 'Advanced CRM', description: 'Unlimited customers and advanced CRM features' },
  { id: 'inventory_management', label: 'Inventory Management', description: 'Track and manage inventory' },
  { id: 'basic_reports', label: 'Basic Reports', description: 'Standard reporting features' },
  { id: 'advanced_analytics', label: 'Advanced Analytics', description: 'Advanced reporting and analytics' },
  { id: 'ai_assistant', label: 'Smart Assistant', description: 'AI-powered automation and assistance' },
  { id: 'email_support', label: 'Email Support', description: 'Support via email' },
  { id: 'priority_support', label: 'Priority Support', description: 'Priority customer support' },
  { id: 'dedicated_support', label: 'Dedicated Support', description: 'Dedicated support representative' },
  { id: 'mobile_app', label: 'Mobile App', description: 'Access via mobile applications' },
  { id: 'api_access', label: 'API Access', description: 'Access to API for integrations' },
  { id: 'custom_branding', label: 'Custom Branding', description: 'Customize branding and appearance' },
  { id: 'white_label', label: 'White Label', description: 'White-label solution' },
  { id: 'custom_integrations', label: 'Custom Integrations', description: 'Custom integration support' },
  { id: 'advanced_ai', label: 'Advanced Automation Features', description: 'Advanced Automation capabilities' },
  { id: 'unlimited_storage', label: 'Unlimited Storage', description: 'Unlimited storage space' },
  { id: 'multi_user', label: 'Multi-User Support', description: 'Support for multiple users' },
  { id: 'unlimited_users', label: 'Unlimited Users', description: 'Unlimited team members' },
];

class SubscriptionVisibilityService {
  /**
   * Get subscription visibility settings
   */
  async getSettings(): Promise<SubscriptionVisibilitySettings> {
    try {
      const settingsRef = doc(db, 'systemSettings', 'subscriptionVisibility');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        // Merge with defaults to ensure all plans exist
        return {
          plans: {
            ...DEFAULT_SETTINGS.plans,
            ...data.plans,
          },
          updatedAt: data.updatedAt,
        } as SubscriptionVisibilitySettings;
      }
      
      return DEFAULT_SETTINGS;
    } catch (error) {
      console.error('Error getting subscription visibility settings:', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Update subscription visibility settings
   */
  async updateSettings(settings: Partial<SubscriptionVisibilitySettings>): Promise<boolean> {
    try {
      const settingsRef = doc(db, 'systemSettings', 'subscriptionVisibility');
      const currentSettings = await this.getSettings();
      
      await setDoc(settingsRef, {
        ...currentSettings,
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      
      return true;
    } catch (error) {
      console.error('Error updating subscription visibility settings:', error);
      return false;
    }
  }

  /**
   * Check if a plan is enabled
   */
  async isPlanEnabled(plan: SubscriptionPlan): Promise<boolean> {
    const settings = await this.getSettings();
    return settings.plans[plan]?.enabled ?? (plan === 'basic' || plan === 'standard' || plan === 'premium');
  }

  /**
   * Get enabled plans
   */
  async getEnabledPlans(): Promise<SubscriptionPlan[]> {
    const settings = await this.getSettings();
    const enabledPlans: SubscriptionPlan[] = [];
    
    (['free', 'basic', 'standard', 'premium'] as SubscriptionPlan[]).forEach(plan => {
      if (settings.plans[plan]?.enabled) {
        enabledPlans.push(plan);
      }
    });
    
    return enabledPlans;
  }

  /**
   * Get visible features for a plan
   */
  async getPlanFeatures(plan: SubscriptionPlan): Promise<string[]> {
    const settings = await this.getSettings();
    const planSettings = settings.plans[plan];
    
    if (!planSettings) {
      return []; // Plan not configured, return empty
    }
    
    // If features array is empty, return all available features (default behavior)
    if (planSettings.features.length === 0) {
      return AVAILABLE_FEATURES.map(f => f.id);
    }
    
    return planSettings.features;
  }

  /**
   * Update plan visibility
   */
  async updatePlanVisibility(plan: SubscriptionPlan, enabled: boolean): Promise<boolean> {
    const settings = await this.getSettings();
    return await this.updateSettings({
      plans: {
        ...settings.plans,
        [plan]: {
          ...settings.plans[plan],
          enabled,
        },
      },
    });
  }

  /**
   * Update plan features
   */
  async updatePlanFeatures(plan: SubscriptionPlan, features: string[]): Promise<boolean> {
    const settings = await this.getSettings();
    return await this.updateSettings({
      plans: {
        ...settings.plans,
        [plan]: {
          ...settings.plans[plan],
          features,
        },
      },
    });
  }
}

const subscriptionVisibilityService = new SubscriptionVisibilityService();
export default subscriptionVisibilityService;

