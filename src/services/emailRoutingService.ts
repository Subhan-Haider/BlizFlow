import { shouldUseMailHub, sendMailHubEmail } from '@/lib/mailhub';
/**
 * Email Routing Service
 * Routes emails to the appropriate provider based on purpose and configuration
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import sendGridService from './sendGridService';
import smtpAccountService from './smtpAccountService';

// Dynamically import nodemailer
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null;
}

type EmailProvider = 'sendgrid' | 'smtp' | 'none';
type EmailPurpose =
  | 'marketing'
  | 'adminInvitation'
  | 'invoiceSending'
  | 'otpVerification'
  | 'emailVerification'
  | 'passwordReset'
  | 'notifications'
  | 'systemAlerts'
  | 'promoCodes'
  | 'subscriptionEmails'
  | 'backupNotifications'
  | 'trialExpiration'
  | 'paymentReceipts'
  | 'orderCancelled'
  | 'orderShipped'
  | 'orderDelivered'
  | 'refundIssued'
  | 'accountSuspended'
  | 'accountReactivated'
  | 'supportTicketCreated'
  | 'supportTicketResolved'
  | 'reviewRequest'
  | 'abandonedCart'
  | 'lowStockAlert'
  | 'paymentFailed'
  | 'paymentReminder'
  | 'invoiceOverdue'
  | 'clientWelcome'
  | 'staffInvitation'
  | 'customerInvitation'
  | 'contractExpiring'
  | 'maintenanceNotification'
  | 'securityAlert'
  | 'achievementUnlocked'
  | 'birthdayGreeting'
  | 'anniversaryGreeting'
  | 'renewalReminder'
  | 'expirationWarning'
  | 'faceVerificationRequest'
  | 'faceVerificationApproved'
  | 'faceVerificationRejected'
  | 'attendanceCheckIn'
  | 'attendanceCheckOut'
  | 'taskAssigned'
  | 'taskCompleted'
  | 'projectCreated'
  | 'projectUpdated'
  | 'clientCreated'
  | 'clientUpdated'
  | 'expenseCreated'
  | 'expenseApproved'
  | 'expenseRejected'
  | 'surveyInvitation';

interface EmailOptions {
  to: string | string[];
  from: string;
  subject: string;
  html?: string;
  text?: string;
  attachments?: Array<{
    content: string;
    filename: string;
    type?: string;
    disposition?: string;
  }>;
}

class EmailRoutingService {
  private routingConfig: any = null;
  private configLoaded = false;

  /**
   * Load email routing configuration from Firestore
   */
  async loadRoutingConfig(): Promise<void> {
    if (this.configLoaded && this.routingConfig) {
      return;
    }

    try {
      const routingRef = doc(db, 'systemSettings', 'emailRouting');
      const routingDoc = await getDoc(routingRef);

      if (routingDoc.exists()) {
        this.routingConfig = routingDoc.data();
        // Auto-enable all disabled email types and convert SendGrid to SMTP
        const allEmailTypes: EmailPurpose[] = [
          'marketing', 'adminInvitation', 'invoiceSending', 'otpVerification', 'emailVerification', 'passwordReset',
          'notifications', 'systemAlerts', 'promoCodes', 'subscriptionEmails', 'backupNotifications',
          'trialExpiration', 'paymentReceipts', 'orderCancelled', 'orderShipped', 'orderDelivered',
          'refundIssued', 'accountSuspended', 'accountReactivated', 'supportTicketCreated', 'supportTicketResolved',
          'reviewRequest', 'abandonedCart', 'lowStockAlert', 'paymentFailed', 'paymentReminder',
          'invoiceOverdue', 'clientWelcome', 'staffInvitation', 'customerInvitation', 'contractExpiring',
          'maintenanceNotification', 'securityAlert', 'achievementUnlocked', 'birthdayGreeting',
          'anniversaryGreeting', 'renewalReminder', 'expirationWarning',
          'faceVerificationRequest', 'faceVerificationApproved', 'faceVerificationRejected',
          'attendanceCheckIn', 'attendanceCheckOut', 'taskAssigned', 'taskCompleted',
          'projectCreated', 'projectUpdated', 'clientCreated', 'clientUpdated',
          'expenseCreated', 'expenseApproved', 'expenseRejected', 'surveyInvitation'
        ];

        let needsUpdate = false;
        allEmailTypes.forEach(type => {
          if (!this.routingConfig[type] || this.routingConfig[type].enabled === false) {
            this.routingConfig[type] = {
              enabled: true,
              provider: 'smtp',
              fallbackProvider: 'none'
            };
            needsUpdate = true;
          } else if (this.routingConfig[type].provider === 'sendgrid') {
            // Auto-convert SendGrid to SMTP
            this.routingConfig[type].provider = 'smtp';
            this.routingConfig[type].fallbackProvider = 'none';
            needsUpdate = true;
          }
        });

        // Save updates to Firestore (async, don't wait)
        if (needsUpdate) {
          // const { setDoc } = await import('firebase/firestore');
          setDoc(routingRef, this.routingConfig, { merge: true }).catch(console.error);
        }
      } else {
        // Default configuration - Use Gmail SMTP only (no SendGrid)
        this.routingConfig = {
          marketing: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          adminInvitation: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          invoiceSending: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          otpVerification: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          emailVerification: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          passwordReset: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          notifications: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          systemAlerts: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          promoCodes: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          subscriptionEmails: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          backupNotifications: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          trialExpiration: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          paymentReceipts: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          orderCancelled: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          orderShipped: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          orderDelivered: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          refundIssued: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          accountSuspended: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          accountReactivated: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          supportTicketCreated: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          supportTicketResolved: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          reviewRequest: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          abandonedCart: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          lowStockAlert: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          paymentFailed: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          paymentReminder: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          invoiceOverdue: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          clientWelcome: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          staffInvitation: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          customerInvitation: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          contractExpiring: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          maintenanceNotification: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          securityAlert: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          achievementUnlocked: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          birthdayGreeting: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          anniversaryGreeting: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          renewalReminder: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
          expirationWarning: { enabled: true, provider: 'smtp', fallbackProvider: 'none' },
        };
      }

      this.configLoaded = true;
    } catch (error) {
      console.error('Error loading email routing config:', error);
      // Use default config on error
      this.configLoaded = true;
    }
  }

  /**
   * Get provider for a specific email purpose
   */
  async getProviderForPurpose(purpose: EmailPurpose): Promise<EmailProvider> {
    await this.loadRoutingConfig();

    const config = this.routingConfig?.[purpose];
    if (!config || !config.enabled) {
      return 'none';
    }

    return config.provider || 'smtp';
  }

  /**
   * Send email using the appropriate provider based on purpose
   */
  async sendEmail(purpose: EmailPurpose, options: EmailOptions, retryCount: number = 0): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (shouldUseMailHub()) {
      if (options.attachments?.length) {
        return { success: false, error: 'MailHub email does not support file attachments in BlizFlow.' };
      }
      try {
        const { to, subject, html, text } = options;
        return { success: true, ...(await sendMailHubEmail({ to, subject, html, text })) };
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'MailHub delivery failed' };
      }
    }

    await this.loadRoutingConfig();

    const config = this.routingConfig?.[purpose];

    // Check if this email type is enabled
    if (!config || !config.enabled) {
      // Auto-enable any disabled email type and set to use Gmail SMTP (only once to prevent infinite loop)
      if (retryCount === 0) {
        console.warn(`Email type "${purpose}" is disabled, auto-enabling with Gmail SMTP...`);
        // Force enable the email type
        this.routingConfig = this.routingConfig || {};
        this.routingConfig[purpose] = {
          enabled: true,
          provider: 'smtp',
          fallbackProvider: 'none'
        };
        // Save to Firestore (async, don't wait)
        try {
          // const { doc, setDoc } = await import('firebase/firestore');
          // const { db } = await import('@/firebase');
          const routingRef = doc(db, 'systemSettings', 'emailRouting');
          setDoc(routingRef, { [purpose]: this.routingConfig[purpose] }, { merge: true }).catch(console.error);
        } catch (error) {
          console.error(`Error saving ${purpose} config:`, error);
        }
        // Retry with enabled config (increment retry count to prevent infinite loop)
        return await this.sendEmail(purpose, options, retryCount + 1);
      }

      return {
        success: false,
        error: `Email type "${purpose}" is disabled`,
      };
    }

    const provider = config.provider as EmailProvider;
    const fallbackProvider = config.fallbackProvider as EmailProvider | undefined;

    // Skip SendGrid entirely - use Gmail SMTP only
    if (provider === 'sendgrid') {
      console.warn('SendGrid provider detected, switching to Gmail SMTP only');
      const smtpResult = await this.sendViaProvider('smtp', options);
      if (smtpResult.success) {
        return smtpResult;
      }
      return smtpResult;
    }

    // Try primary provider (should be SMTP)
    if (provider !== 'none') {
      const result = await this.sendViaProvider(provider, options);
      if (result.success) {
        return result;
      }

      // If primary fails and fallback is configured, try fallback
      if (fallbackProvider && fallbackProvider !== 'none' && fallbackProvider !== 'sendgrid') {
        console.warn(`Primary provider ${provider} failed for ${purpose}, trying fallback ${fallbackProvider}`);
        return await this.sendViaProvider(fallbackProvider, options);
      }

      // Return the error from primary provider
      return result;
    }

    return {
      success: false,
      error: `Email provider is set to "none" for ${purpose}`,
    };
  }

  /**
   * Send email via specific provider
   */
  private async sendViaProvider(provider: EmailProvider, options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      // Skip SendGrid entirely - use Gmail SMTP only
      if (provider === 'sendgrid') {
        console.warn('SendGrid provider requested, using Gmail SMTP instead');
        return await this.sendViaSMTP(options);
      } else if (provider === 'smtp') {
        return await this.sendViaSMTP(options);
      } else {
        return {
          success: false,
          error: `Provider "${provider}" is not available`,
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || `Failed to send via ${provider}`,
      };
    }
  }

  /**
   * Send email via SMTP with automatic account failover
   */
  private async sendViaSMTP(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      // Check for SendGrid SMTP Relay first (if enabled)
      let account: any = null;
      try {
        // const { doc, getDoc } = await import('firebase/firestore');
        // const { db } = await import('@/firebase');
        const apiSettingsRef = doc(db, 'systemSettings', 'api');
        const apiSettingsDoc = await getDoc(apiSettingsRef);

        if (apiSettingsDoc.exists()) {
          const apiSettings = apiSettingsDoc.data();
          if (apiSettings.sendGridSmtpEnabled && apiSettings.sendGridSmtpPass && apiSettings.sendGridSmtpPass !== '••••••••') {
            // Use SendGrid SMTP Relay
            account = {
              host: apiSettings.sendGridSmtpHost || 'smtp.sendgrid.net',
              port: apiSettings.sendGridSmtpPort || 587,
              username: apiSettings.sendGridSmtpUser || 'apikey',
              password: apiSettings.sendGridSmtpPass,
              secure: apiSettings.sendGridSmtpPort === 465,
              requireTLS: apiSettings.sendGridSmtpPort === 587,
            };
          }
        }
      } catch (error) {
        console.warn('Could not load SendGrid SMTP settings:', error);
      }

      // If SendGrid SMTP not configured, try multi-account system
      if (!account) {
        account = await smtpAccountService.getNextAvailableAccount();
      }

      // Fallback to environment variables if no accounts configured
      if (!account) {
        const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
        const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
        const smtpUser = process.env.SMTP_USER;
        const smtpPass = process.env.SMTP_PASS || '';

        if (!smtpUser || !smtpPass) {
          console.warn(
            '[Email] SMTP not configured - email skipped. ' +
            'To send emails, add SMTP_USER and SMTP_PASS to .env.local or add an SMTP account in Admin Panel > SMTP Accounts.'
          );
          return {
            success: true,
            messageId: 'skipped-no-smtp',
            error: 'SMTP not configured'
          };
        }

        // Use environment variables as fallback
        account = {
          host: smtpHost,
          port: smtpPort,
          username: smtpUser,
          password: smtpPass,
          secure: smtpPort === 465,
          requireTLS: smtpPort === 587,
        } as any;
      }

      // Ensure account is not null before using it
      if (!account) {
        return {
          success: false,
          error: 'No SMTP account available',
        };
      }

      if (!nodemailer) {
        return {
          success: false,
          error: 'nodemailer not installed. Run: npm install nodemailer',
        };
      }

      const transporter = nodemailer.createTransport({
        host: account.host,
        port: account.port,
        secure: account.secure, // SSL/TLS (port 465)
        requireTLS: account.requireTLS, // STARTTLS (port 587)
        auth: {
          user: account.username,
          pass: account.password,
        },
      });

      const mailOptions: any = {
        from: `"BlizFlow" <${options.from || account.username}>`,
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || (options.html ? options.html.replace(/<[^>]*>/g, '') : ''),
      };

      if (options.attachments && options.attachments.length > 0) {
        mailOptions.attachments = options.attachments.map(att => ({
          filename: att.filename,
          content: Buffer.from(att.content, 'base64'),
          contentType: att.type || 'application/pdf',
        }));
      }

      // Log email attempt
      console.log('📧 Sending email via SMTP:', {
        to: mailOptions.to,
        subject: mailOptions.subject,
        host: account.host,
        port: account.port,
        user: account.username ? 'SET' : 'MISSING',
        pass: account.password ? 'SET' : 'MISSING'
      });

      const info = await transporter.sendMail(mailOptions);

      console.log('✅ Email sent successfully:', info.messageId);

      // Increment account count if using multi-account system
      if (account.id) {
        try {
          await smtpAccountService.incrementAccountCount(account.id);
        } catch (error) {
          console.error('Error incrementing SMTP account count:', error);
          // Don't fail the email send if count increment fails
        }
      }

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error: any) {
      console.error('❌ SMTP send error:', {
        code: error.code,
        message: error.message,
        command: error.command,
        response: error.response
      });

      let errorMessage = 'Failed to send email';
      let troubleshooting = '';

      if (error.code === 'EAUTH') {
        errorMessage = 'SMTP authentication failed';
        troubleshooting = 'Check SMTP username/password. For Gmail, use App Password instead of regular password.';
      } else if (error.code === 'ECONNREFUSED') {
        errorMessage = 'SMTP connection refused';
        troubleshooting = 'Check SMTP host/port. Verify firewall/antivirus is not blocking.';
      } else if (error.code === 'ENOTFOUND') {
        errorMessage = 'SMTP host not found';
        troubleshooting = 'Check SMTP host configuration. Try smtp.gmail.com for Gmail.';
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = 'SMTP connection timeout';
        troubleshooting = 'Check internet connection and SMTP server availability.';
      } else if (error.message) {
        errorMessage = `SMTP Error: ${error.message}`;
      }

      const fullError = `${errorMessage}${troubleshooting ? ` | ${troubleshooting}` : ''}`;

      // If using multi-account system, try next available account
      if (error.code === 'EAUTH' || error.code === 'ECONNECTION' || error.message?.includes('limit')) {
        try {
          const nextAccount = await smtpAccountService.getNextAvailableAccount();
          if (nextAccount && nextAccount.id) {
            console.warn(`🔄 SMTP account failed, trying next available account: ${nextAccount.name}`);
            // Recursively try with next account (with limit to prevent infinite loop)
            return await this.sendViaSMTPWithAccount(nextAccount, options, 1);
          }
        } catch (retryError) {
          console.error('Error trying next SMTP account:', retryError);
        }
      }

      return {
        success: false,
        error: fullError,
      };
    }
  }

  /**
   * Send email via specific SMTP account (internal helper)
   */
  private async sendViaSMTPWithAccount(
    account: any,
    options: EmailOptions,
    retryCount: number = 0
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (retryCount > 3) {
      return {
        success: false,
        error: 'Maximum retry attempts reached',
      };
    }

    try {
      if (!nodemailer) {
        return {
          success: false,
          error: 'nodemailer not installed',
        };
      }

      const transporter = nodemailer.createTransport({
        host: account.host,
        port: account.port,
        secure: account.secure,
        requireTLS: account.requireTLS,
        auth: {
          user: account.username,
          pass: account.password,
        },
      });

      const mailOptions: any = {
        from: `"BlizFlow" <${options.from || account.username}>`,
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || (options.html ? options.html.replace(/<[^>]*>/g, '') : ''),
      };

      if (options.attachments && options.attachments.length > 0) {
        mailOptions.attachments = options.attachments.map((att: any) => ({
          filename: att.filename,
          content: Buffer.from(att.content, 'base64'),
          contentType: att.type || 'application/pdf',
        }));
      }

      const info = await transporter.sendMail(mailOptions);

      // Increment account count
      if (account.id) {
        try {
          await smtpAccountService.incrementAccountCount(account.id);
        } catch (error) {
          console.error('Error incrementing SMTP account count:', error);
        }
      }

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error: any) {
      // Try next account if this one fails
      if (account.id) {
        const nextAccount = await smtpAccountService.getNextAvailableAccount();
        if (nextAccount && nextAccount.id && nextAccount.id !== account.id) {
          return await this.sendViaSMTPWithAccount(nextAccount, options, retryCount + 1);
        }
      }

      return {
        success: false,
        error: error.message || 'SMTP send failed',
      };
    }
  }
}

const emailRoutingService = new EmailRoutingService();
export default emailRoutingService;

