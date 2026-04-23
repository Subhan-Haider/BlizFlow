import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface RecurringBilling {
  id?: string;
  userId: string;
  invoiceId: string;
  customerId: string;
  customerEmail: string;
  amount: number;
  currency: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  startDate: any;
  nextBillingDate: any;
  endDate?: any;
  paymentMethodId: string;
  status: 'active' | 'paused' | 'cancelled' | 'completed';
  autoRetry: boolean;
  maxRetries: number;
  retryCount: number;
  lastPaymentDate?: any;
  totalPayments: number;
  createdAt: any;
  updatedAt: any;
}

class RecurringBillingService {
  /**
   * Create a recurring billing
   */
  async createRecurringBilling(
    userId: string,
    billing: Omit<RecurringBilling, 'id' | 'userId' | 'status' | 'retryCount' | 'totalPayments' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; billingId?: string; error?: string }> {
    try {
      const billingRef = await addDoc(collection(db, 'users', userId, 'recurringBillings'), {
        userId,
        ...billing,
        status: 'active',
        retryCount: 0,
        totalPayments: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      return { success: true, billingId: billingRef.id };
    } catch (error: any) {
      console.error('Error creating recurring billing:', error);
      return { success: false, error: error.message || 'Failed to create recurring billing' };
    }
  }

  /**
   * Get all recurring billings for a user
   */
  async getRecurringBillings(userId: string): Promise<RecurringBilling[]> {
    try {
      const billingsRef = collection(db, 'users', userId, 'recurringBillings');
      const snapshot = await getDocs(query(billingsRef, orderBy('nextBillingDate', 'asc')));
      
      const billings: RecurringBilling[] = [];
      snapshot.forEach((doc) => {
        billings.push({
          id: doc.id,
          ...doc.data(),
        } as RecurringBilling);
      });

      return billings;
    } catch (error: any) {
      console.error('Error getting recurring billings:', error);
      return [];
    }
  }

  /**
   * Update recurring billing
   */
  async updateRecurringBilling(
    userId: string,
    billingId: string,
    updates: Partial<RecurringBilling>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'recurringBillings', billingId), {
        ...updates,
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error updating recurring billing:', error);
      return { success: false, error: error.message || 'Failed to update recurring billing' };
    }
  }

  /**
   * Cancel recurring billing
   */
  async cancelRecurringBilling(userId: string, billingId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'recurringBillings', billingId), {
        status: 'cancelled',
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error cancelling recurring billing:', error);
      return { success: false, error: error.message || 'Failed to cancel recurring billing' };
    }
  }

  /**
   * Pause recurring billing
   */
  async pauseRecurringBilling(userId: string, billingId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'recurringBillings', billingId), {
        status: 'paused',
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error pausing recurring billing:', error);
      return { success: false, error: error.message || 'Failed to pause recurring billing' };
    }
  }

  /**
   * Resume paused recurring billing
   */
  async resumeRecurringBilling(userId: string, billingId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'recurringBillings', billingId), {
        status: 'active',
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error resuming recurring billing:', error);
      return { success: false, error: error.message || 'Failed to resume recurring billing' };
    }
  }
}

export default new RecurringBillingService();

