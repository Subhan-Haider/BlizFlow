import { doc, getDoc, onSnapshot, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface ReceiptSettings {
  id?: string;
  userId: string;
  // Store Information
  storeName: string;
  storeAddress?: string;
  storePhone?: string;
  storeEmail?: string;
  storeWebsite?: string;
  storeLogo?: string;
  taxId?: string;
  registrationNumber?: string;
  defaultTaxRate?: number;
  businessNumber?: string;
  gstNumber?: string;
  hstNumber?: string;
  receiptThemeId?: string;
  receiptSize?: '58mm' | '80mm' | 'letter' | 'a4' | 'custom';
  customReceiptWidth?: number;
  customReceiptHeight?: number;
  
  // Receipt Customization
  showLogo: boolean;
  logoSize?: 'small' | 'medium' | 'large' | 'custom';
  logoCustomSize?: number; // Custom size in pixels
  logoPosition?: 'left' | 'center' | 'right';
  showBarcode: boolean;
  showQRCode: boolean;
  barcodeSize?: 'small' | 'medium' | 'large' | 'custom';
  barcodeCustomSize?: number; // Custom size in pixels
  qrCodeSize?: 'small' | 'medium' | 'large' | 'custom';
  qrCodeCustomSize?: number; // Custom size in pixels
  showCustomerEmail: boolean;
  showCustomerPhone: boolean;
  showTaxId: boolean;
  showRegistrationNumber: boolean;
  showWebsite: boolean;
  showStoreEmail: boolean;
  showStorePhone: boolean;
  showStoreAddress: boolean;
  
  // Display Options
  showDate: boolean;
  showTime: boolean;
  showReceiptNumber: boolean;
  showCashier: boolean;
  showCustomerName: boolean;
  showItems: boolean;
  showItemDescription: boolean;
  showItemTimestamp: boolean;
  showSubtotal: boolean;
  showTax: boolean;
  showDiscount: boolean;
  showTotal: boolean;
  showPaymentMethod: boolean;
  showCashReceived: boolean;
  showChange: boolean;
  
  // Custom Labels
  labelDate?: string;
  labelTime?: string;
  labelReceiptNumber?: string;
  labelCashier?: string;
  labelCustomer?: string;
  labelItems?: string;
  labelSubtotal?: string;
  labelTax?: string;
  labelDiscount?: string;
  labelTotal?: string;
  labelPayment?: string;
  labelCashReceived?: string;
  labelChange?: string;
  labelBarcode?: string;
  labelQRCode?: string;
  
  // Formatting Options
  dateFormat?: string; // e.g., 'MM/DD/YYYY', 'DD-MM-YYYY'
  timeFormat?: '12h' | '24h';
  currencySymbol?: string;
  currencyPosition?: 'before' | 'after';
  numberDecimals?: number;
  
  // Font Sizes
  headerFontSize?: 'small' | 'medium' | 'large' | 'custom';
  headerCustomFontSize?: number;
  bodyFontSize?: 'small' | 'medium' | 'large' | 'custom';
  bodyCustomFontSize?: number;
  totalFontSize?: 'small' | 'medium' | 'large' | 'custom';
  totalCustomFontSize?: number;
  
  // Spacing
  lineSpacing?: 'tight' | 'normal' | 'loose' | 'custom';
  customLineSpacing?: number;
  sectionSpacing?: 'small' | 'medium' | 'large' | 'custom';
  customSectionSpacing?: number;
  
  // Alignment
  headerAlignment?: 'left' | 'center' | 'right';
  itemAlignment?: 'left' | 'center' | 'right';
  totalAlignment?: 'left' | 'center' | 'right';
  footerAlignment?: 'left' | 'center' | 'right';
  
  // Footer Message
  footerMessage?: string;
  returnPolicy?: string;
  warrantyInfo?: string;
  showFooterMessage: boolean;
  showReturnPolicy: boolean;
  showWarrantyInfo: boolean;
  
  // SMS Settings
  smsEnabled: boolean;
  smsMessage?: string;
  
  // Email Settings
  emailEnabled: boolean;
  emailSubject?: string;
  emailTheme?: 'simple' | 'professional' | 'modern' | 'elegant' | 'minimal';
  emailIncludePNG?: boolean;
  emailTemplate?: string;
  
  createdAt: Date;
  updatedAt: Date;
}

class POSReceiptService {
  private collection = 'posReceiptSettings';

  // Get receipt settings for user
  async getReceiptSettings(userId: string): Promise<ReceiptSettings | null> {
    try {
      const docRef = doc(db, this.collection, userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as ReceiptSettings;
      }
      
      // Return default settings if not found
      return this.getDefaultSettings(userId);
    } catch (error: any) {
      console.error('Error getting receipt settings:', error);
      return this.getDefaultSettings(userId);
    }
  }

  watchReceiptSettings(userId: string, onChange: (settings: ReceiptSettings) => void, onError: (error: Error) => void) {
    return onSnapshot(doc(db, this.collection, userId), snapshot => {
      const data = snapshot.data();
      const defaults = this.getDefaultSettings(userId);
      onChange(data ? {
        ...defaults,
        ...data,
        id: snapshot.id,
        userId,
        createdAt: data.createdAt?.toDate() ?? defaults.createdAt,
        updatedAt: data.updatedAt?.toDate() ?? defaults.updatedAt,
      } : defaults);
    }, onError);
  }

  // Get default settings
  private getDefaultSettings(userId: string): ReceiptSettings {
    return {
      userId,
      storeName: 'Your Store Name',
      showLogo: false,
      logoSize: 'medium',
      logoPosition: 'center',
      showBarcode: true,
      showQRCode: true,
      showCustomerEmail: true,
      showCustomerPhone: true,
      showTaxId: false,
      showRegistrationNumber: false,
      showWebsite: false,
      showStoreEmail: false,
      showStorePhone: true,
      showStoreAddress: true,
      // Display Options
      showDate: true,
      showTime: true,
      showReceiptNumber: true,
      showCashier: true,
      showCustomerName: true,
      showItems: true,
      showItemDescription: true,
      showItemTimestamp: false,
      showSubtotal: true,
      showTax: true,
      showDiscount: true,
      showTotal: true,
      showPaymentMethod: true,
      showCashReceived: true,
      showChange: true,
      // Custom Labels
      labelDate: 'Date',
      labelTime: 'Time',
      labelReceiptNumber: 'Receipt #',
      labelCashier: 'Cashier',
      labelCustomer: 'Customer',
      labelItems: 'Items',
      labelSubtotal: 'Subtotal',
      labelTax: 'Tax',
      labelDiscount: 'Discount',
      labelTotal: 'TOTAL',
      labelPayment: 'Payment',
      labelCashReceived: 'Cash Received',
      labelChange: 'Change',
      labelBarcode: 'Barcode',
      labelQRCode: 'Scan to view receipt online',
      // Formatting
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12h',
      currencySymbol: '$',
      currencyPosition: 'before',
      numberDecimals: 2,
      // Font Sizes
      headerFontSize: 'large',
      bodyFontSize: 'medium',
      totalFontSize: 'large',
      // Spacing
      lineSpacing: 'normal',
      sectionSpacing: 'medium',
      // Alignment
      headerAlignment: 'center',
      itemAlignment: 'left',
      totalAlignment: 'right',
      footerAlignment: 'center',
      // Footer
      showFooterMessage: true,
      showReturnPolicy: false,
      showWarrantyInfo: false,
      smsEnabled: true,
      emailEnabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  // Save receipt settings
  async saveReceiptSettings(settings: Omit<ReceiptSettings, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<{ success: boolean; error?: string }> {
    try {
      // Remove undefined values to avoid Firestore errors
      const cleanSettings: any = {};
      Object.keys(settings).forEach(key => {
        if (settings[key as keyof typeof settings] !== undefined) {
          cleanSettings[key] = settings[key as keyof typeof settings];
        }
      });

      const settingsData = {
        ...cleanSettings,
        updatedAt: Timestamp.now(),
      };

      // Only add createdAt if it's a new document
      if (!settings.id) {
        settingsData.createdAt = Timestamp.now();
      }

      if (settings.id) {
        await updateDoc(doc(db, this.collection, settings.id), settingsData);
      } else {
        await setDoc(doc(db, this.collection, settings.userId), settingsData, { merge: true });
      }
      
      return { success: true };
    } catch (error: any) {
      console.error('Error saving receipt settings:', error);
      return { success: false, error: error.message };
    }
  }

  // Generate receipt link for SMS
  async generateReceiptLink(transactionId: string, userId: string): Promise<string> {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    return `${baseUrl}/pos/receipt/${transactionId}?token=${btoa(`${userId}:${transactionId}`)}`;
  }

  // Track receipt view (public access with 3 view limit)
  async trackReceiptView(transactionId: string, userId: string): Promise<{ success: boolean; viewsRemaining: number; error?: string }> {
    try {
      const { db } = await import('@/firebase');
      const { doc, getDoc, setDoc, increment } = await import('firebase/firestore');
      
      const viewDocRef = doc(db, 'posReceiptViews', `${userId}_${transactionId}`);
      const viewDoc = await getDoc(viewDocRef);
      
      const currentViews = viewDoc.exists() ? (viewDoc.data().viewCount || 0) : 0;
      const maxViews = 3;
      
      if (currentViews >= maxViews) {
        return {
          success: false,
          viewsRemaining: 0,
          error: 'Receipt view limit reached. This receipt can only be viewed 3 times.',
        };
      }
      
      // Increment view count
      await setDoc(viewDocRef, {
        userId,
        transactionId,
        viewCount: currentViews + 1,
        lastViewedAt: new Date(),
        createdAt: viewDoc.exists() ? viewDoc.data().createdAt : new Date(),
      }, { merge: true });
      
      return {
        success: true,
        viewsRemaining: maxViews - (currentViews + 1),
      };
    } catch (error: any) {
      console.error('Error tracking receipt view:', error);
      return {
        success: false,
        viewsRemaining: 0,
        error: error.message || 'Failed to track receipt view',
      };
    }
  }

  // Get receipt view count
  async getReceiptViewCount(transactionId: string, userId: string): Promise<number> {
    try {
      const { db } = await import('@/firebase');
      const { doc, getDoc } = await import('firebase/firestore');
      
      const viewDocRef = doc(db, 'posReceiptViews', `${userId}_${transactionId}`);
      const viewDoc = await getDoc(viewDocRef);
      
      if (!viewDoc.exists()) {
        return 0;
      }
      
      return viewDoc.data().viewCount || 0;
    } catch (error: any) {
      console.error('Error getting receipt view count:', error);
      return 0;
    }
  }

  // Send SMS receipt link
  async sendSMSReceipt(userId: string, transactionId: string, phoneNumber: string, transactionNumber: string): Promise<{ success: boolean; error?: string }> {
    try {
      const receiptLink = await this.generateReceiptLink(transactionId, userId);
      const settings = await this.getReceiptSettings(userId);
      
      let message = settings?.smsMessage || 
        `Thank you for your purchase! View your receipt: ${receiptLink}`;
      
      // Replace variables in message
      message = message.replace(/{{receiptLink}}/g, receiptLink);
      message = message.replace(/{{transactionNumber}}/g, transactionNumber);
      
      // Call SMS API (you'll need to implement this based on your SMS provider)
      const response = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: phoneNumber,
          message: message,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send SMS');
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error sending SMS receipt:', error);
      return { success: false, error: error.message || 'Failed to send SMS receipt' };
    }
  }
}

export default new POSReceiptService();

