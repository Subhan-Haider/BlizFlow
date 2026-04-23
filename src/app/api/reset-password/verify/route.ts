import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { db } from '@/firebase';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { unlockAccount } from '@/services/loginAttemptService';

/**
 * API Route to verify and process password reset
 */
export async function POST(request: NextRequest) {
  try {
    const { token, newPassword } = await request.json();

    if (!token || !newPassword) {
      return NextResponse.json(
        { error: 'Token and new password are required' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Get reset token from Firestore
    const resetDocRef = doc(db, 'passwordResetTokens', token);
    const resetDoc = await getDoc(resetDocRef);

    if (!resetDoc.exists()) {
      return NextResponse.json(
        { error: 'Invalid or expired reset token' },
        { status: 400 }
      );
    }

    const resetData = resetDoc.data();
    const expiresAt = resetData.expiresAt?.toDate();

    if (expiresAt && expiresAt < new Date()) {
      // Delete expired token
      await deleteDoc(resetDocRef);
      return NextResponse.json(
        { error: 'Reset token has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const email = resetData.email;

    // Since Firebase Admin SDK is not configured, we'll use Firebase Auth client-side password reset
    // Mark the token as used and return success - the client will handle the actual password update
    try {
      // Mark token as used
      const { updateDoc } = await import('firebase/firestore');
      await updateDoc(resetDocRef, { used: true });

      // For now, return instructions for client-side password reset
      // In a production app with Admin SDK, you'd update the password directly
      return NextResponse.json({
        success: true,
        message: 'Token validated. Please use Firebase Auth to complete password reset.',
        email: email,
        requiresClientSideReset: true,
      });
    } catch (error: any) {
      console.error('Token update error:', error);
      return NextResponse.json(
        { error: 'Failed to process reset token' },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Password reset verification error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to reset password' },
      { status: 500 }
    );
  }
}
