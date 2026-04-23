/**
 * Email Template Generator
 * Generates 100+ professional email themes programmatically
 */

export interface EmailTheme {
  id: string;
  name: string;
  category: string;
  description: string;
  html: string;
  text: string;
  variables: string[];
  trigger?: string; // Associated trigger
}

// Base template styles
const TEMPLATE_STYLES = {
  modern: {
    header: 'background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; text-align: center;',
    button: 'display: inline-block; padding: 14px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0;',
    footer: 'background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px;',
  },
  professional: {
    header: 'background: #2c3e50; color: white; padding: 30px 20px;',
    button: 'display: inline-block; padding: 12px 25px; background: #2c3e50; color: white; text-decoration: none; border-radius: 3px;',
    footer: 'background: #f8f9fa; padding: 20px; text-align: center; color: #7f8c8d; font-size: 11px;',
  },
  colorful: {
    header: 'background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 50px 20px; text-align: center;',
    button: 'display: inline-block; padding: 16px 40px; background: #f5576c; color: white; text-decoration: none; border-radius: 5px; font-size: 18px;',
    footer: 'background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px;',
  },
  minimal: {
    header: 'background: #ffffff; color: #333; padding: 30px 20px; border-bottom: 2px solid #e0e0e0;',
    button: 'display: inline-block; padding: 12px 25px; background: #333; color: white; text-decoration: none; border-radius: 0;',
    footer: 'background: #ffffff; padding: 20px; text-align: center; color: #999; font-size: 11px; border-top: 1px solid #e0e0e0;',
  },
};

// Generate theme HTML
function generateThemeHTML(
  style: keyof typeof TEMPLATE_STYLES,
  headerContent: string,
  bodyContent: string,
  buttonText?: string,
  buttonUrl?: string
): string {
  const styles = TEMPLATE_STYLES[style];
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { ${styles.header} }
    .content { padding: 40px 30px; }
    .button { ${styles.button} }
    .footer { ${styles.footer} }
    .highlight { background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107; }
    .info-box { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .success-box { background: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745; }
    .warning-box { background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107; }
    .error-box { background: #f8d7da; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #dc3545; }
    @media only screen and (max-width: 600px) {
      .container { width: 100% !important; }
      .content { padding: 20px !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      ${headerContent}
    </div>
    <div class="content">
      ${bodyContent}
      ${buttonText && buttonUrl ? `<a href="${buttonUrl}" class="button">${buttonText}</a>` : ''}
    </div>
    <div class="footer">
      <p>© 2024 BlizFlow. All rights reserved.</p>
      <p>This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>`;
}

// Generate all themes
export function generateAllThemes(): EmailTheme[] {
  const themes: EmailTheme[] = [];

  // WELCOME THEMES (15 themes)
  const welcomeThemes = [
    { id: 'welcome-1', name: 'Modern Welcome', style: 'modern' as const, emoji: '🎉' },
    { id: 'welcome-2', name: 'Professional Welcome', style: 'professional' as const, emoji: '👋' },
    { id: 'welcome-3', name: 'Colorful Welcome', style: 'colorful' as const, emoji: '✨' },
    { id: 'welcome-4', name: 'Minimal Welcome', style: 'minimal' as const, emoji: '🚀' },
    { id: 'welcome-5', name: 'Friendly Welcome', style: 'modern' as const, emoji: '😊' },
    { id: 'welcome-6', name: 'Business Welcome', style: 'professional' as const, emoji: '💼' },
    { id: 'welcome-7', name: 'Energetic Welcome', style: 'colorful' as const, emoji: '⚡' },
    { id: 'welcome-8', name: 'Simple Welcome', style: 'minimal' as const, emoji: '📧' },
    { id: 'welcome-9', name: 'Premium Welcome', style: 'professional' as const, emoji: '👑' },
    { id: 'welcome-10', name: 'Creative Welcome', style: 'colorful' as const, emoji: '🎨' },
    { id: 'welcome-11', name: 'Clean Welcome', style: 'minimal' as const, emoji: '✨' },
    { id: 'welcome-12', name: 'Warm Welcome', style: 'modern' as const, emoji: '🔥' },
    { id: 'welcome-13', name: 'Corporate Welcome', style: 'professional' as const, emoji: '🏢' },
    { id: 'welcome-14', name: 'Vibrant Welcome', style: 'colorful' as const, emoji: '🌈' },
    { id: 'welcome-15', name: 'Elegant Welcome', style: 'minimal' as const, emoji: '💎' },
  ];

  welcomeThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Welcome',
      description: `${theme.name} email template`,
      trigger: 'user_signup',
      html: generateThemeHTML(
        theme.style,
        `<h1>Welcome to BlizFlow, {{name}}! ${theme.emoji}</h1>`,
        `
        <p>Hello {{name}},</p>
        <p>We're thrilled to have you join our community! You're now part of thousands of businesses using BlizFlow to streamline their operations.</p>
        <p>Get started by exploring your dashboard and creating your first invoice.</p>
        <p>If you have any questions, our support team is here to help.</p>
        <p>Best regards,<br>The BlizFlow Team</p>
        `,
        'Go to Dashboard',
        '{{appUrl}}/dashboard'
      ),
      text: `Welcome to BlizFlow, {{name}}!

We're thrilled to have you join our community! You're now part of thousands of businesses using BlizFlow to streamline their operations.

Get started: {{appUrl}}/dashboard

Best regards,
The BlizFlow Team`,
      variables: ['name', 'email', 'appUrl'],
    });
  });

  // INVOICE THEMES (15 themes)
  const invoiceThemes = [
    { id: 'invoice-1', name: 'Invoice Notification', style: 'professional' as const },
    { id: 'invoice-2', name: 'Invoice Created', style: 'modern' as const },
    { id: 'invoice-3', name: 'Invoice Paid', style: 'colorful' as const },
    { id: 'invoice-4', name: 'Invoice Overdue', style: 'minimal' as const },
    { id: 'invoice-5', name: 'Payment Reminder', style: 'professional' as const },
    { id: 'invoice-6', name: 'Invoice Summary', style: 'modern' as const },
    { id: 'invoice-7', name: 'Payment Received', style: 'colorful' as const },
    { id: 'invoice-8', name: 'Invoice Details', style: 'minimal' as const },
    { id: 'invoice-9', name: 'Payment Confirmation', style: 'professional' as const },
    { id: 'invoice-10', name: 'Invoice Alert', style: 'modern' as const },
    { id: 'invoice-11', name: 'Payment Success', style: 'colorful' as const },
    { id: 'invoice-12', name: 'Invoice Statement', style: 'minimal' as const },
    { id: 'invoice-13', name: 'Payment Due', style: 'professional' as const },
    { id: 'invoice-14', name: 'Invoice Update', style: 'modern' as const },
    { id: 'invoice-15', name: 'Payment Notification', style: 'colorful' as const },
  ];

  invoiceThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Invoice',
      description: `${theme.name} email template`,
      trigger: 'invoice_created',
      html: generateThemeHTML(
        theme.style,
        `<h2>Invoice: {{invoiceNumber}}</h2>`,
        `
        <p>Hello {{name}},</p>
        <div class="info-box">
          <p><strong>Invoice Number:</strong> {{invoiceNumber}}</p>
          <p><strong>Amount:</strong> ${'${{amount}}'}</p>
          <p><strong>Due Date:</strong> {{dueDate}}</p>
        </div>
        <p>Thank you for your business!</p>
        `,
        'View Invoice',
        '{{appUrl}}/invoices/{{invoiceId}}'
      ),
      text: `Invoice: {{invoiceNumber}}

Hello {{name}},

Invoice Number: {{invoiceNumber}}
Amount: ${'${{amount}}'}
Due Date: {{dueDate}}

View Invoice: {{appUrl}}/invoices/{{invoiceId}}

Thank you for your business!`,
      variables: ['name', 'invoiceNumber', 'amount', 'dueDate', 'invoiceId', 'appUrl'],
    });
  });

  // SUBSCRIPTION THEMES (15 themes)
  const subscriptionThemes = [
    { id: 'subscription-1', name: 'Subscription Activated', style: 'colorful' as const, emoji: '🎉' },
    { id: 'subscription-2', name: 'Subscription Expired', style: 'minimal' as const, emoji: '⚠️' },
    { id: 'subscription-3', name: 'Trial Ending', style: 'modern' as const, emoji: '⏰' },
    { id: 'subscription-4', name: 'Renewal Reminder', style: 'professional' as const, emoji: '📅' },
    { id: 'subscription-5', name: 'Free Subscription', style: 'colorful' as const, emoji: '🎁' },
    { id: 'subscription-6', name: 'Plan Upgrade', style: 'modern' as const, emoji: '⬆️' },
    { id: 'subscription-7', name: 'Plan Downgrade', style: 'minimal' as const, emoji: '⬇️' },
    { id: 'subscription-8', name: 'Payment Failed', style: 'professional' as const, emoji: '❌' },
    { id: 'subscription-9', name: 'Payment Success', style: 'colorful' as const, emoji: '✅' },
    { id: 'subscription-10', name: 'Cancellation', style: 'minimal' as const, emoji: '👋' },
    { id: 'subscription-11', name: 'Reactivated', style: 'modern' as const, emoji: '🔄' },
    { id: 'subscription-12', name: 'Expiration Warning', style: 'professional' as const, emoji: '⚠️' },
    { id: 'subscription-13', name: 'Premium Features', style: 'colorful' as const, emoji: '⭐' },
    { id: 'subscription-14', name: 'Billing Update', style: 'minimal' as const, emoji: '💳' },
    { id: 'subscription-15', name: 'Subscription Status', style: 'modern' as const, emoji: '📊' },
  ];

  subscriptionThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Subscription',
      description: `${theme.name} email template`,
      trigger: 'subscription_activated',
      html: generateThemeHTML(
        theme.style,
        `<h1>${theme.emoji} ${theme.name}</h1>`,
        `
        <p>Hello {{name}},</p>
        <p>Your {{plan}} subscription status has been updated.</p>
        <div class="success-box">
          <p>You now have access to all premium features. Start exploring!</p>
        </div>
        <p>Thank you for choosing BlizFlow!</p>
        `,
        'Go to Dashboard',
        '{{appUrl}}/dashboard'
      ),
      text: `${theme.name}

Hello {{name}},

Your {{plan}} subscription status has been updated.

You now have access to all premium features.

Thank you for choosing BlizFlow!`,
      variables: ['name', 'plan', 'appUrl'],
    });
  });

  // MARKETING THEMES (20 themes)
  const marketingThemes = [
    { id: 'marketing-1', name: 'Promotional Offer', style: 'colorful' as const },
    { id: 'marketing-2', name: 'Special Discount', style: 'modern' as const },
    { id: 'marketing-3', name: 'Flash Sale', style: 'colorful' as const },
    { id: 'marketing-4', name: 'Limited Time', style: 'professional' as const },
    { id: 'marketing-5', name: 'New Product', style: 'modern' as const },
    { id: 'marketing-6', name: 'Exclusive Deal', style: 'colorful' as const },
    { id: 'marketing-7', name: 'Seasonal Sale', style: 'minimal' as const },
    { id: 'marketing-8', name: 'Holiday Special', style: 'colorful' as const },
    { id: 'marketing-9', name: 'Anniversary Offer', style: 'modern' as const },
    { id: 'marketing-10', name: 'Referral Bonus', style: 'professional' as const },
    { id: 'marketing-11', name: 'Loyalty Reward', style: 'colorful' as const },
    { id: 'marketing-12', name: 'Upgrade Offer', style: 'modern' as const },
    { id: 'marketing-13', name: 'Newsletter', style: 'minimal' as const },
    { id: 'marketing-14', name: 'Feature Update', style: 'professional' as const },
    { id: 'marketing-15', name: 'Success Story', style: 'modern' as const },
    { id: 'marketing-16', name: 'Tips & Tricks', style: 'colorful' as const },
    { id: 'marketing-17', name: 'Case Study', style: 'professional' as const },
    { id: 'marketing-18', name: 'Webinar Invite', style: 'modern' as const },
    { id: 'marketing-19', name: 'Product Launch', style: 'colorful' as const },
    { id: 'marketing-20', name: 'Thank You', style: 'minimal' as const },
  ];

  marketingThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Marketing',
      description: `${theme.name} email template`,
      trigger: 'marketing_email',
      html: generateThemeHTML(
        theme.style,
        `<h1>Special Offer Just For You!</h1>`,
        `
        <p>Hello {{name}},</p>
        <div class="highlight">
          <p style="font-size: 36px; font-weight: bold; text-align: center; margin: 20px 0;">{{discount}}% OFF</p>
        </div>
        <p>We're offering you an exclusive discount on our premium plans!</p>
        <p>Use code: <strong>{{promoCode}}</strong></p>
        <p>This offer expires on {{expiryDate}}.</p>
        `,
        'Claim Offer',
        '{{appUrl}}/subscription'
      ),
      text: `Special Offer Just For You!

Hello {{name}},

We're offering you an exclusive {{discount}}% discount!

Use code: {{promoCode}}

Claim your offer: {{appUrl}}/subscription

This offer expires on {{expiryDate}}.`,
      variables: ['name', 'discount', 'promoCode', 'expiryDate', 'appUrl'],
    });
  });

  // NOTIFICATION THEMES (15 themes)
  const notificationThemes = [
    { id: 'notification-1', name: 'System Notification', style: 'minimal' as const },
    { id: 'notification-2', name: 'Alert', style: 'modern' as const },
    { id: 'notification-3', name: 'Update', style: 'professional' as const },
    { id: 'notification-4', name: 'Reminder', style: 'minimal' as const },
    { id: 'notification-5', name: 'Info', style: 'modern' as const },
    { id: 'notification-6', name: 'Announcement', style: 'professional' as const },
    { id: 'notification-7', name: 'Maintenance', style: 'minimal' as const },
    { id: 'notification-8', name: 'Feature Release', style: 'colorful' as const },
    { id: 'notification-9', name: 'Status Update', style: 'modern' as const },
    { id: 'notification-10', name: 'Important Notice', style: 'professional' as const },
    { id: 'notification-11', name: 'Change Notice', style: 'minimal' as const },
    { id: 'notification-12', name: 'Event Notification', style: 'colorful' as const },
    { id: 'notification-13', name: 'Policy Update', style: 'professional' as const },
    { id: 'notification-14', name: 'Service Update', style: 'modern' as const },
    { id: 'notification-15', name: 'General Notice', style: 'minimal' as const },
  ];

  notificationThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Notification',
      description: `${theme.name} email template`,
      trigger: 'update_notification',
      html: generateThemeHTML(
        theme.style,
        `<h2>Notification: {{title}}</h2>`,
        `
        <div class="info-box">
          <p>{{message}}</p>
        </div>
        <p>Best regards,<br>BlizFlow Team</p>
        `
      ),
      text: `Notification: {{title}}

{{message}}

Best regards,
BlizFlow Team`,
      variables: ['title', 'message'],
    });
  });

  // SECURITY THEMES (10 themes)
  const securityThemes = [
    { id: 'security-1', name: 'Security Alert', style: 'minimal' as const },
    { id: 'security-2', name: 'Login Alert', style: 'modern' as const },
    { id: 'security-3', name: 'Password Changed', style: 'professional' as const },
    { id: 'security-4', name: 'Account Locked', style: 'minimal' as const },
    { id: 'security-5', name: 'Suspicious Activity', style: 'modern' as const },
    { id: 'security-6', name: 'Two-Factor Enabled', style: 'professional' as const },
    { id: 'security-7', name: 'Device Added', style: 'minimal' as const },
    { id: 'security-8', name: 'Access Granted', style: 'modern' as const },
    { id: 'security-9', name: 'Security Update', style: 'professional' as const },
    { id: 'security-10', name: 'Verification Required', style: 'minimal' as const },
  ];

  securityThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Security',
      description: `${theme.name} email template`,
      trigger: 'security_alert',
      html: generateThemeHTML(
        theme.style,
        `<h2>⚠️ Security Alert</h2>`,
        `
        <p>Hello {{name}},</p>
        <div class="warning-box">
          <p><strong>{{alertType}}</strong></p>
          <p>{{message}}</p>
        </div>
        <p>If this wasn't you, please secure your account immediately.</p>
        `,
        'Secure Account',
        '{{appUrl}}/settings/security'
      ),
      text: `Security Alert

Hello {{name}},

{{alertType}}

{{message}}

If this wasn't you, please secure your account: {{appUrl}}/settings/security`,
      variables: ['name', 'alertType', 'message', 'appUrl'],
    });
  });

  // SUPPORT THEMES (8 themes)
  const supportThemes = [
    { id: 'support-1', name: 'Ticket Created', style: 'professional' as const },
    { id: 'support-2', name: 'Ticket Resolved', style: 'colorful' as const },
    { id: 'support-3', name: 'Ticket Update', style: 'modern' as const },
    { id: 'support-4', name: 'Response Received', style: 'minimal' as const },
    { id: 'support-5', name: 'Follow Up', style: 'professional' as const },
    { id: 'support-6', name: 'Survey Request', style: 'modern' as const },
    { id: 'support-7', name: 'Knowledge Base', style: 'minimal' as const },
    { id: 'support-8', name: 'Help Center', style: 'colorful' as const },
  ];

  supportThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Support',
      description: `${theme.name} email template`,
      trigger: 'support_ticket_created',
      html: generateThemeHTML(
        theme.style,
        `<h2>Support Ticket {{status}}</h2>`,
        `
        <p>Hello {{name}},</p>
        <p>We've received your support request.</p>
        <div class="info-box">
          <p><strong>Ticket ID:</strong> {{ticketId}}</p>
          <p><strong>Subject:</strong> {{subject}}</p>
          <p><strong>Status:</strong> {{status}}</p>
        </div>
        <p>Our team will respond within 24 hours.</p>
        `
      ),
      text: `Support Ticket {{status}}

Hello {{name}},

We've received your support request.

Ticket ID: {{ticketId}}
Subject: {{subject}}
Status: {{status}}

Our team will respond within 24 hours.`,
      variables: ['name', 'ticketId', 'subject', 'status'],
    });
  });

  // ENGAGEMENT THEMES (12 themes)
  const engagementThemes = [
    { id: 'engagement-1', name: 'Birthday Greeting', style: 'colorful' as const, emoji: '🎂' },
    { id: 'engagement-2', name: 'Anniversary', style: 'modern' as const, emoji: '🎉' },
    { id: 'engagement-3', name: 'Achievement', style: 'colorful' as const, emoji: '🏆' },
    { id: 'engagement-4', name: 'Milestone', style: 'professional' as const, emoji: '🎯' },
    { id: 'engagement-5', name: 'Thank You', style: 'minimal' as const, emoji: '🙏' },
    { id: 'engagement-6', name: 'Review Request', style: 'modern' as const, emoji: '⭐' },
    { id: 'engagement-7', name: 'Feedback Request', style: 'professional' as const, emoji: '💬' },
    { id: 'engagement-8', name: 'Referral Program', style: 'colorful' as const, emoji: '👥' },
    { id: 'engagement-9', name: 'Loyalty Reward', style: 'modern' as const, emoji: '🎁' },
    { id: 'engagement-10', name: 'Special Event', style: 'colorful' as const, emoji: '🎊' },
    { id: 'engagement-11', name: 'Holiday Greeting', style: 'minimal' as const, emoji: '🎄' },
    { id: 'engagement-12', name: 'Welcome Back', style: 'modern' as const, emoji: '👋' },
  ];

  engagementThemes.forEach(theme => {
    themes.push({
      id: theme.id,
      name: theme.name,
      category: 'Engagement',
      description: `${theme.name} email template`,
      trigger: 'birthday_greeting',
      html: generateThemeHTML(
        theme.style,
        `<h1>${theme.emoji} ${theme.name}</h1>`,
        `
        <p>Hello {{name}},</p>
        <p>We hope your special day is filled with joy and success!</p>
        <p>As a gift, here's a special discount code: <strong>{{promoCode}}</strong></p>
        <p>Enjoy {{discount}}% off on your next purchase!</p>
        <p>Wishing you a wonderful year ahead!</p>
        `
      ),
      text: `${theme.name}

Hello {{name}},

We hope your special day is filled with joy and success!

As a gift, here's a special discount code: {{promoCode}}

Enjoy {{discount}}% off on your next purchase!

Wishing you a wonderful year ahead!`,
      variables: ['name', 'promoCode', 'discount'],
    });
  });

  return themes;
}

// Export all themes
export const ALL_EMAIL_THEMES = generateAllThemes();

// Get themes by category
export function getThemesByCategory(category: string): EmailTheme[] {
  return ALL_EMAIL_THEMES.filter(theme => theme.category === category);
}

// Get theme by ID
export function getThemeById(id: string): EmailTheme | null {
  return ALL_EMAIL_THEMES.find(theme => theme.id === id) || null;
}

// Get themes by trigger
export function getThemesByTrigger(trigger: string): EmailTheme[] {
  return ALL_EMAIL_THEMES.filter(theme => theme.trigger === trigger);
}

// Get all categories
export function getCategories(): string[] {
  return ['Welcome', 'Invoice', 'Subscription', 'Marketing', 'Notification', 'Security', 'Support', 'Engagement'];
}

