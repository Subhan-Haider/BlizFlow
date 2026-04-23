import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export type FieldType = 'text' | 'email' | 'number' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file' | 'rating' | 'signature';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[]; // For select, radio, checkbox
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
  order: number;
  width?: 'full' | 'half' | 'third' | 'quarter';
}

export interface Form {
  id?: string;
  name: string;
  description?: string;
  fields: FormField[];
  settings: {
    submitButtonText: string;
    successMessage: string;
    redirectUrl?: string;
    emailNotifications?: boolean;
    notificationEmail?: string;
    storeSubmissions: boolean;
  };
  published: boolean;
  createdAt: any;
  updatedAt: any;
  createdBy: string;
}

export interface FormSubmission {
  id?: string;
  formId: string;
  data: Record<string, any>;
  submittedAt: any;
  submittedBy?: string;
}

class FormBuilderService {
  private collectionRef = collection(db, 'forms');
  private submissionsRef = (formId: string) => collection(db, 'forms', formId, 'submissions');

  async getForm(formId: string): Promise<Form | null> {
    try {
      const docRef = doc(this.collectionRef, formId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Form;
      }
      return null;
    } catch (error) {
      console.error('Error getting form:', error);
      return null;
    }
  }

  async getAllForms(): Promise<Form[]> {
    try {
      const snapshot = await getDocs(this.collectionRef);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Form));
    } catch (error) {
      console.error('Error getting forms:', error);
      return [];
    }
  }

  async saveForm(form: Omit<Form, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; formId?: string; error?: string }> {
    try {
      const formData = {
        ...form,
        updatedAt: Timestamp.now(),
        createdAt: form.id ? undefined : Timestamp.now(),
      };

      if (form.id) {
        await setDoc(doc(this.collectionRef, form.id), formData, { merge: true });
        return { success: true, formId: form.id };
      } else {
        const newDocRef = doc(this.collectionRef);
        await setDoc(newDocRef, { ...formData, id: newDocRef.id });
        return { success: true, formId: newDocRef.id };
      }
    } catch (error: any) {
      console.error('Error saving form:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteForm(formId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await deleteDoc(doc(this.collectionRef, formId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting form:', error);
      return { success: false, error: error.message };
    }
  }

  async submitForm(formId: string, data: Record<string, any>, userId?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const submission: FormSubmission = {
        formId,
        data,
        submittedAt: Timestamp.now(),
        submittedBy: userId,
      };

      await setDoc(doc(this.submissionsRef(formId)), submission);
      return { success: true };
    } catch (error: any) {
      console.error('Error submitting form:', error);
      return { success: false, error: error.message };
    }
  }

  async getFormSubmissions(formId: string): Promise<FormSubmission[]> {
    try {
      const snapshot = await getDocs(this.submissionsRef(formId));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FormSubmission));
    } catch (error) {
      console.error('Error getting form submissions:', error);
      return [];
    }
  }
}

export default new FormBuilderService();

