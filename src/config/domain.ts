/**
 * Domain Configuration
 * Centralized domain configuration for all platforms
 */

export const DOMAIN_CONFIG = {
  // Production domain
  PRODUCTION: 'blizflow.online',

  // Development domain
  DEVELOPMENT: 'localhost:3000',

  // Base URLs
  BASE_URL: process.env.NEXT_PUBLIC_APP_URL || (process.env.NODE_ENV === 'production'
    ? 'https://blizflow.online'
    : `http://${process.env.NEXT_PUBLIC_DEV_HOST || 'localhost:3000'}`),

  // API endpoints
  API: {
    BASE: `${process.env.NEXT_PUBLIC_APP_URL || (process.env.NODE_ENV === 'production'
      ? 'https://blizflow.online'
      : `http://${process.env.NEXT_PUBLIC_DEV_HOST || 'localhost:3000'}`)}/api`,
    AUTH: '/api/auth',
    INVOICES: '/api/invoices',
    CLIENTS: '/api/clients',
    PRODUCTS: '/api/products',
    ORDERS: '/api/orders',
    EXPENSES: '/api/expenses',
    REPORTS: '/api/reports',
  },

  // Deep linking
  DEEP_LINK: {
    SCHEME: 'blizflow',
    HOST: 'blizflow.online',
  },

  // WebSocket (if needed)
  WEBSOCKET: process.env.NODE_ENV === 'production'
    ? 'wss://blizflow.online'
    : 'ws://localhost:3000',
};

export default DOMAIN_CONFIG;

