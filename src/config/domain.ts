/**
 * Domain Configuration
 * Centralized domain configuration for all platforms
 */

export const PRODUCTION_HOST = 'bizflow.subhanh.com';
export const PRODUCTION_ORIGIN = `https://${PRODUCTION_HOST}`;

const baseUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || (process.env.NODE_ENV === 'production'
  ? PRODUCTION_ORIGIN
  : `http://${process.env.NEXT_PUBLIC_DEV_HOST || 'localhost:3000'}`)).replace(/\/+$/, '');

export const DOMAIN_CONFIG = {
  // Production domain
  PRODUCTION: PRODUCTION_HOST,

  // Development domain
  DEVELOPMENT: 'localhost:3000',

  // Base URLs
  BASE_URL: baseUrl,

  // API endpoints
  API: {
    BASE: `${baseUrl}/api`,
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
    HOST: PRODUCTION_HOST,
  },

  // WebSocket (if needed)
  WEBSOCKET: process.env.NODE_ENV === 'production'
    ? `wss://${PRODUCTION_HOST}`
    : 'ws://localhost:3000',
};

export default DOMAIN_CONFIG;

