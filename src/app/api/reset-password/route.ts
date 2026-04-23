import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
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
 * API Route to send password reset email using Gmail SMTP only
 */
export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Note: Firebase Admin SDK not configured, skipping OAuth provider checks
    // In a production setup, you would check if the user has password-based auth
    // For now, we'll allow password reset for all email addresses

    // Generate password reset token using manual token creation
    // (Firebase Admin SDK not properly configured, using fallback method)
    let resetToken = '';
    let resetLink = '';

    try {
      // Always use manual token creation for now
      const crypto = await import('crypto');
      resetToken = crypto.randomBytes(32).toString('hex');

      // Store token in Firestore
      await setDoc(doc(db, 'passwordResetTokens', resetToken), {
        email,
        createdAt: Timestamp.now(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 3600000)), // 1 hour
        used: false,
      });

      // Create reset link
      resetLink = `${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/reset-password?token=${resetToken}`;

      console.log('Password reset token created for:', email);
    } catch (error: any) {
      console.error('Error creating password reset token:', error);
      // If user doesn't exist or other error, still return success for security
      return NextResponse.json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent.',
      });
    }

    // Use Gmail SMTP only (no SendGrid)
    if (!nodemailer) {
      return NextResponse.json(
        { error: 'Email service not configured. Please contact support.' },
        { status: 500 }
      );
    }

    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER || 'pcsome6@gmail.com';
    const smtpPass = process.env.SMTP_PASS || '';

    if (!smtpPass) {
      return NextResponse.json(
        { error: 'SMTP not configured. Please contact support.' },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const mailOptions = {
      from: `"BlizFlow" <${smtpUser}>`,
      to: email,
      subject: '🔐 Secure Password Reset - BlizFlow',
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta name="color-scheme" content="light dark">
          <meta name="supported-color-schemes" content="light dark">
          <title>Reset Your Password - BlizFlow</title>
          <style>
            /* Reset and base styles */
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }

            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.6;
              color: #1f2937;
              background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
              margin: 0;
              padding: 20px;
              -webkit-font-smoothing: antialiased;
              -moz-osx-font-smoothing: grayscale;
            }

            .email-wrapper {
              max-width: 600px;
              margin: 0 auto;
              background: #ffffff;
              border-radius: 20px;
              box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }

            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              padding: 40px 30px;
              text-align: center;
              position: relative;
            }

            .header::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse"><circle cx="50" cy="50" r="0.5" fill="%23ffffff" opacity="0.1"/></pattern></defs><rect width="100" height="100" fill="url(%23grain)"/></svg>');
              opacity: 0.1;
            }

            .logo {
              font-size: 28px;
              font-weight: 900;
              color: #ffffff;
              margin-bottom: 8px;
              text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
              position: relative;
              z-index: 1;
            }

            .logo .highlight {
              color: #fbbf24;
              text-shadow: 0 0 20px rgba(251, 191, 36, 0.5);
            }

            .header-icon {
              width: 64px;
              height: 64px;
              background: rgba(255, 255, 255, 0.2);
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0 auto 16px;
              backdrop-filter: blur(10px);
              border: 2px solid rgba(255, 255, 255, 0.3);
            }

            .content {
              padding: 40px 30px;
            }

            .greeting {
              font-size: 24px;
              font-weight: 700;
              color: #1f2937;
              margin-bottom: 16px;
              text-align: center;
            }

            .message {
              font-size: 16px;
              color: #4b5563;
              margin-bottom: 24px;
              line-height: 1.7;
              text-align: center;
            }

            .security-notice {
              background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
              border: 1px solid #f59e0b;
              border-radius: 12px;
              padding: 20px;
              margin: 24px 0;
              text-align: center;
            }

            .security-notice .icon {
              font-size: 24px;
              margin-bottom: 8px;
            }

            .security-notice .title {
              font-weight: 600;
              color: #92400e;
              margin-bottom: 4px;
            }

            .security-notice .text {
              color: #78350f;
              font-size: 14px;
            }

            .cta-button {
              display: inline-block;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: #ffffff;
              text-decoration: none;
              padding: 16px 32px;
              border-radius: 12px;
              font-weight: 600;
              font-size: 16px;
              text-align: center;
              margin: 24px 0;
              box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
              transition: all 0.3s ease;
              border: 2px solid transparent;
            }

            .cta-button:hover {
              transform: translateY(-2px);
              box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
              border-color: rgba(255, 255, 255, 0.2);
            }

            .link-display {
              background: #f8fafc;
              border: 2px dashed #d1d5db;
              border-radius: 8px;
              padding: 16px;
              margin: 20px 0;
              word-break: break-all;
              font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
              font-size: 12px;
              color: #6b7280;
              text-align: center;
            }

            .warning {
              background: #fef2f2;
              border-left: 4px solid #ef4444;
              padding: 16px;
              margin: 24px 0;
              border-radius: 0 8px 8px 0;
            }

            .warning .title {
              font-weight: 600;
              color: #dc2626;
              margin-bottom: 4px;
            }

            .warning .text {
              color: #991b1b;
              font-size: 14px;
            }

            .footer {
              background: #f9fafb;
              padding: 24px 30px;
              text-align: center;
              border-top: 1px solid #e5e7eb;
            }

            .footer-text {
              color: #6b7280;
              font-size: 14px;
              margin-bottom: 8px;
            }

            .footer-links {
              margin: 16px 0;
            }

            .footer-links a {
              color: #667eea;
              text-decoration: none;
              margin: 0 12px;
              font-size: 14px;
              font-weight: 500;
            }

            .footer-links a:hover {
              text-decoration: underline;
            }

            .copyright {
              color: #9ca3af;
              font-size: 12px;
              margin-top: 16px;
            }

            /* Mobile responsive */
            @media (max-width: 600px) {
              body {
                padding: 10px;
              }

              .email-wrapper {
                border-radius: 12px;
              }

              .header {
                padding: 30px 20px;
              }

              .content {
                padding: 30px 20px;
              }

              .greeting {
                font-size: 20px;
              }

              .cta-button {
                display: block;
                width: 100%;
                padding: 18px;
              }

              .link-display {
                font-size: 11px;
              }
            }

            /* Dark mode support */
            @media (prefers-color-scheme: dark) {
              body {
                background: linear-gradient(135deg, #1f2937 0%, #374151 100%);
                color: #f9fafb;
              }

              .email-wrapper {
                background: #111827;
                color: #f9fafb;
              }

              .message {
                color: #d1d5db;
              }

              .security-notice {
                background: linear-gradient(135deg, #451a03 0%, #78350f 100%);
                border-color: #d97706;
              }

              .footer {
                background: #1f2937;
                border-top-color: #374151;
              }

              .footer-text {
                color: #9ca3af;
              }

              .copyright {
                color: #6b7280;
              }
            }
          </style>
        </head>
        <body>
          <div class="email-wrapper">
            <!-- Header -->
            <div class="header">
              <div class="header-icon">
                🔐
              </div>
              <div class="logo">
                Bliz<span class="highlight">Flow</span>
              </div>
            </div>

            <!-- Content -->
            <div class="content">
              <h1 class="greeting">Reset Your Password</h1>

              <p class="message">
                We received a request to reset your password for your BlizFlow account.
                Don't worry, we've got you covered! Click the button below to create a new secure password.
              </p>

              <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin: 20px 0; border-left: 4px solid #667eea;">
                <p style="margin: 0; color: #4b5563; font-size: 14px;">
                  <strong>Requested:</strong> ${new Date().toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      })}
                </p>
              </div>

              <!-- Security Notice -->
              <div class="security-notice">
                <div class="icon">🛡️</div>
                <div class="title">Security First</div>
                <div class="text">
                  This link will expire in 1 hour for your security. If you didn't request this reset, please ignore this email.
                </div>
              </div>

              <!-- CTA Button -->
              <div style="text-align: center;">
                <a href="${resetLink}" class="cta-button">
                  🔑 Reset My Password
                </a>
              </div>

              <!-- Alternative Link -->
              <div class="link-display">
                <strong>If the button doesn't work, copy and paste this link:</strong><br>
                ${resetLink}
              </div>

              <!-- Warning -->
              <div class="warning">
                <div class="title">⚠️ Didn't request this reset?</div>
                <div class="text">
                  If you didn't ask to reset your password, please ignore this email.
                  Your account is still secure and no changes have been made.
                </div>
              </div>
            </div>

            <!-- Footer -->
            <div class="footer">
              <p class="footer-text">
                Need help? Contact our support team anytime.
              </p>

              <div class="footer-links">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/contact">Contact Support</a>
                <a href="${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/help-center">Help Center</a>
                <a href="${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/privacy">Privacy Policy</a>
              </div>

              <p class="copyright">
                © ${new Date().getFullYear()} BlizFlow Intelligence Systems. All rights reserved.<br>
                This is an automated message. Please do not reply to this email.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
BlizFlow - Reset Your Password

Hello,

  We received a request to reset your password for your BlizFlow account.

To reset your password, please click the link below:
${resetLink}

This link will expire in 1 hour for security reasons.

If you didn't request this password reset, please ignore this email.
Your account is still secure and no changes have been made.

Need help ? Contact our support team.

© ${new Date().getFullYear()} BlizFlow Intelligence Systems

---
  This is an automated message.Please do not reply to this email.
      `.trim(),
    };

    try {
      await transporter.sendMail(mailOptions);
      return NextResponse.json({
        success: true,
        message: 'Password reset email sent via Gmail SMTP',
      });
    } catch (error: any) {
      console.error('Error sending password reset email:', error);
      return NextResponse.json(
        { error: `Failed to send email: ${error.message} ` },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error in reset-password route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process password reset request' },
      { status: 500 }
    );
  }
}
