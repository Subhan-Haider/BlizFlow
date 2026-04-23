import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import subscriptionService, { SubscriptionPlan } from './subscriptionService';
import roleService from './roleService';
import superAdminService from './superAdminService';

export interface Feature {
  id: string;
  name: string;
  description: string;
  category: string;
  locked: boolean; // Admin can lock/unlock
  enabled: boolean; // Enabled for this plan
}

export interface PlanFeatures {
  planId: SubscriptionPlan;
  features: Feature[];
  updatedAt: string;
  updatedBy: string;
}

class FeatureManagementService {
  /**
   * Get all available features (master list)
   */
  getAllAvailableFeatures(): Feature[] {
    return [
      // Core Features
      { id: 'invoices', name: 'Invoices', description: 'Create and manage invoices', category: 'Core', locked: false, enabled: true },
      { id: 'clients', name: 'Clients', description: 'Manage customer database', category: 'Core', locked: false, enabled: true },
      { id: 'expenses', name: 'Expenses', description: 'Track business expenses', category: 'Core', locked: false, enabled: true },
      { id: 'inventory', name: 'Inventory', description: 'Product inventory management', category: 'Core', locked: false, enabled: true },
      { id: 'reports', name: 'Basic Reports', description: 'View basic reports and analytics', category: 'Core', locked: false, enabled: true },

      // Standard Features
      { id: 'advanced_analytics', name: 'Advanced Analytics', description: 'Advanced reporting and analytics', category: 'Analytics', locked: false, enabled: false },
      { id: 'custom_branding', name: 'Custom Branding', description: 'Customize app branding', category: 'Branding', locked: false, enabled: false },

      // Premium Features
      { id: 'advanced_ai', name: 'Advanced AI Features', description: 'AI-powered tools and insights', category: 'AI', locked: false, enabled: false },

      // Additional Features
      { id: 'time_tracking', name: 'Time Tracking', description: 'Track work hours', category: 'Productivity', locked: false, enabled: true },
      { id: 'projects', name: 'Projects', description: 'Project management', category: 'Productivity', locked: false, enabled: true },
      { id: 'crm', name: 'CRM', description: 'Customer relationship management', category: 'Sales', locked: false, enabled: true },
      { id: 'email_marketing', name: 'Email Marketing', description: 'Email campaigns', category: 'Marketing', locked: false, enabled: false },
      { id: 'budgeting', name: 'Budgeting', description: 'Budget planning and tracking', category: 'Finance', locked: false, enabled: true },
      { id: 'sales_forecasting', name: 'Sales Forecasting', description: 'Predict future sales', category: 'Analytics', locked: false, enabled: false },
      { id: 'documents', name: 'Documents', description: 'Document management', category: 'Storage', locked: false, enabled: true },
      { id: 'notifications', name: 'Push Notifications', description: 'Real-time notifications', category: 'Communication', locked: false, enabled: true },
      { id: 'orders', name: 'Orders', description: 'Order management', category: 'Sales', locked: false, enabled: true },
      { id: 'product_pages', name: 'Product Pages', description: 'Custom product pages', category: 'E-commerce', locked: false, enabled: true },
      { id: 'search', name: 'Smart Search', description: 'Advanced search functionality', category: 'Productivity', locked: false, enabled: false },
      { id: 'text_analysis', name: 'Text Analysis', description: 'AI-powered text analysis', category: 'AI', locked: false, enabled: false },

      // New Productivity Features
      { id: 'tasks', name: 'Task Management', description: 'Create and manage tasks and to-dos', category: 'Productivity', locked: false, enabled: true },
      { id: 'notes', name: 'Notes & Quick Notes', description: 'Take notes and save quick reminders', category: 'Productivity', locked: false, enabled: true },
      { id: 'calendar', name: 'Calendar & Events', description: 'Schedule events and manage calendar', category: 'Productivity', locked: false, enabled: true },
      { id: 'file_manager', name: 'File Manager', description: 'Organize and manage files', category: 'Storage', locked: false, enabled: true },
      { id: 'workflows', name: 'Workflow Automation', description: 'Automate business workflows', category: 'Automation', locked: false, enabled: true },
      { id: 'tags', name: 'Tags & Categories', description: 'Organize items with tags and categories', category: 'Organization', locked: false, enabled: true },
      { id: 'templates', name: 'Templates Library', description: 'Access pre-built templates', category: 'Productivity', locked: false, enabled: true },

      // Communication Features

      { id: 'comments', name: 'Comments', description: 'Add simple notes and comments', category: 'Communication', locked: false, enabled: true },


      // Advanced Features
      { id: 'advanced_reports', name: 'Advanced Reports', description: 'Custom report builder with charts', category: 'Analytics', locked: false, enabled: false },
      { id: 'data_export', name: 'Data Export', description: 'Export data in multiple formats', category: 'Data', locked: false, enabled: true },
      { id: 'data_import', name: 'Data Import', description: 'Import data from CSV, Excel, etc.', category: 'Data', locked: false, enabled: true },


      // Customer Features
      { id: 'customer_portal', name: 'Customer Portal', description: 'Self-service portal for customers', category: 'Customer', locked: false, enabled: true },


      // Mobile & Desktop
      { id: 'mobile_app', name: 'Mobile App', description: 'Native mobile app access', category: 'Access', locked: false, enabled: true },
      { id: 'desktop_app', name: 'Desktop App', description: 'Native desktop application', category: 'Access', locked: false, enabled: true },
      { id: 'offline_mode', name: 'Offline Mode', description: 'Work offline and sync later', category: 'Access', locked: false, enabled: false },

      // Help & Support
      { id: 'help_center', name: 'Help Center', description: 'Knowledge base and help articles', category: 'Support', locked: false, enabled: true },

      { id: 'video_tutorials', name: 'Video Tutorials', description: 'Step-by-step video guides', category: 'Support', locked: false, enabled: true },
      { id: 'changelog', name: 'Changelog', description: 'View latest updates and features', category: 'Support', locked: false, enabled: true },

      // Security & Compliance
      { id: 'audit_logs', name: 'Audit Logs', description: 'Track all system changes', category: 'Security', locked: false, enabled: false },
      { id: 'sso', name: 'Single Sign-On (SSO)', description: 'Enterprise SSO integration', category: 'Security', locked: false, enabled: false },
      { id: 'gdpr_compliance', name: 'GDPR Compliance', description: 'GDPR compliance tools', category: 'Security', locked: false, enabled: true },
      { id: 'data_encryption', name: 'Data Encryption', description: 'End-to-end data encryption', category: 'Security', locked: false, enabled: false },
      { id: 'device_management', name: 'Device Management', description: 'Manage and monitor trusted devices', category: 'Security', locked: false, enabled: true },
      { id: 'login_history', name: 'Login History', description: 'View login history and suspicious activity', category: 'Security', locked: false, enabled: true },
      { id: 'api_keys', name: 'API Keys Management', description: 'Generate and manage API keys', category: 'Security', locked: false, enabled: false },
      { id: 'security_alerts', name: 'Security Alerts', description: 'Real-time security notifications', category: 'Security', locked: false, enabled: true },
      { id: 'session_management', name: 'Session Management', description: 'Manage active sessions and devices', category: 'Security', locked: false, enabled: true },
      { id: 'ip_whitelisting', name: 'IP Whitelisting', description: 'Restrict access to specific IP addresses', category: 'Security', locked: false, enabled: false },
      { id: 'password_policy', name: 'Password Policy', description: 'Enforce strong password requirements', category: 'Security', locked: false, enabled: true },
      { id: 'account_recovery', name: 'Account Recovery', description: 'Secure account recovery options', category: 'Security', locked: false, enabled: true },
      { id: 'data_backup', name: 'Data Backup & Recovery', description: 'Automated backups and recovery', category: 'Security', locked: false, enabled: true },
      { id: 'vpn_detection', name: 'VPN Detection', description: 'Detect and log VPN usage', category: 'Security', locked: false, enabled: false },
      { id: 'geolocation_tracking', name: 'Geolocation Tracking', description: 'Track login locations', category: 'Security', locked: false, enabled: false },
      { id: 'brute_force_protection', name: 'Brute Force Protection', description: 'Protect against brute force attacks', category: 'Security', locked: false, enabled: true },
      { id: 'rate_limiting', name: 'Rate Limiting', description: 'Limit API and login attempts', category: 'Security', locked: false, enabled: true },
      { id: 'content_security_policy', name: 'Content Security Policy', description: 'CSP headers and XSS protection', category: 'Security', locked: false, enabled: true },
      { id: 'security_scanning', name: 'Security Scanning', description: 'Automated security vulnerability scanning', category: 'Security', locked: false, enabled: false },
      { id: 'compliance_reporting', name: 'Compliance Reporting', description: 'Generate compliance reports (SOC2, ISO)', category: 'Security', locked: false, enabled: false },

      // Advanced Analytics
      { id: 'custom_dashboards', name: 'Custom Dashboards', description: 'Create custom dashboard views', category: 'Analytics', locked: false, enabled: false },
      { id: 'real_time_analytics', name: 'Real-Time Analytics', description: 'Live analytics and metrics', category: 'Analytics', locked: false, enabled: false },
      { id: 'predictive_analytics', name: 'Predictive Analytics', description: 'AI-powered predictions', category: 'Analytics', locked: false, enabled: false },



      // Core Business Features (Free for Basic, Standard, Premium)
      { id: 'pos', name: 'Point of Sale (POS)', description: 'Complete POS system for retail sales', category: 'Business', locked: false, enabled: true },




      // New Features
      { id: 'document_scanner', name: 'Document Scanner', description: 'Scan, store, and organize documents with OCR', category: 'Productivity', locked: false, enabled: false },
      { id: 'receipt_scanner', name: 'Receipt Scanner', description: 'Scan receipts and extract expense data automatically', category: 'Finance', locked: false, enabled: false },

    ];
  }

  /**
   * Get features for a specific plan
   */
  async getPlanFeatures(planId: SubscriptionPlan): Promise<Feature[]> {
    try {
      const planFeaturesDoc = await getDoc(doc(db, 'planFeatures', planId));
      const defaultFeatures = this.getDefaultFeaturesForPlan(planId);

      if (planFeaturesDoc.exists()) {
        const data = planFeaturesDoc.data();
        const storedFeatures = data.features || [];

        // Create a map of stored features by ID
        const storedFeatureMap = new Map<string, Feature>();
        storedFeatures.forEach((feature: Feature) => {
          storedFeatureMap.set(feature.id, feature);
        });

        // Merge with defaults: use stored feature if exists, otherwise use default
        // This ensures new features added to defaults are included even if not in Firestore
        const mergedFeatures = defaultFeatures.map(defaultFeature => {
          const storedFeature = storedFeatureMap.get(defaultFeature.id);
          if (storedFeature) {
            // Use stored feature, but ensure it has all required properties
            return {
              ...defaultFeature,
              ...storedFeature,
              id: defaultFeature.id, // Ensure ID matches
            };
          }
          return defaultFeature;
        });

        // Add any stored features that aren't in defaults (for backward compatibility)
        storedFeatures.forEach((feature: Feature) => {
          if (!mergedFeatures.find(f => f.id === feature.id)) {
            mergedFeatures.push(feature);
          }
        });

        // Remove duplicates by ID
        const uniqueFeatures = mergedFeatures.filter((feature: Feature, index: number, self: Feature[]) =>
          index === self.findIndex(f => f.id === feature.id)
        );

        return uniqueFeatures;
      }

      // Return default features if not configured
      return defaultFeatures;
    } catch (error) {
      console.error('Error getting plan features:', error);
      return this.getDefaultFeaturesForPlan(planId);
    }
  }

  /**
   * Get default features for a plan
   */
  getDefaultFeaturesForPlan(planId: SubscriptionPlan): Feature[] {
    const allFeatures = this.getAllAvailableFeatures();

    // Default feature assignments - STRICT: Only features listed here are accessible
    // Free plan users CANNOT access subscription-based features
    const defaultAssignments: Record<SubscriptionPlan, string[]> = {
      // Free plan: Only very basic features, NO subscription-based features
      free: ['invoices', 'clients', 'expenses', 'inventory', 'reports'],
      // Basic plan: Core features but NO advanced/subscription features
      // POS and Payroll Management are FREE for Basic, Standard, and Premium plans
      basic: ['invoices', 'clients', 'expenses', 'inventory', 'reports', 'tasks', 'notes', 'calendar', 'workflows', 'file_manager', 'time_tracking', 'projects', 'crm', 'budgeting', 'documents', 'notifications', 'orders', 'product_pages', 'device_management', 'login_history', 'security_alerts', 'session_management', 'password_policy', 'account_recovery', 'data_backup', 'brute_force_protection', 'rate_limiting', 'content_security_policy', 'help_center', 'changelog', 'video_tutorials', 'customer_portal', 'comments', 'tags', 'templates', 'data_export', 'data_import', 'mobile_app', 'desktop_app', 'pos'],
      // Standard plan: Includes advanced analytics
      standard: ['invoices', 'clients', 'expenses', 'inventory', 'reports', 'advanced_analytics', 'custom_branding', 'tasks', 'notes', 'calendar', 'workflows', 'time_tracking', 'projects', 'crm', 'budgeting', 'documents', 'notifications', 'orders', 'product_pages', 'search', 'text_analysis', 'device_management', 'login_history', 'security_alerts', 'session_management', 'password_policy', 'account_recovery', 'data_backup', 'brute_force_protection', 'rate_limiting', 'content_security_policy', 'help_center', 'changelog', 'video_tutorials', 'customer_portal', 'comments', 'tags', 'templates', 'data_export', 'data_import', 'mobile_app', 'desktop_app', 'pos', 'document_scanner', 'receipt_scanner'],
      // Premium plan: All features
      premium: ['invoices', 'clients', 'expenses', 'inventory', 'reports', 'advanced_analytics', 'custom_branding', 'advanced_ai', 'tasks', 'notes', 'calendar', 'workflows', 'time_tracking', 'projects', 'crm', 'budgeting', 'documents', 'notifications', 'orders', 'product_pages', 'search', 'text_analysis', 'audit_logs', 'sso', 'data_encryption', 'device_management', 'login_history', 'security_alerts', 'session_management', 'ip_whitelisting', 'password_policy', 'account_recovery', 'data_backup', 'brute_force_protection', 'rate_limiting', 'content_security_policy', 'help_center', 'changelog', 'video_tutorials', 'customer_portal', 'comments', 'tags', 'templates', 'data_export', 'data_import', 'mobile_app', 'desktop_app', 'gdpr_compliance', 'pos', 'document_scanner', 'receipt_scanner'],
    };

    const enabledFeatureIds = defaultAssignments[planId] || [];

    // Map features and remove duplicates by ID
    const featureMap = new Map<string, Feature>();

    allFeatures.forEach(feature => {
      if (!featureMap.has(feature.id)) {
        featureMap.set(feature.id, {
          ...feature,
          enabled: enabledFeatureIds.includes(feature.id),
        });
      }
    });

    return Array.from(featureMap.values());
  }

  /**
   * Update features for a plan
   */
  async updatePlanFeatures(
    planId: SubscriptionPlan,
    features: Feature[],
    updatedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Remove duplicates by ID before saving
      const uniqueFeatures = features.filter((feature, index, self) =>
        index === self.findIndex(f => f.id === feature.id)
      );

      await setDoc(doc(db, 'planFeatures', planId), {
        planId,
        features: uniqueFeatures,
        updatedAt: serverTimestamp(),
        updatedBy,
      });

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to update plan features' };
    }
  }

  /**
   * Toggle feature for a plan
   */
  async toggleFeature(
    planId: SubscriptionPlan,
    featureId: string,
    enabled: boolean,
    updatedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const features = await this.getPlanFeatures(planId);
      const updatedFeatures = features.map(f =>
        f.id === featureId ? { ...f, enabled } : f
      );

      return await this.updatePlanFeatures(planId, updatedFeatures, updatedBy);
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to toggle feature' };
    }
  }

  /**
   * Lock/unlock feature for a plan
   */
  async lockFeature(
    planId: SubscriptionPlan,
    featureId: string,
    locked: boolean,
    updatedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const features = await this.getPlanFeatures(planId);
      const updatedFeatures = features.map(f =>
        f.id === featureId ? { ...f, locked } : f
      );

      return await this.updatePlanFeatures(planId, updatedFeatures, updatedBy);
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to lock feature' };
    }
  }

  /**
   * Add new feature to a plan
   */
  async addFeatureToPlan(
    planId: SubscriptionPlan,
    feature: Feature,
    updatedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const features = await this.getPlanFeatures(planId);

      // Check if feature already exists
      if (features.find(f => f.id === feature.id)) {
        return { success: false, error: 'Feature already exists in this plan' };
      }

      const updatedFeatures = [...features, feature];
      return await this.updatePlanFeatures(planId, updatedFeatures, updatedBy);
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to add feature' };
    }
  }

  /**
   * Remove feature from a plan
   */
  async removeFeatureFromPlan(
    planId: SubscriptionPlan,
    featureId: string,
    updatedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const features = await this.getPlanFeatures(planId);
      const updatedFeatures = features.filter(f => f.id !== featureId);

      return await this.updatePlanFeatures(planId, updatedFeatures, updatedBy);
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to remove feature' };
    }
  }

  /**
   * Check if user has access to a feature based on their plan
   */
  async hasFeatureAccess(userId: string, featureId: string): Promise<boolean> {
    try {
      // FIRST: Check if user is super admin - super admins have access to ALL features
      const isSuperAdmin = await superAdminService.isSuperAdmin(userId);
      if (isSuperAdmin) {
        console.log(`[FeatureManagement] Super admin detected - granting access to feature: ${featureId}`);
        return true; // Super admins have access to everything
      }

      // For staff/customer users, check their owner's plan instead
      let planUserId = userId;
      try {
        const userRole = await roleService.getUserRole(userId);
        if (userRole === 'staff' || userRole === 'customer') {
          const ownerId = await roleService.getOwnerId(userId);
          if (ownerId) {
            console.log(`[FeatureManagement] User ${userId} is ${userRole}, checking owner ${ownerId}'s plan for feature: ${featureId}`);
            planUserId = ownerId;
          }
        }
      } catch (error) {
        console.error('[FeatureManagement] Error checking user role:', error);
        // Continue with user's own plan if role check fails
      }

      // Get user's (or owner's) current plan (defaults to 'free' if no subscription)
      const plan = await subscriptionService.getCurrentPlan(planUserId);
      const features = await this.getPlanFeatures(plan);

      // Find the feature in the plan's feature list
      const feature = features.find(f => f.id === featureId);

      // If feature not found in plan, user doesn't have access
      if (!feature) {
        return false;
      }

      // Feature must be enabled and not locked
      // This ensures subscription-based features are locked for free plan users
      return feature.enabled && !feature.locked;
    } catch (error) {
      console.error('Error checking feature access:', error);
      // On error, deny access (fail closed for security)
      // Users should have proper subscription to access features
      return false;
    }
  }
}

export default new FeatureManagementService();

