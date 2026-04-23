/**
 * SMTP Account Management Service
 * Handles multiple SMTP accounts with automatic failover when limits are reached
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

class SMTPAccountService {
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
   * Get the next available SMTP account that hasn't reached its limit
   */
  async getNextAvailableAccount(): Promise<SMTPAccount | null> {
    try {
      const accounts = await this.getAllAccounts();
      
      if (accounts.length === 0) {
        return null;
      }

      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

      for (const account of accounts) {
        // Reset count if it's a new day
        if (account.lastResetDate !== today) {
          await this.resetAccountCount(account.id!);
          account.currentCount = 0;
          account.lastResetDate = today;
        }

        // Check if account has capacity
        if (account.currentCount < account.dailyLimit) {
          return account;
        }
      }

      // All accounts have reached their limit
      return null;
    } catch (error) {
      console.error('Error getting next available SMTP account:', error);
      return null;
    }
  }

  /**
   * Increment the email count for an account
   */
  async incrementAccountCount(accountId: string): Promise<void> {
    try {
      const accountRef = doc(db, this.collectionName, accountId);
      const accountDoc = await getDoc(accountRef);
      
      if (!accountDoc.exists()) {
        throw new Error('SMTP account not found');
      }

      const account = accountDoc.data() as SMTPAccount;
      const today = new Date().toISOString().split('T')[0];

      // Reset if it's a new day
      if (account.lastResetDate !== today) {
        await updateDoc(accountRef, {
          currentCount: 1,
          lastResetDate: today,
          updatedAt: Timestamp.now(),
        });
      } else {
        await updateDoc(accountRef, {
          currentCount: (account.currentCount || 0) + 1,
          updatedAt: Timestamp.now(),
        });
      }
    } catch (error) {
      console.error('Error incrementing SMTP account count:', error);
      throw error;
    }
  }

  /**
   * Reset account count (for new day)
   */
  async resetAccountCount(accountId: string): Promise<void> {
    try {
      const accountRef = doc(db, this.collectionName, accountId);
      const today = new Date().toISOString().split('T')[0];
      
      await updateDoc(accountRef, {
        currentCount: 0,
        lastResetDate: today,
        updatedAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error resetting SMTP account count:', error);
      throw error;
    }
  }

  /**
   * Create a new SMTP account
   */
  async createAccount(account: Omit<SMTPAccount, 'id' | 'currentCount' | 'lastResetDate' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; accountId?: string; error?: string }> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const accountData: Omit<SMTPAccount, 'id'> = {
        ...account,
        currentCount: 0,
        lastResetDate: today,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await setDoc(doc(collection(db, this.collectionName)), accountData);
      const newDocRef = doc(collection(db, this.collectionName));
      await setDoc(newDocRef, accountData);

      return {
        success: true,
        accountId: newDocRef.id,
      };
    } catch (error: any) {
      console.error('Error creating SMTP account:', error);
      return {
        success: false,
        error: error.message || 'Failed to create SMTP account',
      };
    }
  }

  /**
   * Update an existing SMTP account
   */
  async updateAccount(accountId: string, updates: Partial<SMTPAccount>): Promise<{ success: boolean; error?: string }> {
    try {
      const accountRef = doc(db, this.collectionName, accountId);
      
      await updateDoc(accountRef, {
        ...updates,
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error updating SMTP account:', error);
      return {
        success: false,
        error: error.message || 'Failed to update SMTP account',
      };
    }
  }

  /**
   * Delete an SMTP account
   */
  async deleteAccount(accountId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(db, this.collectionName, accountId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting SMTP account:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete SMTP account',
      };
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

  /**
   * Test SMTP account connection
   */
  async testAccount(account: SMTPAccount): Promise<{ success: boolean; error?: string }> {
    try {
      // Dynamically import nodemailer
      let nodemailer: any;
      try {
        nodemailer = require('nodemailer');
      } catch {
        return {
          success: false,
          error: 'nodemailer not installed. Run: npm install nodemailer',
        };
      }

      const transporter = nodemailer.createTransport({
        host: account.host,
        port: account.port,
        secure: account.secure, // SSL/TLS (port 465)
        requireTLS: account.requireTLS, // STARTTLS (port 587)
        auth: {
          user: account.username,
          pass: account.password,
        },
      });

      // Test connection
      await transporter.verify();

      return { success: true };
    } catch (error: any) {
      console.error('SMTP test error:', error);
      return {
        success: false,
        error: error.message || 'Failed to connect to SMTP server',
      };
    }
  }
}

const smtpAccountService = new SMTPAccountService();
export default smtpAccountService;
