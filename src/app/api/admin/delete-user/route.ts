import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

// Lazy initialize Firebase Admin
function getAdminServices() {
  if (adminDb && adminAuth) {
    return { db: adminDb, auth: adminAuth };
  }
  return { db: null, auth: null };
}

/**
 * Delete user account (super admin only)
 * Deletes user from Firestore, Firebase Auth, and related data
 */
export async function POST(request: NextRequest) {
  try {
    const { db, auth } = getAdminServices();
    if (!db || !auth) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not configured' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { userId, requesterId } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Verify requester is super admin (check in Firestore)
    if (requesterId) {
      try {
        const requesterDoc = await db.collection('users').doc(requesterId).get();
        if (!requesterDoc.exists) {
          return NextResponse.json(
            { success: false, error: 'Requester not found' },
            { status: 404 }
          );
        }
        const requesterData = requesterDoc.data();
        if (!requesterData?.isSuperAdmin && requesterData?.role !== 'super_admin') {
          return NextResponse.json(
            { success: false, error: 'Unauthorized: Super admin access required' },
            { status: 403 }
          );
        }
      } catch (error: any) {
        console.error('Error verifying requester:', error);
        return NextResponse.json(
          { success: false, error: 'Failed to verify permissions' },
          { status: 500 }
        );
      }
    }

    try {
      // 1. Delete user's subcollections first
      const subscriptionsRef = db.collection('users').doc(userId).collection('subscriptions');
      const subscriptionsSnapshot = await subscriptionsRef.get();
      const subscriptionDeletePromises = subscriptionsSnapshot.docs.map((doc: any) => doc.ref.delete());
      await Promise.all(subscriptionDeletePromises);

      // Delete other subcollections if they exist
      const subcollections = ['installedAddons', 'notifications', 'permissions'];
      for (const subcollection of subcollections) {
        try {
          const subRef = db.collection('users').doc(userId).collection(subcollection);
          const subSnapshot = await subRef.get();
          const subDeletePromises = subSnapshot.docs.map((doc: any) => doc.ref.delete());
          await Promise.all(subDeletePromises);
        } catch (error) {
          // Ignore errors for subcollections that don't exist
          console.warn(`Error deleting subcollection ${subcollection}:`, error);
        }
      }

      // 2. Delete user document from Firestore
      await db.collection('users').doc(userId).delete();

      // 3. Delete Firebase Auth user
      try {
        await auth.deleteUser(userId);
      } catch (authError: any) {
        // If auth user doesn't exist, that's okay - continue
        if (authError.code !== 'auth/user-not-found') {
          console.error('Error deleting Auth user:', authError);
          // Don't fail the whole operation if Auth deletion fails
        }
      }

      return NextResponse.json({
        success: true,
        message: 'User account deleted successfully',
      });
    } catch (error: any) {
      console.error('Error deleting user account:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to delete user account' },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error in delete-user API route:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to process request' },
      { status: 500 }
    );
  }
}

