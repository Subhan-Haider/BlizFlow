import { emailRequest } from '@/lib/email-request';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, orderBy, Timestamp, increment } from 'firebase/firestore';
import { db } from '@/firebase';

export interface Coupon {
  id?: string;
  userId: string;
  code: string;
  name: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchase?: number;
  maxDiscount?: number;
  validFrom: Date;
  validUntil: Date;
  usageLimit?: number;
  usedCount: number;
  status: 'active' | 'expired' | 'disabled';
  applicableTo?: 'all' | 'category' | 'product';
  categories?: string[];
  products?: string[];
  logo?: string;
  backgroundImage?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
}

class CouponService {
  private collection = 'coupons';

  // Generate unique coupon code
  generateCouponCode(prefix: string = 'PROMO'): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random.toString().padStart(3, '0')}`.toUpperCase();
  }

  // Create coupon
  async createCoupon(
    userId: string,
    coupon: Omit<Coupon, 'id' | 'usedCount' | 'status' | 'createdAt' | 'updatedAt' | 'createdBy' | 'userId'> & {
      userId?: string;
      code?: string;
    }
  ): Promise<{ success: boolean; id?: string; code?: string; error?: string }> {
    try {
      const code = coupon.code || this.generateCouponCode();

      // Check if code already exists
      const existing = await this.getCouponByCode(userId, code);
      if (existing) {
        return { success: false, error: 'Coupon code already exists' };
      }

      // Build coupon data, filtering out undefined values (Firestore doesn't accept undefined)
      const couponData: any = {
        userId,
        code,
        name: coupon.name,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        usedCount: 0,
        status: 'active' as const,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: userId,
        validFrom: Timestamp.fromDate(coupon.validFrom),
        validUntil: Timestamp.fromDate(coupon.validUntil),
      };

      // Only include optional fields if they have values
      if (coupon.description) couponData.description = coupon.description;
      if (coupon.minPurchase !== undefined && coupon.minPurchase !== null) couponData.minPurchase = coupon.minPurchase;
      if (coupon.maxDiscount !== undefined && coupon.maxDiscount !== null) couponData.maxDiscount = coupon.maxDiscount;
      if (coupon.usageLimit !== undefined && coupon.usageLimit !== null) couponData.usageLimit = coupon.usageLimit;
      if (coupon.applicableTo) couponData.applicableTo = coupon.applicableTo;
      if (coupon.categories && coupon.categories.length > 0) couponData.categories = coupon.categories;
      if (coupon.products && coupon.products.length > 0) couponData.products = coupon.products;
      if (coupon.logo) couponData.logo = coupon.logo;
      if (coupon.backgroundImage) couponData.backgroundImage = coupon.backgroundImage;
      if (coupon.backgroundColor) couponData.backgroundColor = coupon.backgroundColor;
      if (coupon.textColor) couponData.textColor = coupon.textColor;
      if (coupon.accentColor) couponData.accentColor = coupon.accentColor;

      const docRef = await addDoc(collection(db, this.collection), couponData);
      return { success: true, id: docRef.id, code };
    } catch (error: any) {
      console.error('Error creating coupon:', error);
      return { success: false, error: error.message };
    }
  }

  // Get coupon by code
  async getCouponByCode(userId: string, code: string): Promise<Coupon | null> {
    try {
      const q = query(
        collection(db, this.collection),
        where('userId', '==', userId),
        where('code', '==', code.toUpperCase())
      );
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) return null;

      const doc = snapshot.docs[0];
      const data = doc.data();

      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        validFrom: data.validFrom?.toDate() || new Date(),
        validUntil: data.validUntil?.toDate() || new Date(),
      } as Coupon;
    } catch (error: any) {
      console.error('Error getting coupon:', error);
      return null;
    }
  }

  // Validate coupon
  async validateCoupon(
    userId: string,
    code: string,
    subtotal: number,
    items?: Array<{ category?: string; id?: string }>
  ): Promise<{ valid: boolean; coupon?: Coupon; discount?: number; error?: string }> {
    try {
      const coupon = await this.getCouponByCode(userId, code);
      
      if (!coupon) {
        return { valid: false, error: 'Coupon not found' };
      }

      if (coupon.status !== 'active') {
        return { valid: false, error: 'Coupon is not active' };
      }

      const now = new Date();
      if (now < coupon.validFrom) {
        return { valid: false, error: 'Coupon not yet valid' };
      }

      if (now > coupon.validUntil) {
        return { valid: false, error: 'Coupon has expired' };
      }

      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return { valid: false, error: 'Coupon usage limit reached' };
      }

      if (coupon.minPurchase && subtotal < coupon.minPurchase) {
        return { valid: false, error: `Minimum purchase of $${coupon.minPurchase.toFixed(2)} required` };
      }

      // Check applicability
      if (coupon.applicableTo === 'category' && items) {
        const hasApplicableCategory = items.some(item => 
          item.category && coupon.categories?.includes(item.category)
        );
        if (!hasApplicableCategory) {
          return { valid: false, error: 'Coupon not applicable to selected items' };
        }
      }

      if (coupon.applicableTo === 'product' && items) {
        const hasApplicableProduct = items.some(item => 
          item.id && coupon.products?.includes(item.id)
        );
        if (!hasApplicableProduct) {
          return { valid: false, error: 'Coupon not applicable to selected items' };
        }
      }

      // Calculate discount
      let discount = 0;
      if (coupon.discountType === 'percentage') {
        discount = (subtotal * coupon.discountValue) / 100;
        if (coupon.maxDiscount) {
          discount = Math.min(discount, coupon.maxDiscount);
        }
      } else {
        discount = coupon.discountValue;
      }

      return { valid: true, coupon, discount };
    } catch (error: any) {
      console.error('Error validating coupon:', error);
      return { valid: false, error: error.message };
    }
  }

  // Apply coupon (increment usage)
  async applyCoupon(userId: string, couponId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const couponRef = doc(db, this.collection, couponId);
      const couponSnap = await getDoc(couponRef);

      if (!couponSnap.exists() || couponSnap.data().userId !== userId) {
        return { success: false, error: 'Coupon not found' };
      }

      await updateDoc(couponRef, {
        usedCount: increment(1),
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error applying coupon:', error);
      return { success: false, error: error.message };
    }
  }

  // Get all coupons
  async getCoupons(userId: string): Promise<Coupon[]> {
    try {
      // First try with orderBy, if it fails due to missing index, fall back to without orderBy
      let q = query(
        collection(db, this.collection),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      
      try {
        const snapshot = await getDocs(q);
        const coupons = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date(),
          validFrom: doc.data().validFrom?.toDate() || new Date(),
          validUntil: doc.data().validUntil?.toDate() || new Date(),
        })) as Coupon[];
        return coupons;
      } catch (indexError: any) {
        // Check if this is an index error (code 9 or message contains 'index')
        const isIndexError = indexError?.code === 9 || 
                           indexError?.code === 'failed-precondition' ||
                           indexError?.message?.includes('index') ||
                           indexError?.message?.includes('requires an index');
        
        if (isIndexError) {
          // If index error, try without orderBy and sort in memory
          console.warn('Index not found, fetching coupons without orderBy:', indexError.message);
          q = query(
            collection(db, this.collection),
            where('userId', '==', userId)
          );
          const snapshot = await getDocs(q);
          const coupons = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date(),
            validFrom: doc.data().validFrom?.toDate() || new Date(),
            validUntil: doc.data().validUntil?.toDate() || new Date(),
          })) as Coupon[];
          // Sort by createdAt descending in memory
          return coupons.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        } else {
          // If it's a different error, re-throw it
          throw indexError;
        }
      }
    } catch (error: any) {
      console.error('Error getting coupons:', error);
      return [];
    }
  }

  // Send coupon via email
  async sendCouponEmail(
    userId: string,
    couponId: string,
    email: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const couponRef = doc(db, this.collection, couponId);
      const couponSnap = await getDoc(couponRef);

      if (!couponSnap.exists() || couponSnap.data().userId !== userId) {
        return { success: false, error: 'Coupon not found' };
      }

      const coupon = couponSnap.data();
      const discountText = coupon.discountType === 'percentage' 
        ? `${coupon.discountValue}% OFF`
        : `$${coupon.discountValue.toFixed(2)} OFF`;

      // Get settings and email theme
      const settingsService = (await import('./giftCardCouponSettingsService')).default;
      const emailThemeService = (await import('./emailThemeService')).default;
      const settings = await settingsService.getSettings(userId);

      // Generate barcode/QR URLs based on settings
      const barcodeFormat = settings.coupon.barcodeFormat || 'Code128';
      const barcodeHeight = settings.coupon.barcodeHeight || 80;
      const qrCodeSize = settings.coupon.qrCodeSize || 150;
      const qrCodeLevel = settings.coupon.qrCodeLevel || 'M';

      const barcodeUrl = settings.coupon.showBarcode
        ? `https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(coupon.code)}&code=${barcodeFormat}&dpi=96&dataseparator=&height=${barcodeHeight}`
        : undefined;
      const qrCodeUrl = settings.coupon.showQRCode
        ? `https://api.qrserver.com/v1/create-qr-code/?size=${qrCodeSize}x${qrCodeSize}&data=${encodeURIComponent(coupon.code)}&ecc=${qrCodeLevel}`
        : undefined;

      // Get email theme
      const theme = emailThemeService.getThemeById(settings.coupon.emailTheme) || emailThemeService.getThemeById('modern-blue');
      
      // Generate email HTML using theme template
      if (!theme) {
        throw new Error('Email theme not found');
      }
      const emailHTML = theme.template({
        type: 'coupon',
        title: '🎟️ Special Offer!',
        value: discountText,
        code: coupon.code,
        barcodeUrl: barcodeUrl,
        qrCodeUrl: qrCodeUrl,
        expiryDate: new Date(coupon.validUntil.toDate()).toLocaleDateString(),
        description: coupon.description || `Use this code at checkout by scanning the barcode/QR code or entering the coupon code!${coupon.minPurchase ? ` Minimum purchase: $${coupon.minPurchase.toFixed(2)}` : ''}`,
        terms: coupon.minPurchase ? `Minimum purchase: $${coupon.minPurchase.toFixed(2)}` : undefined,
        storeName: undefined,
        storeLogo: settings.coupon.logo,
      });

      // Generate email subject with variables
      let emailSubject = settings.coupon.emailSubject || 'Special Offer: {code}';
      emailSubject = emailSubject
        .replace('{code}', coupon.code)
        .replace('{discount}', discountText);

      // Send email
      const response = await emailRequest('/api/email/send-automated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: 'coupon',
          email: email,
          subject: emailSubject,
          html: emailHTML,
          text: `Coupon Code: ${coupon.code}\nDiscount: ${discountText}\nValid until: ${new Date(coupon.validUntil.toDate()).toLocaleDateString()}`,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send email');
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error sending coupon email:', error);
      return { success: false, error: error.message || 'Failed to send email' };
    }
  }
}

export default new CouponService();

