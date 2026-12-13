import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { allowPublicMailRequest, isMailHubConfigured, sendMailHubEmail } from '@/lib/mailhub';
import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';

// Dynamically import nodemailer
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null;
}

/**
 * Get admin emails from Firestore
 */
async function getAdminEmails(): Promise<string[]> {
  try {
    const adminEmails: string[] = [];

    // Attempt to get super admins from users collection
    // Note: This may fail with 'Missing or insufficient permissions' if unauthenticated
    try {
      const superAdminsQuery = query(
        collection(db, 'users'),
        where('isSuperAdmin', '==', true)
      );
      const superAdminsSnapshot = await getDocs(superAdminsQuery);

      superAdminsSnapshot.forEach((doc) => {
        const userData = doc.data();
        if (userData.email) {
          adminEmails.push(userData.email.toLowerCase().trim());
        }
      });

      // Also check for users with role 'super_admin'
      const superAdminRoleQuery = query(
        collection(db, 'users'),
        where('role', '==', 'super_admin')
      );
      const superAdminRoleSnapshot = await getDocs(superAdminRoleQuery);

      superAdminRoleSnapshot.forEach((doc) => {
        const userData = doc.data();
        if (userData.email) {
          const email = userData.email.toLowerCase().trim();
          if (!adminEmails.includes(email)) {
            adminEmails.push(email);
          }
        }
      });
    } catch (permError: any) {
      // Silence permission errors - standard behavior for unauthenticated API requests
      if (permError.code !== 'permission-denied') {
        console.warn('[Contact API] Note: Administrative lookup restricted. Using fallback notifications.');
      }
    }

    // Add default super admin emails (keep existing admin emails as fallback)
    const defaultSuperAdminEmails = [
      'hello@subhanh.com',
      'info@blizflow.online',
      'info@santabox.shop', // Keep as fallback
      'setupg98@gmail.com', // Keep as fallback
    ];

    defaultSuperAdminEmails.forEach(email => {
      const normalizedEmail = email.toLowerCase().trim();
      if (!adminEmails.includes(normalizedEmail)) {
        adminEmails.push(normalizedEmail);
      }
    });

    // If still no emails found, use environment variable or default
    if (adminEmails.length === 0) {
      const defaultEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'hello@subhanh.com';
      adminEmails.push(defaultEmail.toLowerCase().trim());
    }

    // Remove duplicates and return
    return [...new Set(adminEmails)];
  } catch (error) {
    console.error('Error getting admin emails:', error);
    // Fallback to default emails
    return [
      'hello@subhanh.com',
      'info@blizflow.online',
      'info@santabox.shop', // Keep as fallback
      'setupg98@gmail.com', // Keep as fallback
      process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'hello@subhanh.com',
    ].filter(Boolean).map(e => e.toLowerCase().trim());
  }
}

/**
 * Send email notification to admins
 */
async function sendAdminNotification(
  name: string,
  email: string,
  subject: string,
  message: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const adminEmails = isMailHubConfigured()
      ? [process.env.ADMIN_EMAIL?.trim() || 'hello@subhanh.com']
      : await getAdminEmails();

    if (adminEmails.length === 0) {
      return { success: false, error: 'No admin emails configured' };
    }

    // Create email content
    const emailSubject = `New Contact Form Message: ${subject}`;
    const emailHTML = renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h2 style="${emailStyles.heading}">New Contact Form Message</h2>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="field">
                <div class="label">From:</div>
                <div class="value">${name} (${email})</div>
              </div>
              <div class="field">
                <div class="label">Subject:</div>
                <div class="value">${subject}</div>
              </div>
              <div class="field">
                <div class="label">Message:</div>
                <div class="message-box" style="${emailStyles.panel}">${message.replace(/\n/g, '<br>')}</div>
              </div>
              <div class="footer" style="${emailStyles.footer}">
                <p>This message was sent from the BlizFlow contact form.</p>
                <p>You can reply directly to: <a href="mailto:${email}">${email}</a></p>
              </div>
            </div>
          </div>
        `, `<style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #047857 0%, #115e59 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
            .content { background: #f9fafb; padding: 20px; border-radius: 0 0 8px 8px; }
            .field { margin-bottom: 15px; }
            .label { font-weight: bold; color: #047857; margin-bottom: 5px; }
            .value { color: #333; }
            .message-box { background: white; padding: 15px; border-left: 4px solid #047857; margin-top: 10px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>`);

    const emailText = `
New Contact Form Message

From: ${name} (${email})
Subject: ${subject}

Message:
${message}

---
This message was sent from the BlizFlow contact form.
Reply to: ${email}
    `;

    if (isMailHubConfigured()) {
      await sendMailHubEmail({ to: adminEmails, subject: emailSubject, html: emailHTML });
      return { success: true };
    }

    // Get SMTP configuration
    let smtpConfig: any = null;

    // Try to get from environment variables first
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpHost && smtpUser && smtpPass) {
      smtpConfig = {
        host: smtpHost,
        port: parseInt(smtpPort || '587'),
        secure: smtpPort === '465',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      };
    } else {
      // Try to get from Firestore systemSettings
      try {
        const apiSettingsQuery = query(collection(db, 'systemSettings'), where('__name__', '==', 'api'));
        const apiSettingsSnapshot = await getDocs(apiSettingsQuery);

        if (!apiSettingsSnapshot.empty) {
          const apiSettings = apiSettingsSnapshot.docs[0].data();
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
    }

    if (!smtpConfig || !smtpConfig.host || !smtpConfig.auth?.user || !smtpConfig.auth?.pass) {
      console.warn('SMTP not configured. Contact message saved but email not sent.');
      return { success: false, error: 'SMTP not configured' };
    }

    if (!nodemailer) {
      console.warn('Nodemailer not installed. Contact message saved but email not sent.');
      return { success: false, error: 'Email service not available' };
    }

    // Create transporter and send email
    const transporter = nodemailer.createTransport(smtpConfig);
    await transporter.verify();

    // Send to all admin emails
    const emailPromises = adminEmails.map(adminEmail =>
      transporter.sendMail({
        from: `"BlizFlow Contact Form" <${smtpConfig.auth.user}>`,
        to: adminEmail,
        replyTo: email,
        subject: emailSubject,
        html: emailHTML,
        text: emailText,
      })
    );

    await Promise.all(emailPromises);

    return { success: true };
  } catch (error: any) {
    console.error('Error sending admin notification email:', error);
    return { success: false, error: error.message || 'Failed to send email' };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, email, subject, message } = await request.json();

    // Validate input
    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { success: false, error: 'All fields are required' },
        { status: 400 }
      );
    }

    if (!email.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Invalid email address' },
        { status: 400 }
      );
    }

    if (isMailHubConfigured() && (typeof email !== 'string' || !allowPublicMailRequest('contact', email))) {
      return NextResponse.json({ success: false, error: 'Too many email requests. Try again later.' }, { status: 429 });
    }

    // Save message to Firestore
    let messageSaved = false;
    try {
      await addDoc(collection(db, 'contactMessages'), {
        name,
        email: email.toLowerCase().trim(),
        subject,
        message,
        status: 'new',
        createdAt: Timestamp.now(),
        read: false,
      });
      messageSaved = true;
      console.log('Contact message saved to Firestore successfully');
    } catch (error: any) {
      console.error('Error saving contact message to Firestore:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      // Continue even if saving fails - still try to send email
      // But log the error for debugging
    }

    // Send email notification to admins
    const emailResult = await sendAdminNotification(name, email, subject, message);

    if (emailResult.success) {
      return NextResponse.json({
        success: true,
        message: 'Message sent successfully! We\'ll get back to you soon.',
        saved: messageSaved,
      });
    } else {
      // Message saved but email failed - still return success
      console.warn('Contact message email notification failed:', emailResult.error);
      return NextResponse.json({
        success: true,
        message: messageSaved
          ? 'Message received! We\'ll get back to you soon.'
          : 'Message received! (Note: Could not save to database, but email was attempted)',
        warning: messageSaved
          ? 'Email notification could not be sent, but your message was saved.'
          : 'Could not save message or send email. Please try again or contact us directly.',
        saved: messageSaved,
      });
    }
  } catch (error: any) {
    console.error('Error in contact route:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to process contact form' },
      { status: 500 }
    );
  }
}

