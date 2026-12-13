/**
 * Bulk Email Service
 * Handles bulk email sending, campaigns, and scheduled emails
 */

import { emailRequest } from '@/lib/email-request';
import { collection, addDoc, query, where, getDocs, doc, updateDoc, Timestamp, writeBatch } from 'firebase/firestore';
import { db } from '@/firebase';
import emailRoutingService from './emailRoutingService';

export interface BulkEmailCampaign {
  id?: string;
  name: string;
  subject: string;
  html: string;
  text?: string;
  recipientList: string[]; // Array of email addresses
  recipientGroups?: string[]; // Array of user groups (e.g., 'all_users', 'premium_users')
  status: 'draft' | 'scheduled' | 'sending' | 'completed' | 'paused' | 'cancelled';
  scheduledFor?: any; // Timestamp
  startedAt?: any;
  completedAt?: any;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  openCount?: number;
  clickCount?: number;
  createdAt: any;
  updatedAt: any;
  createdBy: string;
  variables?: Record<string, any>; // Variables to replace in template
  emailPurpose?: string; // For routing
}

export interface ScheduledEmail {
  id?: string;
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  scheduledFor: any; // Timestamp
  status: 'pending' | 'sent' | 'failed' | 'cancelled';
  sentAt?: any;
  error?: string;
  retryCount: number;
  emailPurpose?: string;
  variables?: Record<string, any>;
  createdAt: any;
  createdBy: string;
}

class BulkEmailService {
  private campaignsCollection = collection(db, 'emailCampaigns');
  private scheduledCollection = collection(db, 'scheduledEmails');
  private batchSize = 50; // Send emails in batches to avoid rate limits

  /**
   * Create a new email campaign
   */
  async createCampaign(campaign: Omit<BulkEmailCampaign, 'id' | 'createdAt' | 'updatedAt' | 'sentCount' | 'failedCount'>): Promise<{ success: boolean; campaignId?: string; error?: string }> {
    try {
      const campaignData: BulkEmailCampaign = {
        ...campaign,
        status: campaign.status || 'draft',
        sentCount: 0,
        failedCount: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(this.campaignsCollection, campaignData);
      return { success: true, campaignId: docRef.id };
    } catch (error: any) {
      console.error('Error creating campaign:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all campaigns
   */
  async getCampaigns(): Promise<BulkEmailCampaign[]> {
    try {
      const snapshot = await getDocs(this.campaignsCollection);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BulkEmailCampaign));
    } catch (error) {
      console.error('Error getting campaigns:', error);
      return [];
    }
  }

  /**
   * Get campaign by ID
   */
  async getCampaignById(campaignId: string): Promise<BulkEmailCampaign | null> {
    try {
      const { getDoc } = await import('firebase/firestore');
      const docRef = doc(this.campaignsCollection, campaignId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as BulkEmailCampaign;
      }
      return null;
    } catch (error) {
      console.error('Error getting campaign:', error);
      return null;
    }
  }

  /**
   * Start sending a campaign
   */
  async startCampaign(campaignId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const campaign = await this.getCampaignById(campaignId);
      if (!campaign) {
        return { success: false, error: 'Campaign not found' };
      }

      // Update campaign status
      await updateDoc(doc(this.campaignsCollection, campaignId), {
        status: 'sending',
        startedAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      // Start sending emails in background (this would typically be done via a background job)
      // For now, we'll send them in batches
      this.sendCampaignEmails(campaignId, campaign).catch(console.error);

      return { success: true };
    } catch (error: any) {
      console.error('Error starting campaign:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send campaign emails in batches
   */
  private async sendCampaignEmails(campaignId: string, campaign: BulkEmailCampaign): Promise<void> {
    const recipients = campaign.recipientList || [];
    let sentCount = 0;
    let failedCount = 0;

    // Process in batches
    for (let i = 0; i < recipients.length; i += this.batchSize) {
      const batch = recipients.slice(i, i + this.batchSize);

      const promises = batch.map(async (email) => {
        try {
          // Replace variables in template
          let subject = campaign.subject;
          let html = campaign.html;
          let text = campaign.text || '';

          if (campaign.variables) {
            Object.entries(campaign.variables).forEach(([key, value]) => {
              const regex = new RegExp(`{{${key}}}`, 'g');
              subject = subject.replace(regex, String(value));
              html = html.replace(regex, String(value));
              text = text.replace(regex, String(value));
            });
          }

          // Replace common variables
          subject = subject.replace(/{{email}}/g, email);
          html = html.replace(/{{email}}/g, email);
          text = text.replace(/{{email}}/g, email);

          const purpose = campaign.emailPurpose || 'marketing';
          const response = await emailRequest('/api/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              purpose,
              to: email,
              from: process.env.SMTP_USER || 'noreply@blizflow.online',
              subject,
              html,
              text,
            }),
          });

          const result = await response.json();

          if (result.success) {
            sentCount++;
          } else {
            failedCount++;
          }
        } catch (error) {
          console.error(`Error sending email to ${email}:`, error);
          failedCount++;
        }
      });

      await Promise.all(promises);

      // Update campaign progress
      await updateDoc(doc(this.campaignsCollection, campaignId), {
        sentCount,
        failedCount,
        updatedAt: Timestamp.now(),
      });

      // Small delay between batches to avoid rate limits
      if (i + this.batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Mark campaign as completed
    await updateDoc(doc(this.campaignsCollection, campaignId), {
      status: 'completed',
      completedAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  }

  /**
   * Schedule an email to be sent later
   */
  async scheduleEmail(email: Omit<ScheduledEmail, 'id' | 'status' | 'retryCount' | 'createdAt'>): Promise<{ success: boolean; emailId?: string; error?: string }> {
    try {
      const scheduledEmail: ScheduledEmail = {
        ...email,
        status: 'pending',
        retryCount: 0,
        createdAt: Timestamp.now(),
      };

      const docRef = await addDoc(this.scheduledCollection, scheduledEmail);
      return { success: true, emailId: docRef.id };
    } catch (error: any) {
      console.error('Error scheduling email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get scheduled emails
   */
  async getScheduledEmails(status?: 'pending' | 'sent' | 'failed' | 'cancelled'): Promise<ScheduledEmail[]> {
    try {
      let q = query(this.scheduledCollection);
      if (status) {
        q = query(this.scheduledCollection, where('status', '==', status));
      }
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ScheduledEmail));
    } catch (error) {
      console.error('Error getting scheduled emails:', error);
      return [];
    }
  }

  /**
   * Send bulk emails to multiple recipients
   */
  async sendBulkEmails(
    recipients: string[],
    subject: string,
    html: string,
    text?: string,
    emailPurpose: string = 'marketing',
    variables?: Record<string, any>,
    fromEmail?: string,
    attachments?: Array<{ content: string; filename: string; type?: string; disposition?: string }>
  ): Promise<{ success: boolean; sent: number; failed: number; errors?: string[] }> {
    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    // Process in batches
    for (let i = 0; i < recipients.length; i += this.batchSize) {
      const batch = recipients.slice(i, i + this.batchSize);

      const promises = batch.map(async (email) => {
        try {
          // Replace variables
          let finalSubject = subject;
          let finalHtml = html;
          let finalText = text || '';

          if (variables) {
            Object.entries(variables).forEach(([key, value]) => {
              const regex = new RegExp(`{{${key}}}`, 'g');
              finalSubject = finalSubject.replace(regex, String(value));
              finalHtml = finalHtml.replace(regex, String(value));
              finalText = finalText.replace(regex, String(value));
            });
          }

          finalSubject = finalSubject.replace(/{{email}}/g, email);
          finalHtml = finalHtml.replace(/{{email}}/g, email);
          finalText = finalText.replace(/{{email}}/g, email);

          // Get from email - use provided, or get from API settings, or use default
          let senderEmail: string = fromEmail || '';
          if (!senderEmail) {
            try {
              const { doc, getDoc } = await import('firebase/firestore');
              const { db } = await import('@/firebase');
              const apiSettingsRef = doc(db, 'systemSettings', 'api');
              const apiSettingsDoc = await getDoc(apiSettingsRef);

              if (apiSettingsDoc.exists()) {
                const apiSettings = apiSettingsDoc.data();
                senderEmail = apiSettings.smtpUser || process.env.SMTP_USER || 'noreply@blizflow.online';
              } else {
                senderEmail = process.env.SMTP_USER || 'noreply@blizflow.online';
              }
            } catch (error) {
              senderEmail = process.env.SMTP_USER || 'noreply@blizflow.online';
            }
          }

          // Ensure senderEmail is never empty
          if (!senderEmail) {
            senderEmail = 'noreply@blizflow.online';
          }

          // Use email routing service directly instead of HTTP fetch
          const result = await emailRoutingService.sendEmail(emailPurpose as any, {
            to: email,
            from: senderEmail,
            subject: finalSubject,
            html: finalHtml,
            text: finalText,
            attachments,
          });

          if (result.success) {
            sent++;
          } else {
            failed++;
            errors.push(`${email}: ${result.error || 'Failed to send email'}`);
          }
        } catch (error: any) {
          failed++;
          errors.push(`${email}: ${error.message}`);
        }
      });

      await Promise.all(promises);

      // Small delay between batches
      if (i + this.batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return { success: true, sent, failed, errors: errors.length > 0 ? errors : undefined };
  }

  /**
   * Cancel a campaign
   */
  async cancelCampaign(campaignId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(this.campaignsCollection, campaignId), {
        status: 'cancelled',
        updatedAt: Timestamp.now(),
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete a campaign
   */
  async deleteCampaign(campaignId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(this.campaignsCollection, campaignId));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

export default new BulkEmailService();

