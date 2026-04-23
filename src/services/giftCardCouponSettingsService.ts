import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface GiftCardCouponSettings {
  userId: string;
  
  // Gift Card Settings
  giftCard: {
    // Display Options
    showBarcode: boolean;
    showQRCode: boolean;
    showLogo: boolean;
    showCardNumber: boolean;
    showPIN: boolean;
    showAmount: boolean;
    showBalance: boolean;
    showExpiryDate: boolean;
    showIssuedTo: boolean;
    showIssuedDate: boolean;
    showStatus: boolean;
    showCompanyName: boolean;
    showCompanyLogo: boolean;
    showWatermark: boolean;
    showSecurityFeatures: boolean;
    showTermsAndConditions: boolean;
    showCustomerSupport: boolean;
    showWebsite: boolean;
    showSocialMedia: boolean;
    showRedeemInstructions: boolean;
    showPrintButton: boolean;
    showShareButton: boolean;
    showDownloadButton: boolean;
    
    // Design Customization
    logo?: string;
    backgroundImage?: string;
    backgroundColor: string;
    textColor: string;
    accentColor: string;
    cardNumberColor: string;
    amountColor: string;
    balanceColor: string;
    expiryDateColor: string;
    borderColor: string;
    shadowColor: string;
    
    // Typography
    fontFamily: string;
    fontSize: number;
    fontWeight: 'normal' | 'bold' | 'bolder' | 'lighter' | number;
    cardNumberFontSize: number;
    amountFontSize: number;
    textAlign: 'left' | 'center' | 'right' | 'justify';
    textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
    
    // Layout
    logoPosition: 'top' | 'center' | 'bottom';
    barcodePosition: 'top' | 'bottom';
    qrCodePosition: 'top' | 'bottom' | 'side';
    layoutStyle: 'modern' | 'classic' | 'minimal' | 'elegant';
    cardOrientation: 'portrait' | 'landscape';
    cardSize: 'small' | 'medium' | 'large' | 'custom';
    customWidth?: number;
    customHeight?: number;
    padding: number;
    margin: number;
    borderRadius: number;
    
    // Border & Shadow
    showBorder: boolean;
    borderWidth: number;
    borderStyle: 'solid' | 'dashed' | 'dotted' | 'double';
    showShadow: boolean;
    shadowBlur: number;
    shadowSpread: number;
    shadowOffsetX: number;
    shadowOffsetY: number;
    
    // Barcode/QR Settings
    barcodeFormat: 'Code128' | 'Code39' | 'EAN13' | 'QR';
    barcodeHeight: number;
    barcodeWidth: number;
    barcodeBackground: string;
    barcodeForeground: string;
    showBarcodeText: boolean;
    qrCodeSize: number;
    qrCodeLevel: 'L' | 'M' | 'Q' | 'H';
    qrCodeBackground: string;
    qrCodeForeground: string;
    qrCodeMargin: number;
    
    // Email Settings
    emailTheme: string; // Theme ID
    emailSubject: string;
    emailEnabled: boolean;
    emailIncludeLogo: boolean;
    emailIncludeBarcode: boolean;
    emailIncludeQRCode: boolean;
    emailIncludePin: boolean;
    emailAutoSend: boolean;
    
    // Print Settings
    printEnabled: boolean;
    printIncludeBarcode: boolean;
    printIncludeQRCode: boolean;
    printFormat: 'pdf' | 'image' | 'both';
    printSize: 'a4' | 'letter' | 'custom';
    
    // Export Settings
    exportEnabled: boolean;
    exportFormats: ('pdf' | 'png' | 'jpg' | 'svg')[];
    exportQuality: 'low' | 'medium' | 'high';
    exportIncludeMetadata: boolean;
    
    // Security Settings
    requirePIN: boolean;
    maskCardNumber: boolean;
    enableExpiry: boolean;
    enableLimit: boolean;
    allowTransfer: boolean;
    allowRefund: boolean;
    trackUsage: boolean;
    
    // Animation & Effects
    enableAnimations: boolean;
    hoverEffect: boolean;
    transitionEffect: boolean;
    glowEffect: boolean;
    
    // Notification Settings
    notifyOnCreation: boolean;
    notifyOnUse: boolean;
    notifyOnExpiry: boolean;
    notifyOnLowBalance: boolean;
    
    // Integration Settings
    enableAppleWallet: boolean;
    enableGooglePay: boolean;
    enableSMS: boolean;
    enableWhatsApp: boolean;
  };
  
  // Coupon Settings
  coupon: {
    // Display Options
    showBarcode: boolean;
    showQRCode: boolean;
    showLogo: boolean;
    showCode: boolean;
    showDiscount: boolean;
    showDescription: boolean;
    showValidDates: boolean;
    showTerms: boolean;
    showMinPurchase: boolean;
    showMaxDiscount: boolean;
    showUsageLimit: boolean;
    showUsageCount: boolean;
    showCategory: boolean;
    showCompanyName: boolean;
    showCompanyLogo: boolean;
    showWatermark: boolean;
    showSecurityFeatures: boolean;
    showCustomerSupport: boolean;
    showWebsite: boolean;
    showSocialMedia: boolean;
    showRedeemInstructions: boolean;
    showPrintButton: boolean;
    showShareButton: boolean;
    showDownloadButton: boolean;
    
    // Design Customization
    logo?: string;
    backgroundImage?: string;
    backgroundColor: string;
    textColor: string;
    accentColor: string;
    codeColor: string;
    discountColor: string;
    validDatesColor: string;
    borderColor: string;
    shadowColor: string;
    
    // Typography
    fontFamily: string;
    fontSize: number;
    fontWeight: 'normal' | 'bold' | 'bolder' | 'lighter' | number;
    codeFontSize: number;
    discountFontSize: number;
    textAlign: 'left' | 'center' | 'right' | 'justify';
    textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
    
    // Layout
    logoPosition: 'top' | 'center' | 'bottom';
    barcodePosition: 'top' | 'bottom';
    qrCodePosition: 'top' | 'bottom' | 'side';
    layoutStyle: 'modern' | 'classic' | 'minimal' | 'elegant' | 'bold';
    cardOrientation: 'portrait' | 'landscape';
    cardSize: 'small' | 'medium' | 'large' | 'custom';
    customWidth?: number;
    customHeight?: number;
    padding: number;
    margin: number;
    borderRadius: number;
    
    // Border & Shadow
    showBorder: boolean;
    borderWidth: number;
    borderStyle: 'solid' | 'dashed' | 'dotted' | 'double';
    showShadow: boolean;
    shadowBlur: number;
    shadowSpread: number;
    shadowOffsetX: number;
    shadowOffsetY: number;
    
    // Barcode/QR Settings
    barcodeFormat: 'Code128' | 'Code39' | 'EAN13' | 'QR';
    barcodeHeight: number;
    barcodeWidth: number;
    barcodeBackground: string;
    barcodeForeground: string;
    showBarcodeText: boolean;
    qrCodeSize: number;
    qrCodeLevel: 'L' | 'M' | 'Q' | 'H';
    qrCodeBackground: string;
    qrCodeForeground: string;
    qrCodeMargin: number;
    
    // Email Settings
    emailTheme: string; // Theme ID
    emailSubject: string;
    emailEnabled: boolean;
    emailIncludeLogo: boolean;
    emailIncludeBarcode: boolean;
    emailIncludeQRCode: boolean;
    emailAutoSend: boolean;
    
    // Print Settings
    printEnabled: boolean;
    printIncludeBarcode: boolean;
    printIncludeQRCode: boolean;
    printFormat: 'pdf' | 'image' | 'both';
    printSize: 'a4' | 'letter' | 'custom';
    
    // Export Settings
    exportEnabled: boolean;
    exportFormats: ('pdf' | 'png' | 'jpg' | 'svg')[];
    exportQuality: 'low' | 'medium' | 'high';
    exportIncludeMetadata: boolean;
    
    // Security Settings
    enableExpiry: boolean;
    enableUsageLimit: boolean;
    allowMultipleUse: boolean;
    trackUsage: boolean;
    requireValidation: boolean;
    
    // Animation & Effects
    enableAnimations: boolean;
    hoverEffect: boolean;
    transitionEffect: boolean;
    glowEffect: boolean;
    
    // Notification Settings
    notifyOnCreation: boolean;
    notifyOnUse: boolean;
    notifyOnExpiry: boolean;
    notifyOnLimitReached: boolean;
    
    // Integration Settings
    enableAppleWallet: boolean;
    enableGooglePay: boolean;
    enableSMS: boolean;
    enableWhatsApp: boolean;
  };
  
  updatedAt: Date;
}

const DEFAULT_SETTINGS: Omit<GiftCardCouponSettings, 'userId' | 'updatedAt'> = {
  giftCard: {
    // Display Options
    showBarcode: true,
    showQRCode: true,
    showLogo: true,
    showCardNumber: true,
    showPIN: true,
    showAmount: true,
    showBalance: true,
    showExpiryDate: true,
    showIssuedTo: false,
    showIssuedDate: false,
    showStatus: false,
    showCompanyName: true,
    showCompanyLogo: true,
    showWatermark: false,
    showSecurityFeatures: false,
    showTermsAndConditions: false,
    showCustomerSupport: false,
    showWebsite: false,
    showSocialMedia: false,
    showRedeemInstructions: true,
    showPrintButton: true,
    showShareButton: true,
    showDownloadButton: true,
    
    // Design
    backgroundColor: '#ffffff',
    textColor: '#1f2937',
    accentColor: '#8b5cf6',
    cardNumberColor: '#3b82f6',
    amountColor: '#10b981',
    balanceColor: '#6b7280',
    expiryDateColor: '#ef4444',
    borderColor: '#e5e7eb',
    shadowColor: '#000000',
    
    // Typography
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    fontWeight: 'normal',
    cardNumberFontSize: 18,
    amountFontSize: 24,
    textAlign: 'center',
    textTransform: 'none',
    
    // Layout
    logoPosition: 'top',
    barcodePosition: 'bottom',
    qrCodePosition: 'bottom',
    layoutStyle: 'modern',
    cardOrientation: 'portrait',
    cardSize: 'medium',
    padding: 20,
    margin: 10,
    borderRadius: 12,
    
    // Border & Shadow
    showBorder: true,
    borderWidth: 1,
    borderStyle: 'solid',
    showShadow: true,
    shadowBlur: 10,
    shadowSpread: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 4,
    
    // Barcode/QR
    barcodeFormat: 'Code128',
    barcodeHeight: 80,
    barcodeWidth: 2,
    barcodeBackground: '#ffffff',
    barcodeForeground: '#000000',
    showBarcodeText: true,
    qrCodeSize: 150,
    qrCodeLevel: 'M',
    qrCodeBackground: '#ffffff',
    qrCodeForeground: '#000000',
    qrCodeMargin: 4,
    
    // Email
    emailTheme: 'modern-purple',
    emailSubject: 'Your Gift Card - {cardNumber}',
    emailEnabled: true,
    emailIncludeLogo: true,
    emailIncludeBarcode: true,
    emailIncludeQRCode: true,
    emailIncludePin: true,
    emailAutoSend: false,
    
    // Print
    printEnabled: true,
    printIncludeBarcode: true,
    printIncludeQRCode: true,
    printFormat: 'pdf',
    printSize: 'a4',
    
    // Export
    exportEnabled: true,
    exportFormats: ['pdf', 'png'],
    exportQuality: 'high',
    exportIncludeMetadata: false,
    
    // Security
    requirePIN: false,
    maskCardNumber: false,
    enableExpiry: true,
    enableLimit: false,
    allowTransfer: false,
    allowRefund: false,
    trackUsage: true,
    
    // Animation
    enableAnimations: true,
    hoverEffect: true,
    transitionEffect: true,
    glowEffect: false,
    
    // Notification
    notifyOnCreation: true,
    notifyOnUse: false,
    notifyOnExpiry: true,
    notifyOnLowBalance: false,
    
    // Integration
    enableAppleWallet: false,
    enableGooglePay: false,
    enableSMS: false,
    enableWhatsApp: false,
  },
  coupon: {
    // Display Options
    showBarcode: true,
    showQRCode: true,
    showLogo: true,
    showCode: true,
    showDiscount: true,
    showDescription: true,
    showValidDates: true,
    showTerms: true,
    showMinPurchase: false,
    showMaxDiscount: false,
    showUsageLimit: false,
    showUsageCount: false,
    showCategory: false,
    showCompanyName: true,
    showCompanyLogo: true,
    showWatermark: false,
    showSecurityFeatures: false,
    showCustomerSupport: false,
    showWebsite: false,
    showSocialMedia: false,
    showRedeemInstructions: true,
    showPrintButton: true,
    showShareButton: true,
    showDownloadButton: true,
    
    // Design
    backgroundColor: '#ffffff',
    textColor: '#1f2937',
    accentColor: '#3b82f6',
    codeColor: '#3b82f6',
    discountColor: '#10b981',
    validDatesColor: '#6b7280',
    borderColor: '#e5e7eb',
    shadowColor: '#000000',
    
    // Typography
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    fontWeight: 'normal',
    codeFontSize: 20,
    discountFontSize: 28,
    textAlign: 'center',
    textTransform: 'uppercase',
    
    // Layout
    logoPosition: 'top',
    barcodePosition: 'bottom',
    qrCodePosition: 'bottom',
    layoutStyle: 'modern',
    cardOrientation: 'portrait',
    cardSize: 'medium',
    padding: 20,
    margin: 10,
    borderRadius: 12,
    
    // Border & Shadow
    showBorder: true,
    borderWidth: 1,
    borderStyle: 'solid',
    showShadow: true,
    shadowBlur: 10,
    shadowSpread: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 4,
    
    // Barcode/QR
    barcodeFormat: 'Code128',
    barcodeHeight: 80,
    barcodeWidth: 2,
    barcodeBackground: '#ffffff',
    barcodeForeground: '#000000',
    showBarcodeText: true,
    qrCodeSize: 150,
    qrCodeLevel: 'M',
    qrCodeBackground: '#ffffff',
    qrCodeForeground: '#000000',
    qrCodeMargin: 4,
    
    // Email
    emailTheme: 'modern-blue',
    emailSubject: 'Special Offer: {code}',
    emailEnabled: true,
    emailIncludeLogo: true,
    emailIncludeBarcode: true,
    emailIncludeQRCode: true,
    emailAutoSend: false,
    
    // Print
    printEnabled: true,
    printIncludeBarcode: true,
    printIncludeQRCode: true,
    printFormat: 'pdf',
    printSize: 'a4',
    
    // Export
    exportEnabled: true,
    exportFormats: ['pdf', 'png'],
    exportQuality: 'high',
    exportIncludeMetadata: false,
    
    // Security
    enableExpiry: true,
    enableUsageLimit: false,
    allowMultipleUse: false,
    trackUsage: true,
    requireValidation: false,
    
    // Animation
    enableAnimations: true,
    hoverEffect: true,
    transitionEffect: true,
    glowEffect: false,
    
    // Notification
    notifyOnCreation: true,
    notifyOnUse: false,
    notifyOnExpiry: true,
    notifyOnLimitReached: false,
    
    // Integration
    enableAppleWallet: false,
    enableGooglePay: false,
    enableSMS: false,
    enableWhatsApp: false,
  },
};

class GiftCardCouponSettingsService {
  private collection = 'giftCardCouponSettings';

  async getSettings(userId: string): Promise<GiftCardCouponSettings> {
    try {
      const docRef = doc(db, this.collection, userId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          ...data,
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as GiftCardCouponSettings;
      }

      // Return default settings
      return {
        userId,
        ...DEFAULT_SETTINGS,
        updatedAt: new Date(),
      };
    } catch (error: any) {
      console.error('Error getting settings:', error);
      return {
        userId,
        ...DEFAULT_SETTINGS,
        updatedAt: new Date(),
      };
    }
  }

  async saveSettings(settings: GiftCardCouponSettings): Promise<{ success: boolean; error?: string }> {
    try {
      const docRef = doc(db, this.collection, settings.userId);
      await setDoc(docRef, {
        ...settings,
        updatedAt: Timestamp.now(),
      }, { merge: true });

      return { success: true };
    } catch (error: any) {
      console.error('Error saving settings:', error);
      return { success: false, error: error.message };
    }
  }

  async updateGiftCardSettings(
    userId: string,
    updates: Partial<GiftCardCouponSettings['giftCard']>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const currentSettings = await this.getSettings(userId);
      const updatedSettings: GiftCardCouponSettings = {
        ...currentSettings,
        giftCard: {
          ...currentSettings.giftCard,
          ...updates,
        },
        updatedAt: new Date(),
      };

      return await this.saveSettings(updatedSettings);
    } catch (error: any) {
      console.error('Error updating gift card settings:', error);
      return { success: false, error: error.message };
    }
  }

  async updateCouponSettings(
    userId: string,
    updates: Partial<GiftCardCouponSettings['coupon']>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const currentSettings = await this.getSettings(userId);
      const updatedSettings: GiftCardCouponSettings = {
        ...currentSettings,
        coupon: {
          ...currentSettings.coupon,
          ...updates,
        },
        updatedAt: new Date(),
      };

      return await this.saveSettings(updatedSettings);
    } catch (error: any) {
      console.error('Error updating coupon settings:', error);
      return { success: false, error: error.message };
    }
  }
}

export default new GiftCardCouponSettingsService();

