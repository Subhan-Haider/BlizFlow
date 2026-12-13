import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import DOMAIN_CONFIG from '@/config/domain';

/**
 * API route to send email verification link
 * This uses Firebase Admin SDK to generate verification links
 */
export async function POST(request: NextRequest) {
  try {
    const { userId, email } = await request.json();

    if (!userId || !email) {
      return NextResponse.json(
        { success: false, error: 'User ID and email are required' },
        { status: 400 }
      );
    }

    if (!adminAuth) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not configured' },
        { status: 500 }
      );
    }

    // Get user by UID
    const user = await adminAuth.getUser(userId);

    if (!user.email || user.email.toLowerCase() !== String(email).trim().toLowerCase()) {
      return NextResponse.json({ success: false, error: 'Email does not match this account' }, { status: 400 });
    }
    if (user.emailVerified) {
      return NextResponse.json({
        success: true,
        message: 'Email is already verified',
        alreadyVerified: true,
      });
    }

    // Generate email verification link
    // Firebase Admin SDK generates a link with oobCode, we'll extract it and create our own URL
    const actionCodeSettings = {
      url: `${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/verify-email`,
      handleCodeInApp: false,
    };

    const firebaseLink = await adminAuth.generateEmailVerificationLink(user.email, actionCodeSettings);

    // Extract oobCode from Firebase link
    const urlObj = new URL(firebaseLink);
    const oobCode = urlObj.searchParams.get('oobCode');

    if (!oobCode) {
      return NextResponse.json(
        { success: false, error: 'Failed to generate verification link' },
        { status: 500 }
      );
    }

    // Create our own verification URL
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
    const link = `${appUrl}/verify-email?mode=verifyEmail&oobCode=${oobCode}`;

    // Send email with verification link via email service
    try {
      const emailHtml = renderPremiumEmail(`
          <h1 style="${emailStyles.heading}">Verify your email</h1>
          <p>Thank you for choosing <strong>BlizFlow</strong>. To finish setting up your account, please verify your email address below.</p>
          <p><a href="${link}" class="button" style="${emailStyles.button}">Verify Email Address</a></p>
          <p>Or paste this link: ${link}</p>
        `, `<style>
            /* Simplified styles for email compatibility */
            body { font-family: sans-serif; line-height: 1.6; color: #333; }
            .button { display: inline-block; padding: 12px 24px; background: #3b82f6; color: white !important; text-decoration: none; border-radius: 6px; font-weight: bold; }
          </style>`);

      // Send email via email routing service
      const emailRoutingService = (await import('@/services/emailRoutingService')).default;
      const fromEmail = process.env.SMTP_FROM || 'noreply@blizflow.online';
      const emailResult = await emailRoutingService.sendEmail('emailVerification', {
        to: user.email,
        from: fromEmail,
        subject: 'Verify Your Email Address - BlizFlow',
        html: emailHtml,
        text: `Please verify your email address by clicking this link: ${link}`,
      });

      if (emailResult.success) {
        return NextResponse.json({
          success: true,
          message: 'Verification email sent successfully',
          messageId: emailResult.messageId,
        });
      } else {
        console.error('❌ Verification email failed to send:', emailResult.error);
        console.log('----------------------------------------------------');
        console.log('🔑 EMAIL VERIFICATION LINK (FALLBACK):');
        console.log(link);
        console.log('----------------------------------------------------');

        return NextResponse.json(
          {
            success: false,
            error: emailResult.error || 'Failed to send verification email',
            link: process.env.NODE_ENV === 'development' ? link : undefined,
            isDev: process.env.NODE_ENV === 'development'
          },
          { status: 500 }
        );
      }
    } catch (emailError: any) {
      console.error('Error sending verification email:', emailError);
      return NextResponse.json(
        { success: false, error: emailError.message || 'Failed to send verification email' },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error in send-verification-email route:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to send verification email' },
      { status: 500 }
    );
  }
}
