import { collection, addDoc, getDocs, getDoc, updateDoc, doc, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type ReminderType = 'email' | 'sms' | 'push';
export type ReminderStatus = 'pending' | 'sent' | 'failed';

export interface PaymentReminder {
  id?: string;
  invoiceId: string;
  userId: string;
  customerEmail: string;
  customerPhone?: string;
  reminderType: ReminderType;
  status: ReminderStatus;
  scheduledDate: any;
  sentDate?: any;
  message?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: any;
  updatedAt: any;
}

class PaymentReminderService {
  /**
   * Schedule a payment reminder
   */
  async scheduleReminder(
    userId: string,
    reminder: Omit<PaymentReminder, 'id' | 'userId' | 'status' | 'attempts' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; reminderId?: string; error?: string }> {
    try {
      const reminderRef = await addDoc(collection(db, 'users', userId, 'paymentReminders'), {
        userId,
        ...reminder,
        status: 'pending',
        attempts: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      return { success: true, reminderId: reminderRef.id };
    } catch (error: any) {
      console.error('Error scheduling reminder:', error);
      return { success: false, error: error.message || 'Failed to schedule reminder' };
    }
  }

  /**
   * Get pending reminders
   */
  async getPendingReminders(userId: string): Promise<PaymentReminder[]> {
    try {
      const remindersRef = collection(db, 'users', userId, 'paymentReminders');
      const snapshot = await getDocs(
        query(
          remindersRef,
          where('status', '==', 'pending')
        )
      );
      
      const reminders: PaymentReminder[] = [];
      const now = new Date();

      snapshot.forEach((doc) => {
        const reminder = {
          id: doc.id,
          ...doc.data(),
        } as PaymentReminder;

        const scheduledDate = reminder.scheduledDate?.toDate?.() || new Date(reminder.scheduledDate);
        if (scheduledDate <= now) {
          reminders.push(reminder);
        }
      });

      return reminders;
    } catch (error: any) {
      console.error('Error getting pending reminders:', error);
      return [];
    }
  }

  /**
   * Mark reminder as sent
   */
  async markReminderSent(userId: string, reminderId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'paymentReminders', reminderId), {
        status: 'sent',
        sentDate: Timestamp.now(),
        attempts: ((await getDoc(doc(db, 'users', userId, 'paymentReminders', reminderId))).data()?.attempts || 0) + 1,
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error marking reminder as sent:', error);
      return { success: false, error: error.message || 'Failed to mark reminder as sent' };
    }
  }

  /**
   * Get reminders for an invoice
   */
  async getInvoiceReminders(userId: string, invoiceId: string): Promise<PaymentReminder[]> {
    try {
      const remindersRef = collection(db, 'users', userId, 'paymentReminders');
      const snapshot = await getDocs(
        query(
          remindersRef,
          where('invoiceId', '==', invoiceId)
        )
      );
      
      const reminders: PaymentReminder[] = [];
      snapshot.forEach((doc) => {
        reminders.push({
          id: doc.id,
          ...doc.data(),
        } as PaymentReminder);
      });

      return reminders.sort((a, b) => {
        const dateA = a.scheduledDate?.toDate?.() || new Date(a.scheduledDate);
        const dateB = b.scheduledDate?.toDate?.() || new Date(b.scheduledDate);
        return dateB.getTime() - dateA.getTime();
      });
    } catch (error: any) {
      console.error('Error getting invoice reminders:', error);
      return [];
    }
  }
}

export default new PaymentReminderService();

