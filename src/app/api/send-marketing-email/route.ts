import { isMailHubConfigured, sendMailHubEmail } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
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
 * API Route to send marketing emails
 * Supports sending to single or multiple recipients
 */
export async function POST(request: NextRequest) {
  try {
    if (isMailHubConfigured() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const { from, to, subject, html, text, recipients } = await request.json();

    // Validate required fields
    if (!from || !subject || !html) {
      return NextResponse.json(
        { error: 'Missing required fields: from, subject, html' },
        { status: 400 }
      );
    }

    // Support both single recipient (to) and multiple recipients (recipients array)
    const emailRecipients = recipients && recipients.length > 0 ? recipients : (to ? [to] : []);

    if (emailRecipients.length === 0) {
      return NextResponse.json(
        { error: 'No recipients specified. Provide either "to" or "recipients" array' },
        { status: 400 }
      );
    }

    // Skip SendGrid entirely - use Gmail SMTP only
    // Use Gmail SMTP directly
    if (isMailHubConfigured()) {
      const result = await sendMailHubEmail({ to: emailRecipients, subject, html, text });
      return NextResponse.json({ success: true, ...result });
    }

    if (!nodemailer) {
      return NextResponse.json(
        {
          success: false,
          error: 'NODEMAILER_NOT_INSTALLED',
          message: 'Nodemailer is not installed. Please run: npm install nodemailer @types/nodemailer',
        },
        { status: 500 }
      );
    }

    // Get SMTP settings from environment or Firestore
    let smtpConfig = {
      host: process.env.SMTP_HOST || '',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    };

    // Try to get SMTP settings from Firestore
    try {
      const apiSettingsRef = doc(db, 'systemSettings', 'api');
      const apiSettingsDoc = await getDoc(apiSettingsRef);

      if (apiSettingsDoc.exists()) {
        const apiSettings = apiSettingsDoc.data();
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
    } catch (error) {
      console.warn('Could not load SMTP settings from Firestore:', error);
    }

    // Validate SMTP configuration
    if (!smtpConfig.host || !smtpConfig.auth.user || !smtpConfig.auth.pass) {
      return NextResponse.json(
        {
          success: false,
          error: 'SMTP_NOT_CONFIGURED',
          message: 'SMTP is not configured. Please configure SMTP settings in Admin > API Settings or add to .env.local',
        },
        { status: 500 }
      );
    }

    // Create transporter
    const transporter = nodemailer.createTransport(smtpConfig);

    // Verify connection
    try {
      await transporter.verify();
      console.log('SMTP server is ready to send emails');
    } catch (verifyError: any) {
      console.error('SMTP verification failed:', verifyError);
      return NextResponse.json(
        {
          success: false,
          error: 'SMTP_VERIFICATION_FAILED',
          message: `SMTP connection failed: ${verifyError.message}`,
        },
        { status: 500 }
      );
    }

    // Send emails to all recipients
    const sendPromises = emailRecipients.map((recipient: string) =>
      transporter.sendMail({
        from: `"BlizFlow" <${smtpConfig.auth.user}>`,
        to: recipient,
        subject,
        html,
        text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      })
    );

    const results = await Promise.allSettled(sendPromises);
    const successCount = results.filter(r => r.status === 'fulfilled').length;
    const failedCount = results.length - successCount;

    // Log results
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        console.log(`Email sent successfully to ${emailRecipients[index]}:`, result.value.messageId);
      } else {
        console.error(`Failed to send email to ${emailRecipients[index]}:`, result.reason);
      }
    });

    if (successCount > 0) {
      return NextResponse.json({
        success: true,
        message: `Email sent successfully to ${successCount} recipient(s) via SMTP`,
        sent: successCount,
        failed: failedCount,
        method: 'smtp',
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'ALL_EMAILS_FAILED',
          message: 'Failed to send emails to all recipients',
          details: results.map((r, i) => ({
            recipient: emailRecipients[i],
            error: r.status === 'rejected' ? r.reason.message : 'Unknown error',
          })),
        },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error sending marketing email:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.code || 'UNKNOWN_ERROR',
        message: error.message || 'Failed to send email',
      },
      { status: 500 }
    );
  }
}

