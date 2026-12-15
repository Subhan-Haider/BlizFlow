import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, Timestamp, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '@/firebase';
import { deleteUser } from 'firebase/auth';

export interface AccountDeletionRequest {
  userId: string;
  email: string;
  requestedAt: Date;
  scheduledDeletionDate: Date;
  status: 'pending' | 'cancelled' | 'completed';
  reason?: string;
  cancelledAt?: Date;
}

const DELETION_DELAY_DAYS = 15;

/**
 * Request account deletion (scheduled for 15 days)
 */
export async function requestAccountDeletion(
  userId: string,
  email: string,
  reason?: string
): Promise<{ success: boolean; scheduledDate?: Date; error?: string }> {
  try {
    const requestedAt = new Date();
    const scheduledDeletionDate = new Date(requestedAt.getTime() + DELETION_DELAY_DAYS * 24 * 60 * 60 * 1000);

    const deletionRequest: AccountDeletionRequest = {
      userId,
      email: email.toLowerCase(),
      requestedAt,
      scheduledDeletionDate,
      status: 'pending',
      reason,
    };

    // Store deletion request
    await setDoc(doc(db, 'accountDeletions', userId), {
      ...deletionRequest,
      requestedAt: Timestamp.fromDate(requestedAt),
      scheduledDeletionDate: Timestamp.fromDate(scheduledDeletionDate),
    });

    // Mark user account for deletion in users collection
    await updateDoc(doc(db, 'users', userId), {
      deletionRequested: true,
      deletionScheduledDate: Timestamp.fromDate(scheduledDeletionDate),
      updatedAt: serverTimestamp(),
    });

    return { success: true, scheduledDate: scheduledDeletionDate };
  } catch (error: any) {
    console.error('Error requesting account deletion:', error);
    return { success: false, error: error.message || 'Failed to request account deletion' };
  }
}

/**
 * Cancel account deletion request
 */
export async function cancelAccountDeletion(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const deletionRef = doc(db, 'accountDeletions', userId);
    const deletionDoc = await getDoc(deletionRef);

    if (!deletionDoc.exists()) {
      return { success: false, error: 'No deletion request found' };
    }

    const deletionData = deletionDoc.data() as AccountDeletionRequest;
    if (deletionData.status !== 'pending') {
      return { success: false, error: 'Deletion request cannot be cancelled' };
    }

    // Update deletion request
    await updateDoc(deletionRef, {
      status: 'cancelled',
      cancelledAt: serverTimestamp(),
    });

    // Remove deletion flag from user
    await updateDoc(doc(db, 'users', userId), {
      deletionRequested: false,
      deletionScheduledDate: null,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error cancelling account deletion:', error);
    return { success: false, error: error.message || 'Failed to cancel account deletion' };
  }
}

/**
 * Get account deletion status
 */
export async function getAccountDeletionStatus(userId: string): Promise<AccountDeletionRequest | null> {
  try {
    const deletionRef = doc(db, 'accountDeletions', userId);
    const deletionDoc = await getDoc(deletionRef);

    if (!deletionDoc.exists()) {
      return null;
    }

    const data = deletionDoc.data();
    return {
      userId: data.userId,
      email: data.email,
      requestedAt: data.requestedAt?.toDate() || new Date(),
      scheduledDeletionDate: data.scheduledDeletionDate?.toDate() || new Date(),
      status: data.status,
      reason: data.reason,
      cancelledAt: data.cancelledAt?.toDate(),
    };
  } catch (error: any) {
    console.error('Error getting account deletion status:', error);
    return null;
  }
}

/**
 * Actually delete the account (called by scheduled job)
 */
export async function deleteAccountPermanently(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Get deletion request
    const deletionRef = doc(db, 'accountDeletions', userId);
    const deletionDoc = await getDoc(deletionRef);

    if (!deletionDoc.exists()) {
      return { success: false, error: 'No deletion request found' };
    }

    const deletionData = deletionDoc.data();
    if (deletionData.status !== 'pending') {
      return { success: false, error: 'Deletion request is not pending' };
    }

    // Mark as completed
    await updateDoc(deletionRef, {
      status: 'completed',
      deletedAt: serverTimestamp(),
    });

    // Delete user document
    await deleteDoc(doc(db, 'users', userId));

    // Delete user's subcollections (subscriptions, etc.)
    // Note: Firestore doesn't support cascading deletes, so we need to delete manually
    const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
    const subscriptionsSnapshot = await getDocs(subscriptionsRef);
    const deletePromises = subscriptionsSnapshot.docs.map((doc) => deleteDoc(doc.ref));
    await Promise.all(deletePromises);

    // Delete Firebase Auth user (this should be done server-side for security)
    // For now, we'll mark it in Firestore and handle Auth deletion via API route

    return { success: true };
  } catch (error: any) {
    console.error('Error deleting account permanently:', error);
    return { success: false, error: error.message || 'Failed to delete account' };
  }
}

