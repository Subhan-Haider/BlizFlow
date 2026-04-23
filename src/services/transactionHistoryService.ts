import { collection, addDoc, getDocs, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type TransactionType = 'payment' | 'refund' | 'credit' | 'chargeback' | 'fee';
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';

export interface Transaction {
  id?: string;
  userId: string;
  invoiceId?: string;
  subscriptionId?: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  currency: string;
  paymentMethodId?: string;
  paymentMethodType?: string;
  description: string;
  transactionId?: string; // External transaction ID (Stripe, PayPal, etc.)
  fees?: number;
  netAmount?: number;
  metadata?: Record<string, any>;
  createdAt: any;
  updatedAt: any;
}

class TransactionHistoryService {
  /**
   * Record a transaction
   */
  async recordTransaction(
    userId: string,
    transaction: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      const transactionRef = await addDoc(collection(db, 'users', userId, 'transactions'), {
        userId,
        ...transaction,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      return { success: true, transactionId: transactionRef.id };
    } catch (error: any) {
      console.error('Error recording transaction:', error);
      return { success: false, error: error.message || 'Failed to record transaction' };
    }
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(
    userId: string,
    options: {
      limit?: number;
      type?: TransactionType;
      status?: TransactionStatus;
      startDate?: Date;
      endDate?: Date;
    } = {}
  ): Promise<Transaction[]> {
    try {
      const transactionsRef = collection(db, 'users', userId, 'transactions');
      let q = query(transactionsRef, orderBy('createdAt', 'desc'));

      if (options.type) {
        q = query(q, where('type', '==', options.type));
      }

      if (options.status) {
        q = query(q, where('status', '==', options.status));
      }

      if (options.limit) {
        q = query(q, limit(options.limit));
      }

      const snapshot = await getDocs(q);
      const transactions: Transaction[] = [];

      snapshot.forEach((doc) => {
        const transaction = {
          id: doc.id,
          ...doc.data(),
        } as Transaction;

        // Filter by date range if provided
        if (options.startDate || options.endDate) {
          const createdAt = transaction.createdAt?.toDate?.() || new Date(transaction.createdAt);
          if (options.startDate && createdAt < options.startDate) return;
          if (options.endDate && createdAt > options.endDate) return;
        }

        transactions.push(transaction);
      });

      return transactions;
    } catch (error: any) {
      console.error('Error getting transaction history:', error);
      return [];
    }
  }

  /**
   * Get transaction summary
   */
  async getTransactionSummary(userId: string, startDate?: Date, endDate?: Date): Promise<{
    totalRevenue: number;
    totalRefunds: number;
    totalFees: number;
    netRevenue: number;
    transactionCount: number;
  }> {
    try {
      const transactions = await this.getTransactionHistory(userId, { startDate, endDate });
      
      const summary = {
        totalRevenue: 0,
        totalRefunds: 0,
        totalFees: 0,
        netRevenue: 0,
        transactionCount: transactions.length,
      };

      transactions.forEach((transaction) => {
        if (transaction.type === 'payment' && transaction.status === 'completed') {
          summary.totalRevenue += transaction.amount;
        } else if (transaction.type === 'refund') {
          summary.totalRefunds += transaction.amount;
        }
        
        if (transaction.fees) {
          summary.totalFees += transaction.fees;
        }
      });

      summary.netRevenue = summary.totalRevenue - summary.totalRefunds - summary.totalFees;

      return summary;
    } catch (error: any) {
      console.error('Error getting transaction summary:', error);
      return {
        totalRevenue: 0,
        totalRefunds: 0,
        totalFees: 0,
        netRevenue: 0,
        transactionCount: 0,
      };
    }
  }
}

const transactionHistoryService = new TransactionHistoryService();
export default transactionHistoryService;
