import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db } from '@/firebase';

export interface PaymentMethod {
  id?: string;
  userId: string;
  type: 'credit_card' | 'debit_card' | 'bank_account' | 'paypal';
  provider: 'stripe' | 'paypal' | 'bank';
  last4?: string; // Last 4 digits of card/account
  brand?: string; // Visa, Mastercard, etc.
  expiryMonth?: number;
  expiryYear?: number;
  bankName?: string;
  accountHolderName: string;
  isDefault: boolean;
  isActive: boolean;
  paymentMethodId?: string; // External payment method ID (Stripe, PayPal, etc.)
  createdAt: any;
  updatedAt: any;
}

class PaymentMethodsService {
  /**
   * Add a payment method
   */
  async addPaymentMethod(userId: string, method: Omit<PaymentMethod, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; methodId?: string; error?: string }> {
    try {
      // If this is set as default, unset other defaults
      if (method.isDefault) {
        await this.unsetDefaultMethods(userId);
      }

      const methodRef = await addDoc(collection(db, 'users', userId, 'paymentMethods'), {
        userId,
        ...method,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return { success: true, methodId: methodRef.id };
    } catch (error: any) {
      console.error('Error adding payment method:', error);
      return { success: false, error: error.message || 'Failed to add payment method' };
    }
  }

  /**
   * Get all payment methods for a user
   */
  async getPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    try {
      const methodsRef = collection(db, 'users', userId, 'paymentMethods');
      const snapshot = await getDocs(query(methodsRef, where('isActive', '==', true)));
      
      const methods: PaymentMethod[] = [];
      snapshot.forEach((doc) => {
        methods.push({
          id: doc.id,
          ...doc.data(),
        } as PaymentMethod);
      });

      return methods.sort((a, b) => {
        if (a.isDefault) return -1;
        if (b.isDefault) return 1;
        return 0;
      });
    } catch (error: any) {
      console.error('Error getting payment methods:', error);
      return [];
    }
  }

  /**
   * Set a payment method as default
   */
  async setDefaultMethod(userId: string, methodId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await this.unsetDefaultMethods(userId);
      
      await updateDoc(doc(db, 'users', userId, 'paymentMethods', methodId), {
        isDefault: true,
        updatedAt: new Date(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error setting default method:', error);
      return { success: false, error: error.message || 'Failed to set default method' };
    }
  }

  /**
   * Unset all default methods
   */
  private async unsetDefaultMethods(userId: string): Promise<void> {
    try {
      const methodsRef = collection(db, 'users', userId, 'paymentMethods');
      const snapshot = await getDocs(query(methodsRef, where('isDefault', '==', true)));
      
      const updates = snapshot.docs.map(doc =>
        updateDoc(doc.ref, { isDefault: false, updatedAt: new Date() })
      );
      
      await Promise.all(updates);
    } catch (error) {
      console.error('Error unsetting default methods:', error);
    }
  }

  /**
   * Delete a payment method
   */
  async deletePaymentMethod(userId: string, methodId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'paymentMethods', methodId), {
        isActive: false,
        updatedAt: new Date(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting payment method:', error);
      return { success: false, error: error.message || 'Failed to delete payment method' };
    }
  }
}

export default new PaymentMethodsService();

