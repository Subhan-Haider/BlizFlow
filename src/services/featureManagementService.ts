import roleService from './roleService';
import superAdminService from './superAdminService';

export interface Feature {
  id: string;
  name: string;
  description: string;
  category: string;
  locked: boolean;
  enabled: boolean;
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
      { id: 'advanced_analytics', name: 'Advanced Analytics', description: 'Advanced reporting and analytics', category: 'Analytics', locked: false, enabled: true },
      { id: 'custom_branding', name: 'Custom Branding', description: 'Customize app branding', category: 'Branding', locked: false, enabled: true },

      // Premium Features
      { id: 'advanced_ai', name: 'Advanced Automation Features', description: 'Automated tools and insights', category: 'Automation', locked: false, enabled: true },

      // Additional Features
      { id: 'time_tracking', name: 'Time Tracking', description: 'Track work hours', category: 'Productivity', locked: false, enabled: true },
      { id: 'projects', name: 'Projects', description: 'Project management', category: 'Productivity', locked: false, enabled: true },
      { id: 'crm', name: 'CRM', description: 'Customer relationship management', category: 'Sales', locked: false, enabled: true },
      { id: 'email_marketing', name: 'Email Marketing', description: 'Email campaigns', category: 'Marketing', locked: false, enabled: true },
      { id: 'budgeting', name: 'Budgeting', description: 'Budget planning and tracking', category: 'Finance', locked: false, enabled: true },
      { id: 'sales_forecasting', name: 'Sales Forecasting', description: 'Predict future sales', category: 'Analytics', locked: false, enabled: true },
      { id: 'notifications', name: 'Push Notifications', description: 'Real-time notifications', category: 'Communication', locked: false, enabled: true },
      { id: 'orders', name: 'Orders', description: 'Order management', category: 'Sales', locked: false, enabled: true },
      { id: 'product_pages', name: 'Product Pages', description: 'Custom product pages', category: 'E-commerce', locked: false, enabled: true },
      { id: 'search', name: 'Smart Search', description: 'Advanced search functionality', category: 'Productivity', locked: false, enabled: true },
      { id: 'text_analysis', name: 'Text Analysis', description: 'Automated text analysis', category: 'Automation', locked: false, enabled: true },

      // New Productivity Features
      { id: 'tasks', name: 'Task Management', description: 'Create and manage tasks and to-dos', category: 'Productivity', locked: false, enabled: true },
      { id: 'notes', name: 'Notes & Quick Notes', description: 'Take notes and save quick reminders', category: 'Productivity', locked: false, enabled: true },
      { id: 'calendar', name: 'Calendar & Events', description: 'Schedule events and manage calendar', category: 'Productivity', locked: false, enabled: true },
      { id: 'workflows', name: 'Workflow Automation', description: 'Automate business workflows', category: 'Automation', locked: false, enabled: true },
      { id: 'tags', name: 'Tags & Categories', description: 'Organize items with tags and categories', category: 'Organization', locked: false, enabled: true },
      { id: 'templates', name: 'Templates Library', description: 'Access pre-built templates', category: 'Productivity', locked: false, enabled: true },

      // Communication Features

      { id: 'comments', name: 'Comments', description: 'Add simple notes and comments', category: 'Communication', locked: false, enabled: true },


      // Advanced Features
      { id: 'advanced_reports', name: 'Advanced Reports', description: 'Custom report builder with charts', category: 'Analytics', locked: false, enabled: true },
      { id: 'data_export', name: 'Data Export', description: 'Export data in multiple formats', category: 'Data', locked: false, enabled: true },
      { id: 'data_import', name: 'Data Import', description: 'Import data from CSV, Excel, etc.', category: 'Data', locked: false, enabled: true },


      // Customer Features
      { id: 'customer_portal', name: 'Customer Portal', description: 'Self-service portal for customers', category: 'Customer', locked: false, enabled: true },


      // Mobile & Desktop
      { id: 'mobile_app', name: 'Mobile App', description: 'Native mobile app access', category: 'Access', locked: false, enabled: true },
      { id: 'desktop_app', name: 'Desktop App', description: 'Native desktop application', category: 'Access', locked: false, enabled: true },
      { id: 'offline_mode', name: 'Offline Mode', description: 'Work offline and sync later', category: 'Access', locked: false, enabled: true },

      // Help & Support
      { id: 'help_center', name: 'Help Center', description: 'Knowledge base and help articles', category: 'Support', locked: false, enabled: true },

      { id: 'video_tutorials', name: 'Video Tutorials', description: 'Step-by-step video guides', category: 'Support', locked: false, enabled: true },
      { id: 'changelog', name: 'Changelog', description: 'View latest updates and features', category: 'Support', locked: false, enabled: true },

      // Security & Compliance
      { id: 'audit_logs', name: 'Audit Logs', description: 'Track all system changes', category: 'Security', locked: false, enabled: true },
      { id: 'sso', name: 'Single Sign-On (SSO)', description: 'Enterprise SSO integration', category: 'Security', locked: false, enabled: true },
      { id: 'gdpr_compliance', name: 'GDPR Compliance', description: 'GDPR compliance tools', category: 'Security', locked: false, enabled: true },
      { id: 'data_encryption', name: 'Data Encryption', description: 'End-to-end data encryption', category: 'Security', locked: false, enabled: true },
      { id: 'device_management', name: 'Device Management', description: 'Manage and monitor trusted devices', category: 'Security', locked: false, enabled: true },
      { id: 'login_history', name: 'Login History', description: 'View login history and suspicious activity', category: 'Security', locked: false, enabled: true },
      { id: 'api_keys', name: 'API Keys Management', description: 'Generate and manage API keys', category: 'Security', locked: false, enabled: true },
      { id: 'security_alerts', name: 'Security Alerts', description: 'Real-time security notifications', category: 'Security', locked: false, enabled: true },
      { id: 'session_management', name: 'Session Management', description: 'Manage active sessions and devices', category: 'Security', locked: false, enabled: true },
      { id: 'ip_whitelisting', name: 'IP Whitelisting', description: 'Restrict access to specific IP addresses', category: 'Security', locked: false, enabled: true },
      { id: 'password_policy', name: 'Password Policy', description: 'Enforce strong password requirements', category: 'Security', locked: false, enabled: true },
      { id: 'account_recovery', name: 'Account Recovery', description: 'Secure account recovery options', category: 'Security', locked: false, enabled: true },
      { id: 'data_backup', name: 'Data Backup & Recovery', description: 'Automated backups and recovery', category: 'Security', locked: false, enabled: true },
      { id: 'vpn_detection', name: 'VPN Detection', description: 'Detect and log VPN usage', category: 'Security', locked: false, enabled: true },
      { id: 'geolocation_tracking', name: 'Geolocation Tracking', description: 'Track login locations', category: 'Security', locked: false, enabled: true },
      { id: 'brute_force_protection', name: 'Brute Force Protection', description: 'Protect against brute force attacks', category: 'Security', locked: false, enabled: true },
      { id: 'rate_limiting', name: 'Rate Limiting', description: 'Limit API and login attempts', category: 'Security', locked: false, enabled: true },
      { id: 'content_security_policy', name: 'Content Security Policy', description: 'CSP headers and XSS protection', category: 'Security', locked: false, enabled: true },
      { id: 'security_scanning', name: 'Security Scanning', description: 'Automated security vulnerability scanning', category: 'Security', locked: false, enabled: true },
      { id: 'compliance_reporting', name: 'Compliance Reporting', description: 'Generate compliance reports (SOC2, ISO)', category: 'Security', locked: false, enabled: true },

      // Advanced Analytics
      { id: 'custom_dashboards', name: 'Custom Dashboards', description: 'Create custom dashboard views', category: 'Analytics', locked: false, enabled: true },
      { id: 'real_time_analytics', name: 'Real-Time Analytics', description: 'Live analytics and metrics', category: 'Analytics', locked: false, enabled: true },
      { id: 'predictive_analytics', name: 'Predictive Analytics', description: 'Automated predictions', category: 'Analytics', locked: false, enabled: true },



      // Core Business Features
      { id: 'pos', name: 'Point of Sale (POS)', description: 'Complete POS system for retail sales', category: 'Business', locked: false, enabled: true },




      // New Features
      { id: 'document_scanner', name: 'Document Scanner', description: 'Scan, store, and organize documents with OCR', category: 'Productivity', locked: false, enabled: true },
      { id: 'receipt_scanner', name: 'Receipt Scanner', description: 'Scan receipts and extract expense data automatically', category: 'Finance', locked: false, enabled: true },

    ];
  }

  /** Resolve feature access using the account role and explicitly assigned permissions. */
  async hasFeatureAccess(userId: string, featureId: string): Promise<boolean> {
    try {
      if (await superAdminService.isSuperAdmin(userId)) return true;
      if (featureId === 'admin') return false;

      const role = await roleService.getUserRole(userId);
      if (role === 'owner' || role === 'admin') return true;
      if (role !== 'staff' && role !== 'customer') return false;

      const permissionService = (await import('./permissionService')).default;
      const access = await permissionService.getUserPermissions(userId);
      return !!access && access.permissions.some((permission) => permission === featureId) &&
        !access.deniedPermissions?.some((permission) => permission === featureId);
    } catch (error) {
      console.error('Error checking feature access:', error);
      return false;
    }
  }
}

export default new FeatureManagementService();
