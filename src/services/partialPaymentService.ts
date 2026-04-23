import { collection, addDoc, getDocs, getDoc, updateDoc, doc, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface PartialPayment {
  id?: string;
  invoiceId: string;
  userId: string;
  amount: number;
  currency: string;
  paymentMethodId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentDate: any;
  transactionId?: string;
  notes?: string;
  createdAt: any;
}

export interface InvoicePaymentPlan {
  invoiceId: string;
  userId: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  currency: string;
  installments: PartialPayment[];
  status: 'active' | 'completed' | 'cancelled';
  createdAt: any;
  updatedAt: any;
}

class PartialPaymentService {
  /**
   * Create a payment plan for an invoice
   */
  async createPaymentPlan(
    userId: string,
    invoiceId: string,
    totalAmount: number,
    currency: string = 'USD'
  ): Promise<{ success: boolean; planId?: string; error?: string }> {
    try {
      const planRef = await addDoc(collection(db, 'users', userId, 'paymentPlans'), {
        invoiceId,
        userId,
        totalAmount,
        paidAmount: 0,
        remainingAmount: totalAmount,
        currency,
        installments: [],
        status: 'active',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      return { success: true, planId: planRef.id };
    } catch (error: any) {
      console.error('Error creating payment plan:', error);
      return { success: false, error: error.message || 'Failed to create payment plan' };
    }
  }

  /**
   * Add a partial payment
   */
  async addPartialPayment(
    userId: string,
    invoiceId: string,
    amount: number,
    paymentMethodId: string,
    currency: string = 'USD',
    notes?: string
  ): Promise<{ success: boolean; paymentId?: string; error?: string }> {
    try {
      // Get or create payment plan
      const plansRef = collection(db, 'users', userId, 'paymentPlans');
      const planSnapshot = await getDocs(query(plansRef, where('invoiceId', '==', invoiceId)));

      let planId: string;
      let plan: InvoicePaymentPlan;

      if (planSnapshot.empty) {
        // Create new plan - get invoice by document ID
        const invoiceRef = doc(db, 'users', userId, 'invoices', invoiceId);
        const invoiceDoc = await getDoc(invoiceRef);
        if (!invoiceDoc.exists()) {
          return { success: false, error: 'Invoice not found' };
        }
        const invoice = invoiceDoc.data();
        const totalAmount = invoice.total || 0;

        const newPlan = await this.createPaymentPlan(userId, invoiceId, totalAmount, currency);
        if (!newPlan.success || !newPlan.planId) {
          return { success: false, error: 'Failed to create payment plan' };
        }
        planId = newPlan.planId;
        plan = {
          invoiceId,
          userId,
          totalAmount,
          paidAmount: 0,
          remainingAmount: totalAmount,
          currency,
          installments: [],
          status: 'active',
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        };
      } else {
        planId = planSnapshot.docs[0].id;
        plan = planSnapshot.docs[0].data() as InvoicePaymentPlan;
      }

      // Check if payment exceeds remaining amount
      if (amount > plan.remainingAmount) {
        return { success: false, error: 'Payment amount exceeds remaining balance' };
      }

      // Create partial payment
      const paymentRef = await addDoc(collection(db, 'users', userId, 'partialPayments'), {
        invoiceId,
        userId,
        amount,
        currency,
        paymentMethodId,
        status: 'completed',
        paymentDate: Timestamp.now(),
        notes,
        createdAt: Timestamp.now(),
      });

      // Update payment plan
      const newPaidAmount = plan.paidAmount + amount;
      const newRemainingAmount = plan.totalAmount - newPaidAmount;
      const newStatus = newRemainingAmount <= 0 ? 'completed' : 'active';

      await updateDoc(doc(db, 'users', userId, 'paymentPlans', planId), {
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount,
        status: newStatus,
        installments: [...plan.installments, { id: paymentRef.id, amount, paymentDate: Timestamp.now() }],
        updatedAt: Timestamp.now(),
      });

      // Update invoice status if fully paid
      if (newStatus === 'completed') {
        const invoiceRef = doc(db, 'users', userId, 'invoices', invoiceId);
        const invoiceDoc = await getDoc(invoiceRef);
        await updateDoc(invoiceRef, {
          status: 'paid',
          updatedAt: Timestamp.now(),
        });

        // Send email notification if invoice is fully paid
        if (invoiceDoc.exists()) {
          const invoiceData = invoiceDoc.data();
          if (invoiceData.clientEmail) {
            try {
              const { emailNotifications } = await import('@/lib/utils/emailNotifications');
              await emailNotifications.invoicePaid({
                to: invoiceData.clientEmail,
                invoiceNumber: invoiceData.invoiceNumber || '',
                amount: (invoiceData.total || 0).toFixed(2),
                variables: {
                  name: invoiceData.clientName || 'Customer',
                  companyName: invoiceData.companyName || 'BlizFlow',
                  invoiceId: invoiceId,
                  userId: userId,
                },
              });
            } catch (emailError) {
              console.error('Failed to send payment confirmation email:', emailError);
              // Don't fail if email fails
            }
          }
        }
      }

      return { success: true, paymentId: paymentRef.id };
    } catch (error: any) {
      console.error('Error adding partial payment:', error);
      return { success: false, error: error.message || 'Failed to add partial payment' };
    }
  }

  /**
   * Get payment plan for an invoice
   */
  async getPaymentPlan(userId: string, invoiceId: string): Promise<InvoicePaymentPlan | null> {
    try {
      const plansRef = collection(db, 'users', userId, 'paymentPlans');
      const snapshot = await getDocs(query(plansRef, where('invoiceId', '==', invoiceId)));

      if (snapshot.empty) {
        return null;
      }

      return snapshot.docs[0].data() as InvoicePaymentPlan;
    } catch (error: any) {
      console.error('Error getting payment plan:', error);
      return null;
    }
  }

  /**
   * Get all partial payments for an invoice
   */
  async getPartialPayments(userId: string, invoiceId: string): Promise<PartialPayment[]> {
    try {
      const paymentsRef = collection(db, 'users', userId, 'partialPayments');
      const snapshot = await getDocs(
        query(
          paymentsRef,
          where('invoiceId', '==', invoiceId),
          orderBy('paymentDate', 'desc')
        )
      );

      const payments: PartialPayment[] = [];
      snapshot.forEach((doc) => {
        payments.push({
          id: doc.id,
          ...doc.data(),
        } as PartialPayment);
      });

      return payments;
    } catch (error: any) {
      console.error('Error getting partial payments:', error);
      return [];
    }
  }
}

export default new PartialPaymentService();

