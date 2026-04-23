import { collection, query, where, getDocs, doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/firebase';

export interface PromoCode {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchase?: number;
  maxDiscount?: number;
  validFrom: any;
  validUntil: any;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  applicableTo: 'all' | 'subscription' | 'invoice' | 'product';
  customerIds?: string[];
}

export interface PromoCodeValidationResult {
  valid: boolean;
  promoCode?: PromoCode;
  discount?: number;
  error?: string;
}

class PromoCodeService {
  /**
   * Validate and apply a promo code
   */
  async validatePromoCode(
    code: string,
    amount: number,
    userId?: string
  ): Promise<PromoCodeValidationResult> {
    try {
      if (!code || code.trim().length === 0) {
        return {
          valid: false,
          error: 'Please enter a promo code',
        };
      }

      // Find promo code
      const promoCodesRef = collection(db, 'promoCodes');
      const q = query(
        promoCodesRef,
        where('code', '==', code.toUpperCase().trim()),
        where('isActive', '==', true)
      );
      
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return {
          valid: false,
          error: 'Invalid promo code',
        };
      }

      const promoCodeDoc = snapshot.docs[0];
      const promoCode = {
        id: promoCodeDoc.id,
        ...promoCodeDoc.data(),
      } as PromoCode;

      // Check validity dates
      const now = new Date();
      const validFrom = promoCode.validFrom?.toDate?.() || new Date(promoCode.validFrom);
      const validUntil = promoCode.validUntil?.toDate?.() || new Date(promoCode.validUntil);

      if (now < validFrom) {
        return {
          valid: false,
          error: 'This promo code is not yet valid',
        };
      }

      if (now > validUntil) {
        return {
          valid: false,
          error: 'This promo code has expired',
        };
      }

      // Check usage limit
      if (promoCode.usageLimit && promoCode.usedCount >= promoCode.usageLimit) {
        return {
          valid: false,
          error: 'This promo code has reached its usage limit',
        };
      }

      // Check minimum purchase
      if (promoCode.minPurchase && amount < promoCode.minPurchase) {
        return {
          valid: false,
          error: `Minimum purchase of $${promoCode.minPurchase} required`,
        };
      }

      // Check if applicable to subscription
      if (promoCode.applicableTo !== 'all' && promoCode.applicableTo !== 'subscription') {
        return {
          valid: false,
          error: 'This promo code is not applicable to subscriptions',
        };
      }

      // Check customer-specific codes
      if (promoCode.customerIds && promoCode.customerIds.length > 0) {
        if (!userId || !promoCode.customerIds.includes(userId)) {
          return {
            valid: false,
            error: 'This promo code is not available for your account',
          };
        }
      }

      // Calculate discount
      let discount = 0;
      if (promoCode.discountType === 'percentage') {
        discount = (amount * promoCode.discountValue) / 100;
        if (promoCode.maxDiscount) {
          discount = Math.min(discount, promoCode.maxDiscount);
        }
      } else {
        discount = promoCode.discountValue;
      }

      // Ensure discount doesn't exceed amount
      discount = Math.min(discount, amount);

      return {
        valid: true,
        promoCode,
        discount,
      };
    } catch (error: any) {
      console.error('Error validating promo code:', error);
      return {
        valid: false,
        error: error.message || 'Failed to validate promo code',
      };
    }
  }

  /**
   * Apply promo code (increment usage count)
   */
  async applyPromoCode(promoCodeId: string): Promise<boolean> {
    try {
      const promoCodeRef = doc(db, 'promoCodes', promoCodeId);
      await updateDoc(promoCodeRef, {
        usedCount: increment(1),
        lastUsedAt: new Date().toISOString(),
      });
      return true;
    } catch (error) {
      console.error('Error applying promo code:', error);
      return false;
    }
  }
}

export default new PromoCodeService();

