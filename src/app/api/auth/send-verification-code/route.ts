import { NextRequest, NextResponse } from 'next/server';
import { initiateOtpFlow } from '@/services/otpService';

export async function POST(request: NextRequest) {
    try {
        const { email, name } = await request.json();

        if (!email) {
            return NextResponse.json(
                { success: false, error: 'Email is required' },
                { status: 400 }
            );
        }

        // Generate and send OTP
        const otp = await initiateOtpFlow(email);

        // Send email with verification code
        try {
            const emailAutomationService = (await import('@/services/emailAutomationService')).default;
            await emailAutomationService.triggerEmail('email_verification_code', email, {
                name: name || 'User',
                email: email,
                verificationCode: otp,
            });
        } catch (emailError) {
            console.error('Error sending verification code email:', emailError);
        }

        // In development, return the OTP for testing
        if (process.env.NODE_ENV === 'development') {
            return NextResponse.json({
                success: true,
                message: 'Verification code sent',
                otp: otp, // Only in dev mode
            });
        }

        return NextResponse.json({
            success: true,
            message: 'Verification code sent to your email',
        });
    } catch (error: any) {
        console.error('Error sending verification code:', error);
        return NextResponse.json(
            { success: false, error: error.message || 'Failed to send verification code' },
            { status: 500 }
        );
    }
}
