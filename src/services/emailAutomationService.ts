import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { collection, addDoc, query, where, getDocs, doc, getDoc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import emailTemplateService from './emailTemplateService';

export type EmailTrigger =
  | 'user_signup'
  | 'user_login'
  | 'password_reset'
  | 'invoice_created'
  | 'invoice_paid'
  | 'invoice_overdue'
  | 'payment_received'
  | 'payment_failed'
  | 'payment_reminder'
  | 'subscription_activated'
  | 'subscription_expired'
  | 'free_subscription_given' // When admin gives free subscription
  | 'trial_ending'
  | 'admin_created'
  | 'order_confirmed'
  | 'order_cancelled'
  | 'order_shipped'
  | 'order_delivered'
  | 'refund_issued'
  | 'promo_code_created' // When promo code is created/sent
  | 'promo_code_used' // When user uses promo code
  | 'feature_announcement' // New features announcement
  | 'update_notification' // App updates notification
  | 'marketing_email' // Marketing campaigns
  | 'newsletter' // Newsletter
  | 'account_suspended'
  | 'account_reactivated'
  | 'support_ticket_created'
  | 'support_ticket_resolved'
  | 'review_request'
  | 'abandoned_cart'
  | 'low_stock_alert'
  | 'client_welcome'
  | 'staff_invitation'
  | 'contract_expiring'
  | 'maintenance_notification'
  | 'security_alert'
  | 'achievement_unlocked'
  | 'birthday_greeting'
  | 'anniversary_greeting'
  | 'renewal_reminder'
  | 'expiration_warning'
  | 'email_verification_code'
  | '2fa_verification'
  | 'custom';

export interface AutomatedEmail {
  id?: string;
  name: string;
  trigger: EmailTrigger;
  templateId?: string; // Reference to email template
  enabled: boolean;
  subject: string;
  html: string;
  text?: string;
  variables?: string[]; // Available variables
  conditions?: {
    userRole?: string[];
    subscriptionPlan?: string[];
    [key: string]: any;
  };
  delay?: number; // Delay in minutes before sending
  createdAt: any;
  updatedAt: any;
  createdBy: string;
}

export interface EmailQueue {
  id?: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
  trigger: EmailTrigger;
  status: 'pending' | 'sent' | 'failed';
  scheduledFor: any; // Timestamp
  sentAt?: any;
  error?: string;
  retryCount: number;
  createdAt: any;
}

class EmailAutomationService {
  private automationCollection = collection(db, 'emailAutomations');
  private queueCollection = collection(db, 'emailQueue');

  /**
   * Get all automated emails
   */
  async getAllAutomations(): Promise<AutomatedEmail[]> {
    try {
      const snapshot = await getDocs(this.automationCollection);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AutomatedEmail));
    } catch (error) {
      console.error('Error getting automations:', error);
      return [];
    }
  }

  /**
   * Get automation by trigger
   */
  async getAutomationByTrigger(trigger: EmailTrigger): Promise<AutomatedEmail | null> {
    try {
      const q = query(this.automationCollection, where('trigger', '==', trigger), where('enabled', '==', true));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() } as AutomatedEmail;
      }

      // Fallback to default template if not found in Firestore
      const defaultTemplate = this.getDefaultEmailTemplate(trigger);
      return {
        ...defaultTemplate,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: 'system'
      } as AutomatedEmail;
    } catch (error) {
      console.error('Error getting automation by trigger:', error);
      return null;
    }
  }

  /**
   * Save automation
   */
  async saveAutomation(automation: Omit<AutomatedEmail, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; automationId?: string; error?: string }> {
    try {
      const automationData = {
        ...automation,
        updatedAt: Timestamp.now(),
        createdAt: automation.id ? undefined : Timestamp.now(),
      };

      if (automation.id) {
        await setDoc(doc(this.automationCollection, automation.id), automationData, { merge: true });
        return { success: true, automationId: automation.id };
      } else {
        const newDocRef = doc(this.automationCollection);
        await setDoc(newDocRef, { ...automationData, id: newDocRef.id });
        return { success: true, automationId: newDocRef.id };
      }
    } catch (error: any) {
      console.error('Error saving automation:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Queue email for sending
   */
  async queueEmail(emailData: Omit<EmailQueue, 'id' | 'status' | 'retryCount' | 'createdAt'>): Promise<{ success: boolean; queueId?: string; error?: string }> {
    try {
      const queueItem: EmailQueue = {
        ...emailData,
        status: 'pending',
        retryCount: 0,
        createdAt: Timestamp.now(),
      };

      const docRef = await addDoc(this.queueCollection, queueItem);
      return { success: true, queueId: docRef.id };
    } catch (error: any) {
      console.error('Error queueing email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Trigger automated email
   * Now immediately sends the email instead of just queueing
   */
  async triggerEmail(trigger: EmailTrigger, recipientEmail: string, variables: Record<string, string> = {}): Promise<{ success: boolean; error?: string }> {
    try {
      const automation = await this.getAutomationByTrigger(trigger);

      if (!automation) {
        console.log(`No automation found for trigger: ${trigger}`);
        return { success: false, error: 'No automation configured for this trigger' };
      }

      // Check conditions if any
      if (automation.conditions) {
        // Add condition checking logic here if needed
        // For now, we'll skip condition checking
      }

      // Render template with variables
      let subject = automation.subject;
      let html = automation.html;
      let text = automation.text || '';

      // Replace variables
      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        subject = subject.replace(regex, value);
        html = html.replace(regex, value);
        text = text.replace(regex, value);
      });

      // Calculate scheduled time (with delay if any)
      const delayMinutes = automation.delay || 0;
      const scheduledFor = new Date(Date.now() + delayMinutes * 60 * 1000);

      // Queue email (the API route will send it immediately)
      const result = await this.queueEmail({
        to: recipientEmail,
        subject,
        html,
        text,
        trigger,
        scheduledFor: Timestamp.fromDate(scheduledFor),
      });

      return result;
    } catch (error: any) {
      console.error('Error triggering email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get default email template by trigger type
   */
  getDefaultEmailTemplate(trigger: EmailTrigger): Omit<AutomatedEmail, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'> {
    const baseTemplate = {
      name: `${EMAIL_TRIGGERS.find(t => t.value === trigger)?.label || 'Email'}`,
      trigger,
      enabled: true,
      subject: 'Email from BlizFlow',
      html: '<p>Hello {{name}},</p><p>This is an automated email.</p>',
      text: 'Hello {{name}},\n\nThis is an automated email.',
      variables: ['name', 'email', 'appUrl'],
      delay: 0,
    };

    // Return specific templates for known triggers
    switch (trigger) {
      case 'user_signup':
        return this.getDefaultWelcomeEmail();
      case 'free_subscription_given':
        return {
          ...baseTemplate,
          name: 'Free Subscription Email',
          subject: '🎁 You\'ve Received a Free Subscription!',
          html: this.getFreeSubscriptionEmailHTML(),
          text: this.getFreeSubscriptionEmailText(),
          variables: ['name', 'email', 'plan', 'appUrl'],
        };
      case 'promo_code_created':
        return {
          ...baseTemplate,
          name: 'Promo Code Email',
          subject: '🎉 Special Offer Just For You!',
          html: this.getPromoCodeEmailHTML(),
          text: this.getPromoCodeEmailText(),
          variables: ['name', 'email', 'promoCode', 'discount', 'validUntil', 'appUrl'],
        };
      case 'email_verification_code':
        return {
          ...baseTemplate,
          name: 'Email Verification Code',
          subject: 'Your Verification Code - BlizFlow',
          html: this.getVerificationCodeHTML('Email Verification'),
          text: this.getVerificationCodeText('Email Verification'),
          variables: ['name', 'email', 'verificationCode', 'appUrl'],
        };
      case '2fa_verification':
        return {
          ...baseTemplate,
          name: '2FA Verification Code',
          subject: 'Your Security Code - BlizFlow',
          html: this.getVerificationCodeHTML('Two-Factor Authentication'),
          text: this.getVerificationCodeText('Two-Factor Authentication'),
          variables: ['name', 'email', 'verificationCode', 'appUrl'],
        };
      case 'feature_announcement':
        return {
          ...baseTemplate,
          name: 'Feature Announcement',
          subject: '✨ New Features Available!',
          html: this.getFeatureAnnouncementHTML(),
          text: this.getFeatureAnnouncementText(),
          variables: ['name', 'email', 'featureName', 'featureDescription', 'appUrl'],
        };
      case 'update_notification':
        return {
          ...baseTemplate,
          name: 'Update Notification',
          subject: '🔄 App Update Available',
          html: this.getUpdateNotificationHTML(),
          text: this.getUpdateNotificationText(),
          variables: ['name', 'email', 'version', 'updateDetails', 'appUrl'],
        };
      case 'marketing_email':
        return {
          ...baseTemplate,
          name: 'Marketing Email',
          subject: '🚀 Boost Your Business Today!',
          html: this.getMarketingEmailHTML(),
          text: this.getMarketingEmailText(),
          variables: ['name', 'email', 'appUrl'],
        };
      case 'newsletter':
        return {
          ...baseTemplate,
          name: 'Newsletter',
          subject: '📰 BlizFlow Newsletter',
          html: this.getNewsletterHTML(),
          text: this.getNewsletterText(),
          variables: ['name', 'email', 'appUrl'],
        };
      default:
        return baseTemplate;
    }
  }

  /**
   * Get default welcome email template (backward compatibility)
   */
  getDefaultWelcomeEmail(): Omit<AutomatedEmail, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'> {
    return {
      name: 'Welcome Email',
      trigger: 'user_signup',
      enabled: true,
      subject: 'Welcome to BlizFlow! 🎉',
      html: this.getWelcomeEmailHTML(),
      text: this.getWelcomeEmailText(),
      variables: ['name', 'email', 'appUrl'],
      delay: 0,
    };
  }

  // Email template HTML generators
  private getWelcomeEmailHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">🎉 Welcome to BlizFlow!</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>Thank you for joining BlizFlow! We're excited to have you on board.</p><p>Your account has been successfully created and you can now start managing your business with our powerful tools.</p><p><strong>What's next?</strong></p><ul><li>Complete your profile</li><li>Explore the dashboard</li><li>Create your first invoice</li><li>Set up your business settings</li></ul><a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Get Started</a><p>If you have any questions, feel free to reach out to our support team.</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#047857 0%,#115e59 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#047857;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getFreeSubscriptionEmailHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">🎁 You've Received a Free Subscription!</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>Great news! You've been granted a <strong>free {{plan}}</strong> subscription to BlizFlow!</p><div class="plan-badge">{{plan}} Plan - FREE</div><p>This subscription gives you access to all premium features of the {{plan}} plan at no cost.</p><p><strong>What you get:</strong></p><ul><li>Full access to all {{plan}} plan features</li><li>Priority support</li><li>Advanced analytics and reporting</li><li>And much more!</li></ul><a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Access Your Dashboard</a><p>Start using your new subscription right away. No payment required!</p><p>If you have any questions, feel free to reach out to our support team.</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#10b981;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.plan-badge{background:#10b981;color:white;padding:10px 20px;border-radius:5px;display:inline-block;font-weight:bold;margin:10px 0}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getPromoCodeEmailHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">🎉 Special Offer Just For You!</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>We have an exclusive offer just for you!</p><p>Use the promo code below to get <strong>{{discount}}</strong> off your subscription:</p><div class="promo-code" style="${emailStyles.code}">{{promoCode}}</div><p>This offer is valid until {{validUntil}}. Don't miss out!</p><a href="https://support.subhanh.com/" class="button" style="${emailStyles.button}">Contact support</a><p>Include your promo code when contacting support.</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#f59e0b;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.promo-code{background:#fff3cd;border:2px dashed #f59e0b;padding:15px;text-align:center;font-size:24px;font-weight:bold;color:#d97706;margin:20px 0;border-radius:5px}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getFeatureAnnouncementHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">✨ New Features Available!</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>We're excited to announce a new feature that will make your work even easier!</p><div class="feature-box" style="${emailStyles.panel}"><h2 style="${emailStyles.heading}">{{featureName}}</h2><p>{{featureDescription}}</p></div><a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Try It Now</a><p>We're constantly working to improve BlizFlow based on your feedback. Thank you for being part of our community!</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#14b8a6 0%,#0d9488 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#14b8a6;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.feature-box{background:white;padding:20px;border-radius:5px;margin:20px 0;border-left:4px solid #14b8a6}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getUpdateNotificationHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">🔄 App Update Available</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>We've released a new update (Version {{version}}) with exciting improvements!</p><div class="update-box" style="${emailStyles.panel}"><h3>What's New:</h3><p>{{updateDetails}}</p></div><a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Check It Out</a><p>These updates are automatically applied. Just refresh your browser to see the changes!</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#3b82f6 0%,#2563eb 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#3b82f6;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.update-box{background:white;padding:20px;border-radius:5px;margin:20px 0;border-left:4px solid #3b82f6}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getMarketingEmailHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">🚀 Boost Your Business Today!</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>Ready to take your business to the next level? BlizFlow has everything you need to streamline your operations and grow faster.</p><p><strong>Why choose BlizFlow?</strong></p><ul><li>Powerful invoicing and billing</li><li>Advanced analytics and reporting</li><li>Seamless integrations</li><li>24/7 customer support</li></ul><a href="https://support.subhanh.com/" class="button" style="${emailStyles.button}">Contact support</a><p>Don't miss out on the opportunity to transform your business!</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#ec4899 0%,#db2777 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#ec4899;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getNewsletterHTML(): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">📰 BlizFlow Newsletter</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>Welcome to the BlizFlow newsletter! Stay updated with the latest tips, features, and business insights.</p><p>In this issue:</p><ul><li>Latest product updates</li><li>Business tips and tricks</li><li>Success stories from our users</li><li>Upcoming features</li></ul><a href="{{appUrl}}/dashboard" class="button" style="${emailStyles.button}">Read More</a><p>Thank you for being part of the BlizFlow community!</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#06b6d4 0%,#0891b2 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px}.button{display:inline-block;padding:12px 30px;background:#06b6d4;color:white;text-decoration:none;border-radius:5px;margin:20px 0}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  private getVerificationCodeHTML(type: string): string {
    return renderPremiumEmail(`<div class="container" style="${emailStyles.container}"><div class="header" style="${emailStyles.header}"><h1 style="${emailStyles.heading}">🛡️ Security Verification</h1></div><div class="content" style="${emailStyles.content}"><p>Hello {{name}},</p><p>You are receiving this email for <strong>${type}</strong>.</p><p>Please use the following 6-digit code to verify your account:</p><div class="code-box" style="${emailStyles.panel}"><p class="code">{{verificationCode}}</p></div><p>This code will expire in 10 minutes. If you did not request this code, please ignore this email or contact support if you have concerns.</p><p>Best regards,<br>The BlizFlow Team</p></div><div class="footer" style="${emailStyles.footer}"><p>This is an automated security email from BlizFlow. Please do not reply to this email.</p></div></div>`, `<style>body{font-family:Arial,sans-serif;line-height:1.6;color:#333}.container{max-width:600px;margin:0 auto;padding:20px}.header{background:linear-gradient(135deg,#2563eb 0%,#0d9488 100%);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}.content{background:#f9f9f9;padding:30px;border-radius:0 0 10px 10px;text-align:center}.code-box{background:white;border:2px solid #eff6ff;padding:20px;margin:20px auto;display:inline-block;border-radius:12px}.code{font-size:32px;font-weight:900;letter-spacing:0.5em;color:#2563eb;margin:0}.footer{text-align:center;margin-top:20px;color:#666;font-size:12px}</style>`);
  }

  // Text versions
  private getVerificationCodeText(type: string): string {
    return `Security Verification - BlizFlow\n\nHello {{name}},\n\nYou are receiving this email for ${type}.\n\nYour 6-digit verification code is: {{verificationCode}}\n\nThis code will expire in 10 minutes. If you did not request this, please ignore this email.\n\nBest regards,\nThe BlizFlow Team`;
  }
  private getWelcomeEmailText(): string {
    return `Welcome to BlizFlow!\n\nHello {{name}},\n\nThank you for joining BlizFlow! We're excited to have you on board.\n\nGet started: {{appUrl}}/dashboard\n\nBest regards,\nThe BlizFlow Team`;
  }

  private getFreeSubscriptionEmailText(): string {
    return `You've Received a Free Subscription!\n\nHello {{name}},\n\nGreat news! You've been granted a free {{plan}} subscription to BlizFlow!\n\nAccess your dashboard: {{appUrl}}/dashboard\n\nBest regards,\nThe BlizFlow Team`;
  }

  private getPromoCodeEmailText(): string {
    return `Special Offer Just For You!\n\nHello {{name}},\n\nUse promo code: {{promoCode}}\n\nGet {{discount}} off! Valid until {{validUntil}}.\n\nRedeem: https://support.subhanh.com/\n\nBest regards,\nThe BlizFlow Team`;
  }

  private getFeatureAnnouncementText(): string {
    return `New Features Available!\n\nHello {{name}},\n\nWe're excited to announce: {{featureName}}\n\n{{featureDescription}}\n\nTry it now: {{appUrl}}/dashboard\n\nBest regards,\nThe BlizFlow Team`;
  }

  private getUpdateNotificationText(): string {
    return `App Update Available\n\nHello {{name}},\n\nNew update (Version {{version}}) is available!\n\n{{updateDetails}}\n\nCheck it out: {{appUrl}}/dashboard\n\nBest regards,\nThe BlizFlow Team`;
  }

  private getMarketingEmailText(): string {
    return `Boost Your Business Today!\n\nHello {{name}},\n\nReady to take your business to the next level? BlizFlow has everything you need.\n\nUpgrade: https://support.subhanh.com/\n\nBest regards,\nThe BlizFlow Team`;
  }

  private getNewsletterText(): string {
    return `BlizFlow Newsletter\n\nHello {{name}},\n\nWelcome to the BlizFlow newsletter! Stay updated with the latest tips and features.\n\nRead more: {{appUrl}}/dashboard\n\nBest regards,\nThe BlizFlow Team`;
  }
}

// Helper for email triggers (used in UI)
export const EMAIL_TRIGGERS: { value: EmailTrigger; label: string; description: string }[] = [
  { value: 'user_signup', label: 'User Signup', description: 'Sent when a new user creates an account (Welcome Email)' },
  { value: 'free_subscription_given', label: 'Free Subscription Given', description: 'Sent when admin gives free subscription to user' },
  { value: 'subscription_activated', label: 'Subscription Activated', description: 'Sent when subscription is activated' },
  { value: 'subscription_expired', label: 'Subscription Expired', description: 'Sent when subscription expires' },
  { value: 'trial_ending', label: 'Trial Ending', description: 'Sent before trial period ends' },
  { value: 'promo_code_created', label: 'Promo Code Created', description: 'Sent when promo code is created/sent to user' },
  { value: 'promo_code_used', label: 'Promo Code Used', description: 'Sent when user successfully uses a promo code' },
  { value: 'feature_announcement', label: 'Feature Announcement', description: 'Sent to announce new features' },
  { value: 'update_notification', label: 'Update Notification', description: 'Sent to notify users about app updates' },
  { value: 'marketing_email', label: 'Marketing Email', description: 'Marketing campaigns and promotional emails' },
  { value: 'newsletter', label: 'Newsletter', description: 'Regular newsletter with tips and updates' },
  { value: 'invoice_created', label: 'Invoice Created', description: 'Sent when an invoice is created' },
  { value: 'invoice_paid', label: 'Invoice Paid', description: 'Sent when an invoice is paid' },
  { value: 'payment_received', label: 'Payment Received', description: 'Sent when a payment is received' },
  { value: 'password_reset', label: 'Password Reset', description: 'Sent when user requests password reset' },
  { value: 'user_login', label: 'User Login', description: 'Sent when a user logs in (optional security notification)' },
  { value: 'admin_created', label: 'Admin Created', description: 'Sent when admin account is created' },
  { value: 'order_confirmed', label: 'Order Confirmed', description: 'Sent when order is confirmed' },
  { value: 'email_verification_code', label: 'Email Verification Code', description: '6-digit code for new account verification' },
  { value: '2fa_verification', label: '2FA Verification Code', description: '6-digit code for two-factor authentication' },
  { value: 'custom', label: 'Custom', description: 'Custom trigger for manual sending' },
];

const emailAutomationService = new EmailAutomationService();
export default emailAutomationService;

