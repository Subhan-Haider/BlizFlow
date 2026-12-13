import { isMailHubConfigured, sendMailHubEmail } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import sendGridService from '@/services/sendGridService';
import smtpAccountService from '@/services/smtpAccountService';

// Dynamically import nodemailer to handle cases where it's not installed
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  // nodemailer not installed - will use fallback
  nodemailer = null;
}

/**
 * API Route to send invoice email
 * Uses Nodemailer with SMTP to send emails from the logged-in user's email
 */

export async function POST(request: NextRequest) {
  try {
    if (isMailHubConfigured() && !(await verifyAuthToken(request))) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const { from, to, subject, html, text, invoiceNumber, invoice, userId, emailFormat } = await request.json();

    if (!from || !to || !subject || !html) {
      return NextResponse.json(
        { error: 'Missing required fields: from, to, subject, html' },
        { status: 400 }
      );
    }

    if (isMailHubConfigured() && !(invoice && invoiceNumber)) {
      const result = await sendMailHubEmail({ to, subject, html, text });
      return NextResponse.json({ success: true, ...result });
    }

    // Get user's email format preference if userId is provided
    let userEmailFormat: 'pdf' | 'html' | 'both' = emailFormat || 'both';
    if (userId && !emailFormat) {
      try {
        const { adminDb } = await import('@/lib/firebase-admin');
        if (adminDb) {
          const invoiceSettingsDoc = await adminDb.collection(`users/${userId}/settings`).doc('invoice').get();
          if (invoiceSettingsDoc.exists) {
            const settings = invoiceSettingsDoc.data()!;
            userEmailFormat = settings.emailFormat || 'both';
          }
        }
      } catch (error) {
        console.warn('Could not load user email format setting, using default:', error);
      }
    }

    // Skip SendGrid entirely - use Gmail SMTP only
    // Check if nodemailer is installed
    if (!nodemailer) {
      console.warn('Nodemailer not installed. Email will use mailto fallback.');
      return NextResponse.json({
        success: false,
        message: 'Nodemailer not installed. Please run: npm install nodemailer @types/nodemailer',
        fallback: true,
        error: 'NODEMAILER_NOT_INSTALLED',
      });
    }

    // Try to get SMTP account from admin panel first
    let smtpAccount: any = null;
    try {
      // In a server environment, we can't reliably use the client SDK for this query without permissions.
      // We'll rely on the .env.local fallback for now to prevent permission-denied noise in the console.
      // smtpAccount = await smtpAccountService.getNextAvailableAccount();
    } catch (error) {
      console.warn('Could not load SMTP accounts from Firestore:', error);
    }

    // Get SMTP configuration - prioritize admin panel accounts, then environment variables
    let smtpHost: string;
    let smtpPort: number;
    let smtpUser: string;
    let smtpPass: string;
    let smtpSecure: boolean;
    let smtpRequireTLS: boolean;

    if (smtpAccount) {
      // Use SMTP account from admin panel
      smtpHost = smtpAccount.host;
      smtpPort = smtpAccount.port;
      smtpUser = smtpAccount.username;
      smtpPass = smtpAccount.password;
      smtpSecure = smtpAccount.secure || smtpAccount.port === 465;
      smtpRequireTLS = smtpAccount.requireTLS !== false && smtpAccount.port === 587;

      console.log('Using SMTP account from admin panel:', smtpAccount.name);

      // Increment account usage count
      try {
        await smtpAccountService.incrementAccountCount(smtpAccount.id!);
      } catch (error) {
        console.warn('Failed to increment SMTP account usage:', error);
      }
    } else {
      // Fallback to environment variables
      smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
      smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
      smtpUser = process.env.SMTP_USER || 'pcsome6@gmail.com';
      smtpPass = process.env.SMTP_PASS || '';
      smtpSecure = process.env.SMTP_SECURE === 'true';
      smtpRequireTLS = process.env.SMTP_REQUIRE_TLS !== 'false';
    }

    // If no SMTP password configured, fall back to mailto
    if (!smtpPass) {
      console.warn('SMTP not configured. Email will use mailto fallback.');
      return NextResponse.json({
        success: false,
        message: 'SMTP not configured. Please add SMTP accounts in Admin > SMTP Accounts or add SMTP_PASS to .env.local file. See SMTP_SETUP.md for instructions.',
        fallback: true,
        error: 'SMTP_NOT_CONFIGURED',
      });
    }

    // Create transporter
    // We remove rejectUnauthorized: false because it causes Gmail to drop the connection with a 421 error
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, // true for 465, false for 587
      auth: {
        user: smtpUser,
        pass: smtpPass,
      }
    });

    // Verify connection
    try {
      await transporter.verify();
    } catch (verifyError: any) {
      console.error('SMTP verification failed:', verifyError);
      return NextResponse.json(
        {
          error: 'SMTP connection failed. Please check your email settings.',
          details: verifyError.message
        },
        { status: 500 }
      );
    }

    // Generate PDF attachment if invoice data is provided
    let attachments: any[] = [];
    if (invoice && invoiceNumber) {
      try {
        console.log('Generating invoice attachment for:', invoiceNumber);

        // Generate invoice HTML for attachment (pass userId to get custom colors)
        const { generateInvoiceHTML } = await import('@/lib/utils/invoice-pdf');
        const invoiceHTML = await generateInvoiceHTML(invoice, undefined, userId);

        if (!invoiceHTML) {
          console.warn('Failed to generate invoice HTML');
        } else {
          console.log('Invoice HTML generated successfully, length:', invoiceHTML.length);

          // Attach PDF if requested
          if (userEmailFormat === 'pdf' || userEmailFormat === 'both') {
            try {
              // Generate real PDF buffer using server-side utility
              const { generateInvoicePDFBuffer } = await import('@/lib/utils/server-pdf');
              const pdfBuffer = await generateInvoicePDFBuffer(invoice);
              
              // Attach as PDF file
              attachments.push({
                filename: `Invoice-${invoiceNumber}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf',
              });
              console.log('Invoice PDF attachment prepared');
            } catch (pdfGenError) {
              console.error('Real PDF generation failed:', pdfGenError);
              // If PDF was the only requested format, fallback to HTML
              if (userEmailFormat === 'pdf') {
                attachments.push({
                  filename: `Invoice-${invoiceNumber}.html`,
                  content: invoiceHTML,
                  contentType: 'text/html',
                });
              }
            }
          }

          // Attach HTML if requested
          if (userEmailFormat === 'html' || userEmailFormat === 'both') {
            attachments.push({
              filename: `Invoice-${invoiceNumber}.html`,
              content: invoiceHTML,
              contentType: 'text/html',
            });
            console.log('Invoice HTML attachment prepared');
          }
        }
      } catch (pdfError: any) {
        console.error('Failed to generate invoice attachment:', pdfError);
        // Still try to attach HTML as fallback (pass userId to get custom colors)
        try {
          const { generateInvoiceHTML } = await import('@/lib/utils/invoice-pdf');
          const invoiceHTML = await generateInvoiceHTML(invoice, undefined, userId);
          if (invoiceHTML) {
            attachments.push({
              filename: `Invoice-${invoiceNumber}.html`,
              content: invoiceHTML,
              contentType: 'text/html',
            });
            console.log('Fallback HTML attachment created');
          }
        } catch (fallbackError) {
          console.error('Even fallback attachment failed:', fallbackError);
        }
      }
    } else {
      console.warn('No invoice data or invoice number provided for attachment');
    }

    // Send email
    // CRITICAL: We MUST use the authenticated smtpUser as the From address, otherwise Gmail throws 421/550 errors for spoofing.
    const mailOptions: any = {
      from: process.env.SMTP_FROM || `"BlizFlow" <${smtpUser}>`, // Force sender to match the authenticated account
      replyTo: from, // Send replies to the user who actually generated the invoice
      to: to,
      subject: subject,
      html: html,
      text: text || html.replace(/<[^>]*>/g, ''), // Plain text fallback
    };

    // Always include attachments if we have any
    if (attachments.length > 0) {
      mailOptions.attachments = attachments;
      console.log('Email will include attachments:', attachments.map(a => a.filename).join(', '));
    } else {
      console.warn('No attachments will be included in email');
    }

    const info = await transporter.sendMail(mailOptions);

    console.log('Email sent successfully:', {
      messageId: info.messageId,
      from,
      to,
      subject,
      invoiceNumber,
      attachmentsCount: attachments.length,
      attachmentTypes: attachments.map(a => a.filename),
    });

    return NextResponse.json({
      success: true,
      message: `Email sent successfully from ${from} to ${to}`,
      messageId: info.messageId,
      attachmentsCount: attachments.length,
      attachmentFiles: attachments.map(a => a.filename),
    });
  } catch (error: any) {
    console.error('Error sending email:', error);

    // Provide helpful error messages
    let errorMessage = 'Failed to send email';
    if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed. Please check your email and password.';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Could not connect to email server. Please check SMTP settings.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      { error: errorMessage, details: error.code || error.message },
      { status: 500 }
    );
  }
}

