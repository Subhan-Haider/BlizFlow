import { NextRequest, NextResponse } from 'next/server';
import DOMAIN_CONFIG from '@/config/domain';

export async function POST(request: NextRequest) {
  try {
    const { email, type = 'email' } = await request.json();

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Email is required' },
        { status: 400 }
      );
    }

    // Generate a new verification code
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();

    // TODO: Store the code in your database/cache with expiration
    // For example: await storeVerificationCode(email, code, type);

    // TODO: Send the code via email or SMS based on type
    switch (type) {
      case 'email':
        // Send email with verification code
        try {
          const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
          const response = await fetch(`${baseUrl}/api/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email,
              otp: code,
              subject: 'Your Verification Code',
              message: `Your verification code is: ${code}`
            }),
          });

          if (!response.ok) {
            console.warn('Email sending failed, showing code for development');
            return NextResponse.json({
              success: false,
              message: 'Email sending failed. Configure SMTP to send emails.',
              otp: code // Show OTP in development
            });
          }
        } catch (emailError) {
          console.warn('Email service error:', emailError);
          return NextResponse.json({
            success: false,
            message: 'Email service temporarily unavailable',
            otp: code // Fallback for development
          });
        }
        break;

      case 'phone':
        // TODO: Implement SMS sending logic
        console.log(`SMS verification code for ${email}: ${code}`);
        break;

      case '2fa':
        // TODO: Implement 2FA logic (this might not need resending)
        console.log(`2FA code for ${email}: ${code}`);
        break;

      default:
        return NextResponse.json(
          { success: false, message: 'Invalid verification type' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      message: `Verification code sent to ${email}`,
      type
    });

  } catch (error) {
    console.error('Resend code error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to send verification code' },
      { status: 500 }
    );
  }
}
