/**
 * SMTP Account Management Service (Client-Side)
 * Client-safe version without nodemailer dependency
 */

import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface SMTPAccount {
  id?: string;
  name: string;
  host: string;
  port: number;
  username: string;
  password: string;
  secure: boolean; // SSL/TLS (port 465)
  requireTLS: boolean; // STARTTLS (port 587)
  enabled: boolean;
  dailyLimit: number; // Daily email limit
  currentCount: number; // Current count for today
  lastResetDate: string; // Last date when count was reset (YYYY-MM-DD)
  priority: number; // Lower number = higher priority (1 is highest)
  createdAt?: any;
  updatedAt?: any;
}

class SMTPAccountServiceClient {
  private collectionName = 'smtpAccounts';

  /**
   * Get all SMTP accounts, ordered by priority
   */
  async getAllAccounts(): Promise<SMTPAccount[]> {
    try {
      const q = query(
        collection(db, this.collectionName),
        where('enabled', '==', true)
      );
      const snapshot = await getDocs(q);
      const accounts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as SMTPAccount));

      // Sort by priority (lower number = higher priority)
      return accounts.sort((a, b) => (a.priority || 999) - (b.priority || 999));
    } catch (error) {
      console.error('Error getting SMTP accounts:', error);
      return [];
    }
  }

  /**
   * Get all accounts (including disabled) for admin management
   */
  async getAllAccountsForAdmin(): Promise<SMTPAccount[]> {
    try {
      const snapshot = await getDocs(collection(db, this.collectionName));
      const accounts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as SMTPAccount));

      // Sort by priority, then by creation date
      return accounts.sort((a, b) => {
        const priorityDiff = (a.priority || 999) - (b.priority || 999);
        if (priorityDiff !== 0) return priorityDiff;
        return (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0);
      });
    } catch (error) {
      console.error('Error getting all SMTP accounts:', error);
      return [];
    }
  }

  /**
   * Get account statistics
   */
  async getAccountStats(accountId: string): Promise<{
    currentCount: number;
    dailyLimit: number;
    remaining: number;
    percentageUsed: number;
    lastResetDate: string;
  } | null> {
    try {
      const accountRef = doc(db, this.collectionName, accountId);
      const accountDoc = await getDoc(accountRef);
      
      if (!accountDoc.exists()) {
        return null;
      }

      const account = accountDoc.data() as SMTPAccount;
      const remaining = Math.max(0, account.dailyLimit - (account.currentCount || 0));
      const percentageUsed = account.dailyLimit > 0 
        ? Math.round(((account.currentCount || 0) / account.dailyLimit) * 100)
        : 0;

      return {
        currentCount: account.currentCount || 0,
        dailyLimit: account.dailyLimit,
        remaining,
        percentageUsed,
        lastResetDate: account.lastResetDate || '',
      };
    } catch (error) {
      console.error('Error getting SMTP account stats:', error);
      return null;
    }
  }
}

const smtpAccountServiceClient = new SMTPAccountServiceClient();
export default smtpAccountServiceClient;
