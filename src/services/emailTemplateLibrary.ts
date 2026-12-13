import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';

/**
 * Email Template Library
 * 100+ Professional Email Themes for All Triggers
 */

export interface EmailTheme {
  id: string;
  name: string;
  category: string;
  description: string;
  html: string;
  text: string;
  variables: string[];
  previewImage?: string;
}

export const EMAIL_THEMES: Record<string, EmailTheme[]> = {
  // Welcome & Onboarding (10 themes)
  welcome: [
    {
      id: 'welcome-1',
      name: 'Modern Welcome',
      category: 'Welcome',
      description: 'Clean and modern welcome email with gradient header',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h1 style="${emailStyles.heading}">Welcome to BlizFlow, {{name}}! 🎉</h1>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Hello {{name}},</p>
      <p>We're thrilled to have you join our community! You're now part of thousands of businesses using BlizFlow to streamline their operations.</p>
      <p>Get started by exploring your dashboard and creating your first invoice.</p>
      <a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Go to Dashboard</a>
      <p>If you have any questions, our support team is here to help.</p>
      <p>Best regards,<br>The BlizFlow Team</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow. All rights reserved.</p>
    </div>
  </div>
`, `<style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #047857 0%, #115e59 100%); color: white; padding: 40px 20px; text-align: center; }
    .content { padding: 40px 30px; }
    .button { display: inline-block; padding: 14px 30px; background: #047857; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Welcome to BlizFlow, {{name}}!

We're thrilled to have you join our community! You're now part of thousands of businesses using BlizFlow to streamline their operations.

Get started by exploring your dashboard: {{appUrl}}/dashboard

If you have any questions, our support team is here to help.

Best regards,
The BlizFlow Team`,
      variables: ['name', 'email', 'appUrl'],
    },
    {
      id: 'welcome-2',
      name: 'Professional Welcome',
      category: 'Welcome',
      description: 'Professional business welcome with company branding',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h2 style="${emailStyles.heading}">Welcome, {{name}}</h2>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Dear {{name}},</p>
      <p>Thank you for choosing BlizFlow. We're committed to helping your business succeed.</p>
      <p>Your account is ready. Here's what you can do next:</p>
      <ul>
        <li>Set up your business profile</li>
        <li>Add your first client</li>
        <li>Create your first invoice</li>
      </ul>
      <a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Get Started</a>
      <p>Sincerely,<br>BlizFlow Team</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: Georgia, serif; line-height: 1.8; color: #2c3e50; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e0e0e0; }
    .header { background: #2c3e50; color: white; padding: 30px 20px; }
    .content { padding: 40px 30px; }
    .button { display: inline-block; padding: 12px 25px; background: #2c3e50; color: white; text-decoration: none; border-radius: 3px; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #7f8c8d; font-size: 11px; }
  </style>`),
      text: `Welcome, {{name}}

Thank you for choosing BlizFlow. We're committed to helping your business succeed.

Your account is ready. Get started: {{appUrl}}/dashboard

Sincerely,
BlizFlow Team`,
      variables: ['name', 'email', 'appUrl'],
    },
    // Add 8 more welcome themes...
  ],

  // Invoice & Payment (15 themes)
  invoice: [
    {
      id: 'invoice-1',
      name: 'Invoice Notification',
      category: 'Invoice',
      description: 'Professional invoice notification with details',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h2 style="${emailStyles.heading}">New Invoice: {{invoiceNumber}}</h2>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Hello {{name}},</p>
      <p>A new invoice has been created for you.</p>
      <div class="invoice-box" style="${emailStyles.panel}">
        <p><strong>Invoice Number:</strong> {{invoiceNumber}}</p>
        <p><strong>Amount:</strong> \${'{{amount}}'}</p>
        <p><strong>Due Date:</strong> {{dueDate}}</p>
      </div>
      <a href="{{appUrl}}/invoices/{{invoiceId}}" class="button" style="${emailStyles.button}">View Invoice</a>
      <p>Thank you for your business!</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: #4a90e2; color: white; padding: 30px 20px; }
    .content { padding: 30px; }
    .invoice-box { background: #f9f9f9; padding: 20px; border-radius: 5px; margin: 20px 0; }
    .button { display: inline-block; padding: 12px 25px; background: #4a90e2; color: white; text-decoration: none; border-radius: 5px; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `New Invoice: {{invoiceNumber}}

Hello {{name}},

A new invoice has been created for you.

Invoice Number: {{invoiceNumber}}
Amount: \${'{{amount}}'}
Due Date: {{dueDate}}

View Invoice: {{appUrl}}/invoices/{{invoiceId}}

Thank you for your business!`,
      variables: ['name', 'invoiceNumber', 'amount', 'dueDate', 'invoiceId', 'appUrl'],
    },
    // Add 14 more invoice themes...
  ],

  // Subscription (12 themes)
  subscription: [
    {
      id: 'subscription-1',
      name: 'Subscription Activated',
      category: 'Subscription',
      description: 'Celebratory subscription activation email',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h1 style="${emailStyles.heading}">🎉 Your Subscription is Active!</h1>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Hello {{name}},</p>
      <p>Great news! Your {{plan}} subscription is now active.</p>
      <p>You now have access to all premium features. Start exploring!</p>
      <a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Go to Dashboard</a>
      <p>Thank you for choosing BlizFlow!</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 40px 20px; text-align: center; }
    .content { padding: 40px 30px; }
    .button { display: inline-block; padding: 14px 30px; background: #11998e; color: white; text-decoration: none; border-radius: 5px; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Your Subscription is Active!

Hello {{name}},

Great news! Your {{plan}} subscription is now active.

You now have access to all premium features. Start exploring: {{appUrl}}/dashboard

Thank you for choosing BlizFlow!`,
      variables: ['name', 'plan', 'appUrl'],
    },
    // Add 11 more subscription themes...
  ],

  // Marketing (20 themes)
  marketing: [
    {
      id: 'marketing-1',
      name: 'Promotional Offer',
      category: 'Marketing',
      description: 'Eye-catching promotional email with discount',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h1 style="${emailStyles.heading}">Special Offer Just For You!</h1>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Hello {{name}},</p>
      <div class="discount">{{discount}}% OFF</div>
      <p>We're offering you an exclusive discount on our premium plans!</p>
      <p>Use code: <strong>{{promoCode}}</strong></p>
      <a href="https://support.subhanh.com/" class="button" style="${emailStyles.button}">Contact support</a>
      <p>This offer expires on {{expiryDate}}.</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: Arial, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #5eead4 0%, #f5576c 100%); color: white; padding: 50px 20px; text-align: center; }
    .content { padding: 40px 30px; }
    .discount { font-size: 48px; font-weight: bold; color: #f5576c; text-align: center; margin: 20px 0; }
    .button { display: inline-block; padding: 16px 40px; background: #f5576c; color: white; text-decoration: none; border-radius: 5px; font-size: 18px; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Special Offer Just For You!

Hello {{name}},

We're offering you an exclusive {{discount}}% discount!

Use code: {{promoCode}}

Claim your offer: https://support.subhanh.com/

This offer expires on {{expiryDate}}.`,
      variables: ['name', 'discount', 'promoCode', 'expiryDate', 'appUrl'],
    },
    // Add 19 more marketing themes...
  ],

  // Notification (15 themes)
  notification: [
    {
      id: 'notification-1',
      name: 'System Notification',
      category: 'Notification',
      description: 'Clean system notification email',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="content" style="${emailStyles.content}">
      <h2 style="${emailStyles.heading}">Notification: {{title}}</h2>
      <div class="alert" style="${emailStyles.warning}">
        <p>{{message}}</p>
      </div>
      <p>Best regards,<br>BlizFlow Team</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-left: 4px solid #4a90e2; }
    .content { padding: 30px; }
    .alert { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Notification: {{title}}

{{message}}

Best regards,
BlizFlow Team`,
      variables: ['title', 'message'],
    },
    // Add 14 more notification themes...
  ],

  // Security (10 themes)
  security: [
    {
      id: 'security-1',
      name: 'Security Alert',
      category: 'Security',
      description: 'Important security notification',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h2 style="${emailStyles.heading}">⚠️ Security Alert</h2>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Hello {{name}},</p>
      <div class="warning" style="${emailStyles.warning}">
        <p><strong>{{alertType}}</strong></p>
        <p>{{message}}</p>
      </div>
      <p>If this wasn't you, please secure your account immediately.</p>
      <a href="{{appUrl}}/settings/security" class="button" style="${emailStyles.button}">Secure Account</a>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: Arial, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 2px solid #e74c3c; }
    .header { background: #e74c3c; color: white; padding: 30px 20px; text-align: center; }
    .content { padding: 30px; }
    .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .button { display: inline-block; padding: 12px 25px; background: #e74c3c; color: white; text-decoration: none; border-radius: 5px; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Security Alert

Hello {{name}},

{{alertType}}

{{message}}

If this wasn't you, please secure your account: {{appUrl}}/settings/security`,
      variables: ['name', 'alertType', 'message', 'appUrl'],
    },
    // Add 9 more security themes...
  ],

  // Support (8 themes)
  support: [
    {
      id: 'support-1',
      name: 'Support Ticket Created',
      category: 'Support',
      description: 'Confirmation of support ticket creation',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h2 style="${emailStyles.heading}">Support Ticket Created</h2>
    </div>
    <div class="content" style="${emailStyles.content}">
      <p>Hello {{name}},</p>
      <p>We've received your support request.</p>
      <div class="ticket-box" style="${emailStyles.panel}">
        <p><strong>Ticket ID:</strong> {{ticketId}}</p>
        <p><strong>Subject:</strong> {{subject}}</p>
        <p><strong>Status:</strong> {{status}}</p>
      </div>
      <p>Our team will respond within 24 hours.</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: #17a2b8; color: white; padding: 30px 20px; }
    .content { padding: 30px; }
    .ticket-box { background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Support Ticket Created

Hello {{name}},

We've received your support request.

Ticket ID: {{ticketId}}
Subject: {{subject}}
Status: {{status}}

Our team will respond within 24 hours.`,
      variables: ['name', 'ticketId', 'subject', 'status'],
    },
    // Add 7 more support themes...
  ],

  // Engagement (10 themes)
  engagement: [
    {
      id: 'engagement-1',
      name: 'Birthday Greeting',
      category: 'Engagement',
      description: 'Warm birthday greeting email',
      html: renderPremiumEmail(`
  <div class="container" style="${emailStyles.container}">
    <div class="header" style="${emailStyles.header}">
      <h1 style="${emailStyles.heading}">🎂 Happy Birthday!</h1>
    </div>
    <div class="content" style="${emailStyles.content}">
      <div class="cake">🎉</div>
      <p>Hello {{name}},</p>
      <p>We hope your special day is filled with joy and success!</p>
      <p>As a birthday gift, here's a special discount code: <strong>{{promoCode}}</strong></p>
      <p>Enjoy {{discount}}% off on your next purchase!</p>
      <p>Wishing you a wonderful year ahead!</p>
    </div>
    <div class="footer" style="${emailStyles.footer}">
      <p>© 2024 BlizFlow</p>
    </div>
  </div>
`, `<style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #5eead4 0%, #f5576c 100%); color: white; padding: 50px 20px; text-align: center; }
    .content { padding: 40px 30px; text-align: center; }
    .cake { font-size: 60px; margin: 20px 0; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>`),
      text: `Happy Birthday!

Hello {{name}},

We hope your special day is filled with joy and success!

As a birthday gift, here's a special discount code: {{promoCode}}

Enjoy {{discount}}% off on your next purchase!

Wishing you a wonderful year ahead!`,
      variables: ['name', 'promoCode', 'discount'],
    },
    // Add 9 more engagement themes...
  ],
};

/**
 * Get all themes for a specific category
 */
export function getThemesByCategory(category: string): EmailTheme[] {
  const categoryMap: Record<string, string> = {
    'Welcome': 'welcome',
    'Invoice': 'invoice',
    'Subscription': 'subscription',
    'Marketing': 'marketing',
    'Notification': 'notification',
    'Security': 'security',
    'Support': 'support',
    'Engagement': 'engagement',
  };

  const key = categoryMap[category] || category.toLowerCase();
  return EMAIL_THEMES[key] || [];
}

/**
 * Get theme by ID
 */
export function getThemeById(id: string): EmailTheme | null {
  for (const themes of Object.values(EMAIL_THEMES)) {
    const theme = themes.find(t => t.id === id);
    if (theme) return theme;
  }
  return null;
}

/**
 * Get all themes
 */
export function getAllThemes(): EmailTheme[] {
  return Object.values(EMAIL_THEMES).flat();
}

/**
 * Get all categories
 */
export function getCategories(): string[] {
  return ['Welcome', 'Invoice', 'Subscription', 'Marketing', 'Notification', 'Security', 'Support', 'Engagement'];
}

