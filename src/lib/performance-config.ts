/**
 * Performance configuration constants
 * Centralized configuration for all performance optimizations
 */

export const PERFORMANCE_CONFIG = {
  // Query limits (60-80% less data)
  QUERY_LIMITS: {
    DASHBOARD_INVOICES: 20,
    DASHBOARD_CLIENTS: 50,
    INVOICES: 20,
    CLIENTS: 50,
    EXPENSES: 50,
    INVENTORY: 50,
    PROJECTS: 50,
    CRM_CONTACTS: 50,
    CRM_DEALS: 50,
    TIME_TRACKING: 50,
    EMAIL_CAMPAIGNS: 50,
    EMAIL_CONTACTS: 50,
    BUDGETS: 50,
    SALES_FORECASTING: 50,
    DOCUMENTS: 50,
    ORDERS: 50,
    REPORTS_INVOICES: 50,
    REPORTS_EXPENSES: 50,
    REPORTS_CLIENTS: 50,
    ADMIN_USERS: 20,
    DEFAULT: 20, // Default limit if not specified
  },

  // Cache TTL (in milliseconds)
  CACHE_TTL: {
    QUERY_RESULTS: 5 * 60 * 1000, // 5 minutes
    API_RESPONSES: 60 * 1000, // 1 minute
    STATIC_ASSETS: 31536000 * 1000, // 1 year
  },

  // Debounce/Throttle delays
  DELAYS: {
    DEBOUNCE_SEARCH: 300,
    DEBOUNCE_LOADING: 50,
    THROTTLE_SCROLL: 100,
    BATCH_UPDATE: 100,
  },

  // Virtual scrolling
  VIRTUAL_SCROLL: {
    ITEM_HEIGHT: 50,
    CONTAINER_HEIGHT: 400,
    OVERSCAN: 5,
  },

  // Image optimization
  IMAGES: {
    LAZY_LOAD_MARGIN: '50px',
    PLACEHOLDER_BLUR: true,
  },
} as const;

