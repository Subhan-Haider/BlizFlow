import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import DOMAIN_CONFIG from '@/config/domain';
import { verifyAuthToken } from '@/lib/api-auth';
import { sendMailHubEmail, shouldUseMailHub } from '@/lib/mailhub';

// Use centralized Firebase Admin services

// Use centralized Firebase Admin services

// Dynamically import nodemailer
let nodemailer: any;
try {
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null;
}

// Import SendGrid service
let sendGridService: any;
try {
  sendGridService = require('@/services/sendGridService').default;
} catch (e) {
  sendGridService = null;
}

/**
 * Send admin invitation email
 */
async function sendAdminInvitationEmail(email: string, password: string, activationCode: string, db: any) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;

  const emailSubject = 'Welcome to BlizFlow - Admin Account Created';
  const emailHTML = renderPremiumEmail(`
      <div class="container" style="${emailStyles.container}">
        <div class="header" style="${emailStyles.header}">
          <h1 style="${emailStyles.heading}">🎉 Welcome to BlizFlow!</h1>
          <p>Your Admin Account Has Been Created</p>
        </div>
        <div class="content" style="${emailStyles.content}">
          <p>Hello,</p>
          <p>You have been invited to join BlizFlow as an administrator. Your account has been created and you can now access the admin panel.</p>

          <div class="credentials">
            <h3>Your Login Credentials:</h3>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Password:</strong> ${password}</p>
            <p style="color: #d32f2f; font-size: 12px; margin-top: 10px;">⚠️ Please change your password after first login for security.</p>
          </div>

          <div class="credentials" style="background: #fff3cd; border-left-color: #ffc107;">
            <h3>Alternative Activation Method:</h3>
            <p><strong>Activation Code:</strong> <code style="background: #fff; padding: 4px 8px; border-radius: 4px; font-family: monospace;">${activationCode}</code></p>
            <p style="font-size: 12px; margin-top: 10px;">You can also activate your account using this code at: <a href="${appUrl}/activate-admin">${appUrl}/activate-admin</a></p>
          </div>

          <p>To get started:</p>
          <ol>
            <li>Visit the login page: <a href="${appUrl}/sign-in">${appUrl}/sign-in</a></li>
            <li>Sign in with your credentials above</li>
            <li>Change your password in your profile settings</li>
            <li>Start managing your business with BlizFlow!</li>
          </ol>

          <a href="${appUrl}/sign-in" class="button" style="${emailStyles.button}">Sign In Now</a>

          <p>If you have any questions, please contact the super admin who created your account.</p>
        </div>
        <div class="footer" style="${emailStyles.footer}">
          <p>This is an automated email from BlizFlow. Please do not reply to this email.</p>
        </div>
      </div>
    `, `<style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #047857 0%, #115e59 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; padding: 12px 30px; background: #047857; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .credentials { background: #fff; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #047857; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>`);

  const emailText = `
Welcome to BlizFlow!

Your Admin Account Has Been Created

Hello,

You have been invited to join BlizFlow as an administrator. Your account has been created and you can now access the admin panel.

Your Login Credentials:
Email: ${email}
Password: ${password}

⚠️ Please change your password after first login for security.

Alternative Activation Method:
Activation Code: ${activationCode}
You can also activate your account using this code at: ${appUrl}/activate-admin

To get started:
1. Visit the login page: ${appUrl}/sign-in
2. Sign in with your credentials above
3. Change your password in your profile settings
4. Start managing your business with BlizFlow!

If you have any questions, please contact the super admin who created your account.

This is an automated email from BlizFlow. Please do not reply to this email.
  `;

  if (shouldUseMailHub()) {
    await sendMailHubEmail({ to: email, subject: emailSubject, html: emailHTML, text: emailText });
    return;
  }

  // Try SendGrid first if available
  try {
    const apiSettingsDoc = await db.collection('systemSettings').doc('api').get();

    if (apiSettingsDoc.exists) {
      const apiSettings = apiSettingsDoc.data();
      const sendGridEnabled = apiSettings?.sendGridEnabled === true;
      const sendGridApiKey = apiSettings?.sendGridApiKey || '';

      if (sendGridEnabled && sendGridApiKey && sendGridApiKey !== '••••••••' && sendGridService) {
        sendGridService.initialize(sendGridApiKey);
        const result = await sendGridService.sendEmail({
          to: email,
          from: apiSettings?.smtpUser || process.env.SMTP_USER || 'noreply@blizflow.online',
          subject: emailSubject,
          html: emailHTML,
          text: emailText,
        });

        if (result.success) {
          console.log('Admin invitation email sent via SendGrid to:', email);
          return;
        }
      }
    }
  } catch (sendGridError) {
    console.warn('SendGrid failed, trying SMTP:', sendGridError);
  }

  // Fallback to SMTP
  if (!nodemailer) {
    console.warn('Nodemailer not installed. Cannot send admin invitation email.');
    return;
  }

  // Get SMTP settings
  let smtpConfig = {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  };

  // Try to get SMTP settings from Firestore
  try {
    const apiSettingsDoc = await db.collection('systemSettings').doc('api').get();

    if (apiSettingsDoc.exists) {
      const apiSettings = apiSettingsDoc.data();
      if (apiSettings?.smtpHost && apiSettings?.smtpUser && apiSettings?.smtpPass && apiSettings?.smtpPass !== '••••••••') {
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
    console.warn('SMTP not configured. Cannot send admin invitation email.');
    return;
  }

  // Create transporter and send email
  try {
    const transporter = nodemailer.createTransport(smtpConfig);

    await transporter.verify();

    await transporter.sendMail({
      from: `"BlizFlow" <${smtpConfig.auth.user}>`,
      to: email,
      subject: emailSubject,
      html: emailHTML,
      text: emailText,
    });

    console.log('Admin invitation email sent via SMTP to:', email);
  } catch (smtpError: any) {
    console.error('Failed to send admin invitation email via SMTP:', smtpError);
    throw smtpError;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Initialize Firebase Admin lazily (only at runtime)
    const auth = adminAuth;
    const db = adminDb;

    // Check if Firebase Admin is initialized
    if (!auth || !db) {
      return NextResponse.json(
        {
          success: false,
          message: 'Firebase Admin is not initialized. Please check server configuration.',
          error: 'FIREBASE_ADMIN_NOT_INITIALIZED'
        },
        { status: 500 }
      );
    }

    const requesterId = await verifyAuthToken(request);
    if (!requesterId) {
      return NextResponse.json({ success: false, message: 'Sign in to create an admin account' }, { status: 401 });
    }
    const requester = (await db.collection('users').doc(requesterId).get()).data();
    if (!requester?.isSuperAdmin && requester?.role !== 'super_admin') {
      return NextResponse.json({ success: false, message: 'Super admin access required' }, { status: 403 });
    }

    let requestBody;
    try {
      requestBody = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    const { email, password } = requestBody;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email and password are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Generate activation code
    const activationCode = `${Math.random().toString(36).substr(2, 9)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 4)}-${Math.random().toString(36).substr(2, 12)}`;

    // Check if user already exists
    let userRecord;
    let isNewUser = false;
    try {
      userRecord = await auth.getUserByEmail(email);
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        // User doesn't exist, create it
        try {
          userRecord = await auth.createUser({
            email,
            password,
            emailVerified: false,
          });
          isNewUser = true;
        } catch (createError: any) {
          console.error('Error creating user:', createError);
          return NextResponse.json(
            {
              success: false,
              message: createError.message || 'Failed to create user account',
              error: createError.code || 'USER_CREATION_FAILED'
            },
            { status: 500 }
          );
        }
      } else {
        console.error('Error checking user:', error);
        return NextResponse.json(
          {
            success: false,
            message: error.message || 'Failed to check if user exists',
            error: error.code || 'USER_CHECK_FAILED'
          },
          { status: 500 }
        );
      }
    }

    // Create or update admin profile in Firestore
    try {
      await db.collection('users').doc(userRecord.uid).set({
        email,
        role: 'admin',
        isAdmin: true,
        fullAccess: true,
        canManageUsers: true,
        permissions: ['*'], // All permissions
        activationCode: activationCode, // Store activation code
        activationCodeExpiry: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days expiry
        createdAt: new Date().toISOString(),
        createdBy: 'super_admin', // Track who created this admin
      }, { merge: true });
    } catch (firestoreError: any) {
      console.error('Error saving to Firestore:', firestoreError);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to save admin profile to database',
          error: firestoreError.message || 'FIRESTORE_ERROR'
        },
        { status: 500 }
      );
    }

    // Send invitation email (non-blocking)
    let emailSent = false;
    try {
      await sendAdminInvitationEmail(email, password, activationCode, db);
      emailSent = true;
    } catch (emailError: any) {
      console.error('Failed to send admin invitation email:', emailError);
      // Don't fail the whole request if email fails - account is still created
    }

    return NextResponse.json({
      success: true,
      message: emailSent
        ? `Admin account created successfully! Invitation email sent to ${email}`
        : `Admin account created successfully! Use activation code: ${activationCode}`,
      userId: userRecord.uid,
      activationCode: activationCode,
      emailSent: emailSent,
      activationUrl: `${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/activate-admin?code=${activationCode}`,
    });
  } catch (error: any) {
    console.error('Error creating admin account:', error);

    // Always return JSON, never HTML
    let errorMessage = 'Failed to create admin account';
    let errorCode = 'UNKNOWN_ERROR';

    if (error.code === 'auth/email-already-exists') {
      errorMessage = 'An account with this email already exists. You can update their role to admin instead.';
      errorCode = 'EMAIL_EXISTS';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Invalid email address';
      errorCode = 'INVALID_EMAIL';
    } else if (error.code === 'auth/weak-password') {
      errorMessage = 'Password is too weak';
      errorCode = 'WEAK_PASSWORD';
    } else if (error.message) {
      errorMessage = error.message;
      errorCode = error.code || 'UNKNOWN_ERROR';
    }

    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
        error: errorCode
      },
      { status: 500 }
    );
  }
}

