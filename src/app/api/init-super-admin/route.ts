import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

const SUPER_ADMIN_EMAIL = 'info@santabox.shop';
const SUPER_ADMIN_PASSWORD = 'Syed@2023';

export async function GET() {
  try {
    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        {
          success: false,
          message: 'Firebase Admin is not initialized. Please check server configuration.',
          error: 'FIREBASE_ADMIN_NOT_INITIALIZED',
        },
        { status: 500 }
      );
    }

    // Check if user exists
    let userId: string;
    try {
      const user = await adminAuth.getUserByEmail(SUPER_ADMIN_EMAIL);
      userId = user.uid;
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        // Create new user
        const newUser = await adminAuth.createUser({
          email: SUPER_ADMIN_EMAIL,
          password: SUPER_ADMIN_PASSWORD,
          emailVerified: true,
        });
        userId = newUser.uid;
      } else {
        throw error;
      }
    }

    // Set super admin profile in Firestore
    await adminDb.collection('users').doc(userId).set({
      email: SUPER_ADMIN_EMAIL,
      role: 'super_admin',
      isSuperAdmin: true,
      fullAccess: true,
      canManageAdmins: true,
      canManageEverything: true,
      permissions: ['*'],
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    }, { merge: true });

    return NextResponse.json({
      success: true,
      message: 'Super admin account created/updated successfully',
      email: SUPER_ADMIN_EMAIL,
    });
  } catch (error: any) {
    console.error('Error initializing super admin:', error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || 'Failed to initialize super admin',
        error: error.code || 'unknown',
      },
      { status: 500 }
    );
  }
}
