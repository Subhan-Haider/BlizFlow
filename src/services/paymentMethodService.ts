import { doc, getDoc, setDoc, addDoc, collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type PaymentMethodType = 'cash' | 'card' | 'bank_transfer' | 'paypal' | 'stripe' | 'other';

export interface PaymentMethod {
  id?: string;
  ownerId: string;
  type: PaymentMethodType;
  name: string;
  description?: string;
  enabled: boolean;
  instructions?: string; // For cash/other methods
  accountDetails?: string; // For bank transfer
  apiKey?: string; // For payment gateways (encrypted)
  publicKey?: string; // For payment gateways
  createdAt: any;
  updatedAt: any;
}

class PaymentMethodService {
  /**
   * Get payment methods for an owner
   */
  async getPaymentMethods(ownerId: string): Promise<PaymentMethod[]> {
    try {
      const q = query(
        collection(db, 'users', ownerId, 'paymentMethods'),
        where('enabled', '==', true)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentMethod));
    } catch (error) {
      console.error('Error getting payment methods:', error);
      return [];
    }
  }

  /**
   * Get all payment methods (including disabled) for owner
   */
  async getAllPaymentMethods(ownerId: string): Promise<PaymentMethod[]> {
    try {
      const q = query(collection(db, 'users', ownerId, 'paymentMethods'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentMethod));
    } catch (error) {
      console.error('Error getting all payment methods:', error);
      return [];
    }
  }

  /**
   * Create payment method
   */
  async createPaymentMethod(
    ownerId: string,
    method: Omit<PaymentMethod, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; methodId?: string; error?: string }> {
    try {
      const methodData: Omit<PaymentMethod, 'id'> = {
        ...method,
        ownerId,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(
        collection(db, 'users', ownerId, 'paymentMethods'),
        methodData
      );
      
      return { success: true, methodId: docRef.id };
    } catch (error: any) {
      console.error('Error creating payment method:', error);
      return { success: false, error: error.message || 'Failed to create payment method' };
    }
  }

  /**
   * Update payment method
   */
  async updatePaymentMethod(
    ownerId: string,
    methodId: string,
    updates: Partial<PaymentMethod>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await setDoc(
        doc(db, 'users', ownerId, 'paymentMethods', methodId),
        {
          ...updates,
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (error: any) {
      console.error('Error updating payment method:', error);
      return { success: false, error: error.message || 'Failed to update payment method' };
    }
  }

  /**
   * Delete payment method
   */
  async deletePaymentMethod(
    ownerId: string,
    methodId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const methodRef = doc(db, 'users', ownerId, 'paymentMethods', methodId);
      await setDoc(methodRef, { enabled: false, updatedAt: Timestamp.now() }, { merge: true });
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting payment method:', error);
      return { success: false, error: error.message || 'Failed to delete payment method' };
    }
  }

  /**
   * Get default payment methods (for new owners)
   */
  getDefaultPaymentMethods(): Omit<PaymentMethod, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] {
    return [
      {
        type: 'cash',
        name: 'Cash Payment',
        description: 'Pay with cash on delivery or pickup',
        enabled: true,
        instructions: 'Please prepare exact change if possible.',
      },
      {
        type: 'bank_transfer',
        name: 'Bank Transfer',
        description: 'Direct bank transfer',
        enabled: true,
        instructions: 'Transfer to the account details provided.',
      },
    ];
  }
}

export default new PaymentMethodService();

