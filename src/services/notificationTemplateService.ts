import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type NotificationType = 'push' | 'email' | 'sms';

export interface NotificationTemplate {
  id?: string;
  name: string;
  type: NotificationType;
  title?: string; // For push notifications
  message: string;
  emailSubject?: string; // For email notifications
  emailBody?: string; // For email notifications
  smsBody?: string; // For SMS notifications
  variables?: string[];
  enabled: boolean;
  trigger?: string; // e.g., 'invoice_created', 'payment_received'
  createdAt: any;
  updatedAt: any;
  createdBy: string;
}

class NotificationTemplateService {
  private collectionRef = collection(db, 'notificationTemplates');

  async getTemplate(templateId: string): Promise<NotificationTemplate | null> {
    try {
      const docRef = doc(this.collectionRef, templateId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as NotificationTemplate;
      }
      return null;
    } catch (error) {
      console.error('Error getting notification template:', error);
      return null;
    }
  }

  async getAllTemplates(): Promise<NotificationTemplate[]> {
    try {
      const snapshot = await getDocs(this.collectionRef);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as NotificationTemplate));
    } catch (error) {
      console.error('Error getting notification templates:', error);
      return [];
    }
  }

  async saveTemplate(template: Omit<NotificationTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; templateId?: string; error?: string }> {
    try {
      const templateData = {
        ...template,
        updatedAt: Timestamp.now(),
        createdAt: template.id ? undefined : Timestamp.now(),
      };

      if (template.id) {
        await setDoc(doc(this.collectionRef, template.id), templateData, { merge: true });
        return { success: true, templateId: template.id };
      } else {
        const newDocRef = doc(this.collectionRef);
        await setDoc(newDocRef, { ...templateData, id: newDocRef.id });
        return { success: true, templateId: newDocRef.id };
      }
    } catch (error: any) {
      console.error('Error saving notification template:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteTemplate(templateId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(this.collectionRef, templateId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting notification template:', error);
      return { success: false, error: error.message };
    }
  }
}

export default new NotificationTemplateService();

