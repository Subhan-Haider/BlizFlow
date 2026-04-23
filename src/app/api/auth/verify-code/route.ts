import { NextRequest, NextResponse } from 'next/server';
import { verifyOtp } from '@/services/otpService';
import { adminAuth } from '@/lib/firebase-admin';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { email, code, userId, type = 'email' } = await request.json();

    if (!email || !code) {
      return NextResponse.json(
        { success: false, message: 'Email and verification code are required' },
        { status: 400 }
      );
    }

    // Validate code format (6 digits)
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, message: 'Verification code must be 6 digits' },
        { status: 400 }
      );
    }

    // Verify the OTP code
    const result = await verifyOtp(email, code);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 400 }
      );
    }

    // Mark email as verified in Firestore
    if (userId) {
      try {
        await updateDoc(doc(db, 'users', userId), {
          emailVerified: true,
        });
      } catch (firestoreError) {
        console.error('Error updating Firestore:', firestoreError);
      }
    }

    // Update Firebase Auth email verification status if Admin SDK is available
    if (adminAuth && userId) {
      try {
        await adminAuth.updateUser(userId, {
          emailVerified: true,
        });
      } catch (adminError) {
        console.error('Error updating Firebase Auth:', adminError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Email verified successfully',
      email,
      type
    });

  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
