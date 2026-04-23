/**
 * Route to Feature Mapping
 * Maps all routes to their required feature permissions
 * Used for route protection and menu filtering
 */

export const routeFeatureMap: Record<string, string> = {
  // Core Features
  '/dashboard': 'dashboard',
  '/invoices': 'invoices',
  '/clients': 'clients',
  '/reports': 'reports',

  // Business Features
  '/expenses': 'expenses',
  '/inventory': 'inventory',
  '/pos': 'pos',
  '/business': 'orders',
  '/crm': 'crm',



  // Productivity
  '/productivity': 'time_tracking',
  '/tasks': 'tasks',
  '/notes': 'notes',
  '/calendar': 'calendar',
  '/projects': 'projects',
  '/file-manager': 'file_manager',
  '/documents': 'documents',

  // Document & Scanning
  '/document-scanner': 'document_scanner',
  '/receipt-scanner': 'receipt_scanner',



  // AI & Automation
  '/ai-tools': 'ai_assistant',

  // Customer Portal
  '/customer-portal': 'customer_portal',




  // System (Always restricted for staff)
  '/settings': 'settings',
  '/admin': 'admin',
  '/subscription': 'billing',
};

/**
 * Get required feature for a route
 */
export function getRequiredFeature(pathname: string): string | null {
  // Check exact match first
  if (routeFeatureMap[pathname]) {
    return routeFeatureMap[pathname];
  }

  // Check if pathname starts with any route
  for (const [route, feature] of Object.entries(routeFeatureMap)) {
    if (pathname.startsWith(route + '/') || pathname === route) {
      return feature;
    }
  }

  return null;
}

/**
 * Check if route is always restricted (never accessible to staff)
 */
export function isAlwaysRestricted(pathname: string): boolean {
  const alwaysRestricted = [
    '/settings',
    '/admin',
    '/subscription',
  ];

  return alwaysRestricted.some(path => pathname.startsWith(path));
}

