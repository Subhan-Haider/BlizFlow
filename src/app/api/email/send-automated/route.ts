import { shouldUseMailHub, sendMailHubEmail, type MailHubAttachment } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import emailAutomationService, { EmailTrigger } from '@/services/emailAutomationService';
import sendGridService from '@/services/sendGridService';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import DOMAIN_CONFIG from '@/config/domain';

// Dynamically import nodemailer
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null;
}

/**
 * API Route to trigger automated emails
 * This can be called from client or server-side
 * Now sends emails immediately instead of just queueing
 */
export async function POST(request: NextRequest) {
  try {
    const { trigger, email, variables, subject: providedSubject, html: providedHtml, text: providedText, attachments, receiptImage } = await request.json();
    const isPosReceipt = trigger === 'pos_receipt';
    const useMailHub = isPosReceipt || shouldUseMailHub();
    if (useMailHub && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }

    if (!trigger || !email) {
      return NextResponse.json(
        { success: false, message: 'Trigger and email are required' },
        { status: 400 }
      );
    }

    // Get automation configuration (optional if custom subject/html/text provided)
    let automation = null;
    try {
      automation = await emailAutomationService.getAutomationByTrigger(trigger as EmailTrigger);
    } catch (error) {
      // Automation not required if custom content provided
      if (!providedSubject || !providedHtml) {
        return NextResponse.json(
          { success: false, message: 'No automation configured and no custom content provided' },
          { status: 404 }
        );
      }
    }

    // Use provided subject/html/text if available, otherwise use automation template
    let finalSubject = providedSubject || automation?.subject || 'Receipt';
    let finalHtml = providedHtml || automation?.html || '';
    let finalText = providedText || automation?.text || '';

    // Replace variables
    Object.entries(variables || {}).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      finalSubject = finalSubject.replace(regex, value as string);
      finalHtml = finalHtml.replace(regex, value as string);
      finalText = finalText.replace(regex, value as string);
    });

    // Replace default variables
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
    finalSubject = finalSubject.replace(/{{appUrl}}/g, appUrl);
    finalHtml = finalHtml.replace(/{{appUrl}}/g, appUrl);
    finalText = finalText.replace(/{{appUrl}}/g, appUrl);

    if (useMailHub) {
      if (attachments?.length) {
        return NextResponse.json({ success: false, error: 'This email workflow does not accept custom file attachments.' }, { status: 422 });
      }

      const receiptFiles: MailHubAttachment[] = [];
      if (isPosReceipt) {
        if (!finalHtml.trim()) {
          return NextResponse.json({ error: 'Receipt HTML is required' }, { status: 400 });
        }
        const receiptNumber = String(variables?.transactionNumber || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 96);
        const basename = receiptNumber ? `Receipt-${receiptNumber}` : 'Receipt';
        receiptFiles.push({
          filename: `${basename}.html`,
          content: Buffer.from(finalHtml, 'utf8').toString('base64'),
          contentType: 'text/html',
        });
        if (receiptImage !== undefined) {
          if (typeof receiptImage !== 'string' || receiptImage.length > 1_398_104 ||
              !receiptImage.startsWith('iVBORw0KGgo') || !/^[A-Za-z0-9+/]+={0,2}$/.test(receiptImage)) {
            return NextResponse.json({ error: 'Invalid receipt PNG attachment' }, { status: 422 });
          }
          receiptFiles.push({ filename: `${basename}.png`, content: receiptImage, contentType: 'image/png' });
        }
      }
      const result = await sendMailHubEmail({
        to: email, subject: finalSubject, html: finalHtml, text: finalText,
        attachments: receiptFiles.length ? receiptFiles : undefined,
      });
      return NextResponse.json({ success: true, ...result, attachmentFiles: receiptFiles.map(file => file.filename) });
    }

    // Get email settings
    let sendGridEnabled = false;
    let sendGridApiKey = '';
    let smtpConfig: any = null;

    try {
      const apiSettingsRef = doc(db, 'systemSettings', 'api');
      const apiSettingsDoc = await getDoc(apiSettingsRef);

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
    } catch (error) {
      console.warn('Could not load API settings from Firestore:', error);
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

    let emailSent = false;

    // Skip SendGrid entirely - use Gmail SMTP only
    // Use Gmail SMTP directly
    if (nodemailer && smtpConfig?.host && smtpConfig?.auth?.user && smtpConfig?.auth?.pass) {
      try {
        const transporter = nodemailer.createTransport(smtpConfig);
        await transporter.verify();

        // Format attachments for nodemailer
        const formattedAttachments = (attachments || []).map((att: { content: string; filename: string; type?: string }) => {
          // Ensure content is base64 string (not data URL)
          let content = att.content;
          if (content.startsWith('data:')) {
            // Remove data URL prefix if present
            content = content.replace(/^data:[^;]+;base64,/, '');
          }

          return {
            filename: att.filename,
            content: content,
            encoding: 'base64',
            contentType: att.type || 'application/octet-stream',
          };
        });

        await transporter.sendMail({
          from: `"BlizFlow" <${smtpConfig.auth.user}>`,
          to: email,
          subject: finalSubject,
          html: finalHtml,
          text: finalText || finalHtml.replace(/<[^>]*>/g, ''),
          attachments: formattedAttachments,
        });
        emailSent = true;
      } catch (smtpError: any) {
        console.error('SMTP send failed:', smtpError);
        return NextResponse.json(
          { success: false, message: `Failed to send email: ${smtpError.message}` },
          { status: 500 }
        );
      }
    }

    if (!emailSent) {
      return NextResponse.json(
        { success: false, message: 'Email service not configured. Please configure SMTP or SendGrid in Admin > API Settings.' },
        { status: 500 }
      );
    }

    // Queue for tracking
    await emailAutomationService.triggerEmail(trigger as EmailTrigger, email, variables || {});

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
    });
  } catch (error: any) {
    console.error('Error in send-automated route:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to process request' },
      { status: 500 }
    );
  }
}

