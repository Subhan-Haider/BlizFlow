import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';

// Use centralized Firebase Admin services

/**
 * Process scheduled account deletions
 * This should be called by a cron job daily
 */
export async function POST(request: NextRequest) {
  try {
    const db = adminDb;
    const auth = adminAuth;
    if (!db || !auth) {
      return NextResponse.json(
        { error: 'Firebase Admin not configured' },
        { status: 500 }
      );
    }

    // Verify this is called from a trusted source (cron job, admin, etc.)
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();
    const nowTimestamp = Timestamp.fromDate(now);

    // Find all pending deletions scheduled for today or earlier
    const deletionsRef = db.collection('accountDeletions');
    const pendingDeletions = await deletionsRef
      .where('status', '==', 'pending')
      .where('scheduledDeletionDate', '<=', nowTimestamp)
      .get();

    const results = [];

    for (const deletionDoc of pendingDeletions.docs) {
      const deletionData = deletionDoc.data();
      const userId = deletionDoc.id;

      try {
        // Delete user document
        await db.collection('users').doc(userId).delete();

        // Delete user's subcollections
        const subscriptionsRef = db.collection('users').doc(userId).collection('subscriptions');
        const subscriptionsSnapshot = await subscriptionsRef.get();
        const deletePromises = subscriptionsSnapshot.docs.map((doc: any) => doc.ref.delete());
        await Promise.all(deletePromises);

        // Delete Firebase Auth user
        try {
          await auth.deleteUser(userId);
        } catch (authError: any) {
          console.error(`Error deleting Auth user ${userId}:`, authError);
          // Continue even if Auth deletion fails
        }

        // Mark deletion as completed
        await deletionDoc.ref.update({
          status: 'completed',
          deletedAt: Timestamp.now(),
        });

        results.push({ userId, status: 'success' });
      } catch (error: any) {
        console.error(`Error deleting account ${userId}:`, error);
        results.push({ userId, status: 'error', error: error.message });
      }
    }

    return NextResponse.json({
      success: true,
      processed: results.length,
      results,
    });
  } catch (error: any) {
    console.error('Error processing account deletions:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process account deletions' },
      { status: 500 }
    );
  }
}

