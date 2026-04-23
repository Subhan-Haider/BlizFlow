import { db } from '@/firebase';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 30; // 30 minutes lockout

interface LoginAttempt {
  email: string;
  failedAttempts: number;
  lastAttemptAt: Timestamp | Date;
  lockedUntil: Timestamp | Date | null;
  isLocked: boolean;
}

/**
 * Record a failed login attempt
 */
export async function recordFailedAttempt(email: string): Promise<{
  isLocked: boolean;
  remainingAttempts: number;
  lockedUntil: Date | null;
}> {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    const attemptDocRef = doc(db, 'loginAttempts', normalizedEmail);
    const attemptDoc = await getDoc(attemptDocRef);

    const now = new Date();
    let failedAttempts = 1;
    let lastAttemptAt = now;
    let lockedUntil: Date | null = null;
    let isLocked = false;

    if (attemptDoc.exists()) {
      const data = attemptDoc.data();
      failedAttempts = (data.failedAttempts || 0) + 1;
      lastAttemptAt = data.lastAttemptAt?.toDate() || now;

      // Check if account is currently locked
      if (data.lockedUntil) {
        const lockUntil = data.lockedUntil.toDate();
        if (lockUntil > now) {
          // Still locked
          isLocked = true;
          lockedUntil = lockUntil;
          return {
            isLocked: true,
            remainingAttempts: 0,
            lockedUntil,
          };
        } else {
          // Lock expired, reset attempts
          failedAttempts = 1;
        }
      }

      // Lock account if max attempts reached
      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        lockedUntil = new Date(now.getTime() + LOCKOUT_DURATION_MINUTES * 60 * 1000);
        isLocked = true;
      }
    } else {
      // First failed attempt
      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        lockedUntil = new Date(now.getTime() + LOCKOUT_DURATION_MINUTES * 60 * 1000);
        isLocked = true;
      }
    }

    // Update or create the document
    await setDoc(attemptDocRef, {
      email: normalizedEmail,
      failedAttempts,
      lastAttemptAt: serverTimestamp(),
      lockedUntil: lockedUntil ? Timestamp.fromDate(lockedUntil) : null,
      isLocked,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - failedAttempts);

    return {
      isLocked,
      remainingAttempts,
      lockedUntil,
    };
  } catch (error: any) {
    console.error('Error recording failed attempt:', error);
    // Don't block login if this fails
    return {
      isLocked: false,
      remainingAttempts: MAX_FAILED_ATTEMPTS - 1,
      lockedUntil: null,
    };
  }
}

/**
 * Reset failed attempts on successful login
 */
export async function resetFailedAttempts(email: string): Promise<void> {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    const attemptDocRef = doc(db, 'loginAttempts', normalizedEmail);
    
    await setDoc(attemptDocRef, {
      email: normalizedEmail,
      failedAttempts: 0,
      lastAttemptAt: serverTimestamp(),
      lockedUntil: null,
      isLocked: false,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error: any) {
    console.error('Error resetting failed attempts:', error);
    // Non-critical error
  }
}

/**
 * Check if account is locked
 */
export async function isAccountLocked(email: string): Promise<{
  isLocked: boolean;
  lockedUntil: Date | null;
  remainingAttempts: number;
}> {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    const attemptDocRef = doc(db, 'loginAttempts', normalizedEmail);
    const attemptDoc = await getDoc(attemptDocRef);

    if (!attemptDoc.exists()) {
      return {
        isLocked: false,
        lockedUntil: null,
        remainingAttempts: MAX_FAILED_ATTEMPTS,
      };
    }

    const data = attemptDoc.data();
    const now = new Date();

    // Check if account is locked
    if (data.isLocked && data.lockedUntil) {
      const lockUntil = data.lockedUntil.toDate();
      if (lockUntil > now) {
        // Still locked
        return {
          isLocked: true,
          lockedUntil: lockUntil,
          remainingAttempts: 0,
        };
      } else {
        // Lock expired, reset
        await resetFailedAttempts(normalizedEmail);
        return {
          isLocked: false,
          lockedUntil: null,
          remainingAttempts: MAX_FAILED_ATTEMPTS,
        };
      }
    }

    const failedAttempts = data.failedAttempts || 0;
    const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - failedAttempts);

    return {
      isLocked: false,
      lockedUntil: null,
      remainingAttempts,
    };
  } catch (error: any) {
    console.error('Error checking account lock status:', error);
    // If check fails, allow login (fail open)
    return {
      isLocked: false,
      lockedUntil: null,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }
}

/**
 * Unlock account (admin function)
 */
export async function unlockAccount(email: string): Promise<boolean> {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    await resetFailedAttempts(normalizedEmail);
    return true;
  } catch (error: any) {
    console.error('Error unlocking account:', error);
    return false;
  }
}

