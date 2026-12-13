import { isMailHubConfigured, sendMailHubEmail } from '@/lib/mailhub';
import { NextRequest, NextResponse } from 'next/server';
import { collection, query, where, getDocs, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import sendGridService from '@/services/sendGridService';

// Dynamically import nodemailer
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null;
}

/**
 * API Route to process pending emails from the queue
 * This should be called periodically (e.g., via cron job or scheduled task)
 */
export async function POST(request: NextRequest) {
  try {
    if (isMailHubConfigured() && (!process.env.MAIL_QUEUE_SECRET ||
        request.headers.get('authorization') !== 'Bearer ' + process.env.MAIL_QUEUE_SECRET)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // Get pending emails that are scheduled to be sent now or in the past
    const now = Timestamp.now();
    const queueQuery = query(
      collection(db, 'emailQueue'),
      where('status', '==', 'pending')
    );

    const snapshot = await getDocs(queueQuery);
    const emailsToSend = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as any))
      .filter((email: any) => {
        // Check if scheduled time has passed
        if (email.scheduledFor) {
          const scheduledTime = email.scheduledFor.toDate ? email.scheduledFor.toDate() : new Date(email.scheduledFor);
          return scheduledTime <= new Date();
        }
        return true; // Send immediately if no scheduled time
      });

    if (emailsToSend.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No emails to process',
        processed: 0,
      });
    }

    // Get SMTP/SendGrid settings
    const { doc, getDoc } = await import('firebase/firestore');
    const apiSettingsRef = doc(db, 'systemSettings', 'api');
    const apiSettingsDoc = await getDoc(apiSettingsRef);

    let sendGridEnabled = false;
    let sendGridApiKey = '';
    let smtpConfig: any = null;

    if (apiSettingsDoc.exists()) {
      const apiSettings = apiSettingsDoc.data();
      sendGridEnabled = apiSettings.sendGridEnabled === true;
      sendGridApiKey = apiSettings.sendGridApiKey || '';

      if (apiSettings.smtpHost && apiSettings.smtpUser && apiSettings.smtpPass && apiSettings.smtpPass !== '••••••••') {
        smtpConfig = {
          host: apiSettings.smtpHost,
          port: parseInt(apiSettings.smtpPort || '587'),
          secure: apiSettings.smtpPort === '465',
          auth: {
            user: apiSettings.smtpUser,
            pass: apiSettings.smtpPass,
          },
        };
      }
    }

    // Fallback to environment variables
    if (!smtpConfig) {
      smtpConfig = {
        host: process.env.SMTP_HOST || '',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER || '',
          pass: process.env.SMTP_PASS || '',
        },
      };
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[],
    };

    // Process each email
    for (const email of emailsToSend) {
      try {
        let sent = false;

        // Skip SendGrid entirely - use Gmail SMTP only
        // Use Gmail SMTP directly
        if (isMailHubConfigured()) {
          await sendMailHubEmail(email);
          sent = true;
        } else if (nodemailer && smtpConfig?.host && smtpConfig?.auth?.user && smtpConfig?.auth?.pass) {
          try {
            const transporter = nodemailer.createTransport(smtpConfig);
            await transporter.sendMail({
              from: `"BlizFlow" <${smtpConfig.auth.user}>`,
              to: email.to,
              subject: email.subject,
              html: email.html,
              text: email.text || email.html?.replace(/<[^>]*>/g, ''),
            });
            sent = true;
          } catch (smtpError: any) {
            console.error('SMTP send failed:', smtpError);
            throw smtpError;
          }
        }

        if (sent) {
          // Update email status to sent
          await updateDoc(doc(db, 'emailQueue', email.id), {
            status: 'sent',
            sentAt: Timestamp.now(),
          });
          results.success++;
        } else {
          throw new Error('No email service configured');
        }
      } catch (error: any) {
        // Update email status to failed
        const retryCount = (email.retryCount || 0) + 1;
        const maxRetries = 3;

        if (retryCount >= maxRetries) {
          await updateDoc(doc(db, 'emailQueue', email.id), {
            status: 'failed',
            error: error.message || 'Failed to send email',
            retryCount,
          });
        } else {
          await updateDoc(doc(db, 'emailQueue', email.id), {
            retryCount,
            error: error.message || 'Failed to send email',
          });
        }

        results.failed++;
        results.errors.push({
          emailId: email.id,
          to: email.to,
          error: error.message || 'Unknown error',
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${emailsToSend.length} emails: ${results.success} sent, ${results.failed} failed`,
      processed: results.success,
      failed: results.failed,
      errors: results.errors,
    });
  } catch (error: any) {
    console.error('Error processing email queue:', error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || 'Failed to process email queue',
      },
      { status: 500 }
    );
  }
}

