import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface EmailTemplate {
  id?: string;
  name: string;
  subject: string;
  html: string;
  text?: string;
  variables?: string[]; // Available variables like {{name}}, {{email}}, etc.
  category?: 'transactional' | 'marketing' | 'notification' | 'custom';
  preview?: string;
  createdAt: any;
  updatedAt: any;
  createdBy: string;
}

class EmailTemplateService {
  private collectionRef = collection(db, 'emailTemplates');

  async getTemplate(templateId: string): Promise<EmailTemplate | null> {
    try {
      const docRef = doc(this.collectionRef, templateId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as EmailTemplate;
      }
      return null;
    } catch (error) {
      console.error('Error getting template:', error);
      return null;
    }
  }

  async getAllTemplates(): Promise<EmailTemplate[]> {
    try {
      const snapshot = await getDocs(this.collectionRef);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EmailTemplate));
    } catch (error) {
      console.error('Error getting templates:', error);
      return [];
    }
  }

  async saveTemplate(template: Omit<EmailTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; templateId?: string; error?: string }> {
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
      console.error('Error saving template:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteTemplate(templateId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(this.collectionRef, templateId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting template:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Replace variables in template with actual values
   */
  renderTemplate(template: EmailTemplate, variables: Record<string, string>): { subject: string; html: string; text?: string } {
    let subject = template.subject;
    let html = template.html;
    let text = template.text || '';

    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      subject = subject.replace(regex, value);
      html = html.replace(regex, value);
      text = text.replace(regex, value);
    });

    return { subject, html, text };
  }
}

export default new EmailTemplateService();

