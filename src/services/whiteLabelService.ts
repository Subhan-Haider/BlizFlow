import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface WhiteLabelConfig {
  id?: string;
  enabled: boolean;
  branding: {
    companyName: string;
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    fontFamily?: string;
  };
  customDomain?: string;
  removeBranding: boolean;
  customFooter?: string;
  customHeader?: string;
  emailBranding: {
    fromName: string;
    fromEmail: string;
    replyTo?: string;
    logoUrl?: string;
  };
  createdAt: any;
  updatedAt: any;
  createdBy: string;
}

class WhiteLabelService {
  private docRef = doc(db, 'systemSettings', 'whiteLabel');

  async getConfig(): Promise<WhiteLabelConfig | null> {
    try {
      const docSnap = await getDoc(this.docRef);

      if (docSnap.exists()) {
        return docSnap.data() as WhiteLabelConfig;
      }
      return null;
    } catch (error) {
      console.error('Error getting white label config:', error);
      return null;
    }
  }

  async saveConfig(config: Omit<WhiteLabelConfig, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const configData = {
        ...config,
        updatedAt: Timestamp.now(),
        createdAt: config.id ? undefined : Timestamp.now(),
      };

      await setDoc(this.docRef, configData, { merge: true });
      return { success: true };
    } catch (error: any) {
      console.error('Error saving white label config:', error);
      return { success: false, error: error.message };
    }
  }

  getDefaultConfig(createdBy: string): Omit<WhiteLabelConfig, 'id' | 'createdAt' | 'updatedAt'> {
    return {
      enabled: false,
      branding: {
        companyName: 'BlizFlow',
        primaryColor: '#047857',
        secondaryColor: '#115e59',
        accentColor: '#5eead4',
      },
      removeBranding: false,
      emailBranding: {
        fromName: 'BlizFlow',
        fromEmail: 'noreply@blizflow.online',
      },
      createdBy,
    };
  }
}

const whiteLabelService = new WhiteLabelService();
export default whiteLabelService;
