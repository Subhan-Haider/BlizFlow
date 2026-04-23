import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/firebase';
import lootopsStorageService from './lootopsStorageService';

export interface BrandingSettings {
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  fontFamily?: string;
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  invoiceTemplate?: 'default' | 'modern' | 'minimal' | 'professional';
  dashboardTheme?: 'light' | 'dark' | 'auto';
  invoiceFooter?: string;
  invoiceHeader?: string;
  watermark?: string;
  watermarkOpacity?: number;
  showLogoOnInvoice?: boolean;
  showCompanyInfo?: boolean;
  customCSS?: string;
  updatedAt: any;
}

class CustomBrandingService {
  /**
   * Get user's branding settings
   */
  async getBrandingSettings(userId: string): Promise<BrandingSettings | null> {
    try {
      const brandingRef = doc(db, 'users', userId, 'settings', 'branding');
      const brandingDoc = await getDoc(brandingRef);

      if (!brandingDoc.exists()) {
        // Return default settings
        return {
          invoiceTemplate: 'default',
          dashboardTheme: 'light',
          showLogoOnInvoice: true,
          showCompanyInfo: true,
          watermarkOpacity: 0.1,
          updatedAt: new Date(),
        };
      }

      return brandingDoc.data() as BrandingSettings;
    } catch (error: any) {
      console.error('Error getting branding settings:', error);
      return null;
    }
  }

  /**
   * Save branding settings
   */
  async saveBrandingSettings(
    userId: string,
    settings: Partial<BrandingSettings>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const brandingRef = doc(db, 'users', userId, 'settings', 'branding');
      const existing = await getDoc(brandingRef);

      if (existing.exists()) {
        await updateDoc(brandingRef, {
          ...settings,
          updatedAt: new Date(),
        });
      } else {
        await setDoc(brandingRef, {
          ...settings,
          updatedAt: new Date(),
        });
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error saving branding settings:', error);
      return { success: false, error: error.message || 'Failed to save branding settings' };
    }
  }

  /**
   * Upload logo to Lootops Storage
   */
  async uploadLogo(userId: string, file: File): Promise<{ success: boolean; logoUrl?: string; error?: string }> {
    try {
      const result = await lootopsStorageService.uploadImage(file);
      
      if (result.success && result.url) {
        return { success: true, logoUrl: result.url };
      }
      
      return { success: false, error: result.error || 'Failed to upload logo' };
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      return { success: false, error: error.message || 'Failed to upload logo' };
    }
  }

  /**
   * Get invoice template styles
   */
  getInvoiceTemplateStyles(template: string): Record<string, string> {
    const templates: Record<string, Record<string, string>> = {
      default: {
        headerBg: '#ffffff',
        headerText: '#000000',
        borderColor: '#e5e7eb',
      },
      modern: {
        headerBg: '#667eea',
        headerText: '#ffffff',
        borderColor: '#667eea',
      },
      minimal: {
        headerBg: '#f9fafb',
        headerText: '#111827',
        borderColor: '#d1d5db',
      },
      professional: {
        headerBg: '#1f2937',
        headerText: '#ffffff',
        borderColor: '#374151',
      },
    };

    return templates[template] || templates.default;
  }
}

export default new CustomBrandingService();

