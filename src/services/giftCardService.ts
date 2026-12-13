import { emailRequest } from '@/lib/email-request';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export interface GiftCard {
  id?: string;
  userId: string;
  cardNumber: string;
  pin?: string;
  amount: number;
  balance: number;
  status: 'active' | 'used' | 'expired' | 'cancelled';
  issuedTo?: string;
  issuedEmail?: string;
  issuedPhone?: string;
  expiryDate?: Date;
  notes?: string;
  logo?: string;
  backgroundImage?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
}

class GiftCardService {
  private collection = 'giftCards';

  // Generate unique gift card number
  private generateCardNumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000);
    return `GC-${timestamp}-${random.toString().padStart(4, '0')}`;
  }

  // Generate PIN
  private generatePIN(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  // Create gift card
  async createGiftCard(
    userId: string,
    giftCard: Omit<GiftCard, 'id' | 'cardNumber' | 'balance' | 'status' | 'createdAt' | 'updatedAt' | 'createdBy'> & {
      amount: number;
      cardNumber?: string;
      pin?: string;
    }
  ): Promise<{ success: boolean; id?: string; cardNumber?: string; pin?: string; error?: string }> {
    try {
      const cardNumber = giftCard.cardNumber || this.generateCardNumber();
      const pin = giftCard.pin || this.generatePIN();

      // Build gift card data, filtering out undefined values (Firestore doesn't accept undefined)
      const giftCardData: any = {
        userId,
        cardNumber,
        pin,
        amount: giftCard.amount,
        balance: giftCard.amount,
        status: 'active' as const,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: userId,
      };

      // Only include optional fields if they have values (not undefined or empty string)
      if (giftCard.issuedTo) giftCardData.issuedTo = giftCard.issuedTo;
      if (giftCard.issuedEmail) giftCardData.issuedEmail = giftCard.issuedEmail;
      if (giftCard.issuedPhone) giftCardData.issuedPhone = giftCard.issuedPhone;
      if (giftCard.expiryDate) giftCardData.expiryDate = Timestamp.fromDate(giftCard.expiryDate);
      if (giftCard.notes) giftCardData.notes = giftCard.notes;
      if (giftCard.logo) giftCardData.logo = giftCard.logo;
      if (giftCard.backgroundImage) giftCardData.backgroundImage = giftCard.backgroundImage;
      if (giftCard.backgroundColor) giftCardData.backgroundColor = giftCard.backgroundColor;
      if (giftCard.textColor) giftCardData.textColor = giftCard.textColor;
      if (giftCard.accentColor) giftCardData.accentColor = giftCard.accentColor;

      const docRef = await addDoc(collection(db, this.collection), giftCardData);
      return { success: true, id: docRef.id, cardNumber, pin };
    } catch (error: any) {
      console.error('Error creating gift card:', error);
      return { success: false, error: error.message };
    }
  }

  // Get gift card by number
  async getGiftCardByNumber(userId: string, cardNumber: string, pin?: string): Promise<GiftCard | null> {
    try {
      const q = query(
        collection(db, this.collection),
        where('userId', '==', userId),
        where('cardNumber', '==', cardNumber)
      );
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) return null;

      const doc = snapshot.docs[0];
      const data = doc.data();

      // Verify PIN if provided
      if (pin && data.pin !== pin) {
        return null;
      }

      // Check if expired
      if (data.expiryDate && data.expiryDate.toDate() < new Date()) {
        return null;
      }

      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        expiryDate: data.expiryDate?.toDate(),
      } as GiftCard;
    } catch (error: any) {
      console.error('Error getting gift card:', error);
      return null;
    }
  }

  // Get all gift cards
  async getGiftCards(userId: string): Promise<GiftCard[]> {
    try {
      // First try with orderBy, if it fails due to missing index, fall back to without orderBy
      let q = query(
        collection(db, this.collection),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      
      try {
        const snapshot = await getDocs(q);
        const cards = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date(),
          expiryDate: doc.data().expiryDate?.toDate(),
        })) as GiftCard[];
        return cards;
      } catch (indexError: any) {
        // Check if this is an index error (code 9 or message contains 'index')
        const isIndexError = indexError?.code === 9 || 
                           indexError?.code === 'failed-precondition' ||
                           indexError?.message?.includes('index') ||
                           indexError?.message?.includes('requires an index');
        
        if (isIndexError) {
          // If index error, try without orderBy and sort in memory
          console.warn('Index not found, fetching gift cards without orderBy:', indexError.message);
          q = query(
            collection(db, this.collection),
            where('userId', '==', userId)
          );
          const snapshot = await getDocs(q);
          const cards = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date(),
            expiryDate: doc.data().expiryDate?.toDate(),
          })) as GiftCard[];
          // Sort by createdAt descending in memory
          return cards.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        } else {
          // If it's a different error, re-throw it
          throw indexError;
        }
      }
    } catch (error: any) {
      console.error('Error getting gift cards:', error);
      return [];
    }
  }

  // Use gift card (deduct balance)
  async useGiftCard(
    userId: string,
    cardId: string,
    amount: number
  ): Promise<{ success: boolean; newBalance?: number; error?: string }> {
    try {
      const cardRef = doc(db, this.collection, cardId);
      const cardSnap = await getDoc(cardRef);

      if (!cardSnap.exists() || cardSnap.data().userId !== userId) {
        return { success: false, error: 'Gift card not found' };
      }

      const cardData = cardSnap.data();
      const currentBalance = cardData.balance || 0;

      if (currentBalance < amount) {
        return { success: false, error: 'Insufficient balance' };
      }

      const newBalance = currentBalance - amount;
      const status = newBalance === 0 ? 'used' : 'active';

      await updateDoc(cardRef, {
        balance: newBalance,
        status,
        updatedAt: Timestamp.now(),
      });

      return { success: true, newBalance };
    } catch (error: any) {
      console.error('Error using gift card:', error);
      return { success: false, error: error.message };
    }
  }

  // Refund gift card (add balance back)
  async refundGiftCard(
    userId: string,
    cardId: string,
    amount: number
  ): Promise<{ success: boolean; newBalance?: number; error?: string }> {
    try {
      const cardRef = doc(db, this.collection, cardId);
      const cardSnap = await getDoc(cardRef);

      if (!cardSnap.exists() || cardSnap.data().userId !== userId) {
        return { success: false, error: 'Gift card not found' };
      }

      const cardData = cardSnap.data();
      const currentBalance = cardData.balance || 0;
      const newBalance = currentBalance + amount;

      await updateDoc(cardRef, {
        balance: newBalance,
        status: 'active',
        updatedAt: Timestamp.now(),
      });

      return { success: true, newBalance };
    } catch (error: any) {
      console.error('Error refunding gift card:', error);
      return { success: false, error: error.message };
    }
  }

  // Send gift card via email
  async sendGiftCardEmail(
    userId: string,
    cardId: string,
    email: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const cardRef = doc(db, this.collection, cardId);
      const cardSnap = await getDoc(cardRef);

      if (!cardSnap.exists() || cardSnap.data().userId !== userId) {
        return { success: false, error: 'Gift card not found' };
      }

      const card = cardSnap.data();
      const cardNumber = card.cardNumber;
      const pin = card.pin;
      const amount = card.amount;

      // Get settings and email theme
      const settingsService = (await import('./giftCardCouponSettingsService')).default;
      const emailThemeService = (await import('./emailThemeService')).default;
      const settings = await settingsService.getSettings(userId);

      // Generate barcode/QR URLs based on settings
      const barcodeFormat = settings.giftCard.barcodeFormat || 'Code128';
      const barcodeHeight = settings.giftCard.barcodeHeight || 80;
      const qrCodeSize = settings.giftCard.qrCodeSize || 150;
      const qrCodeLevel = settings.giftCard.qrCodeLevel || 'M';

      const barcodeUrl = settings.giftCard.showBarcode
        ? `https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(cardNumber)}&code=${barcodeFormat}&dpi=96&dataseparator=&height=${barcodeHeight}`
        : undefined;
      const qrCodeUrl = settings.giftCard.showQRCode
        ? `https://api.qrserver.com/v1/create-qr-code/?size=${qrCodeSize}x${qrCodeSize}&data=${encodeURIComponent(cardNumber)}&ecc=${qrCodeLevel}`
        : undefined;

      // Get email theme
      const theme = emailThemeService.getThemeById(settings.giftCard.emailTheme) || emailThemeService.getThemeById('modern-purple');
      
      // Generate email HTML using theme template
      if (!theme) {
        throw new Error('Email theme not found');
      }
      const emailHTML = theme.template({
        type: 'giftCard',
        title: '🎁 Gift Card',
        value: `$${amount.toFixed(2)}`,
        code: cardNumber,
        pin: pin,
        barcodeUrl: barcodeUrl,
        qrCodeUrl: qrCodeUrl,
        expiryDate: card.expiryDate ? new Date(card.expiryDate.toDate()).toLocaleDateString() : undefined,
        description: card.notes || `Dear ${card.issuedTo || 'Customer'}, you have received a gift card! Use this gift card at checkout by scanning the barcode/QR code or entering the card number${pin ? ' and PIN' : ''}.`,
        storeName: undefined,
        storeLogo: settings.giftCard.logo,
      });

      // Generate email subject with variables
      let emailSubject = settings.giftCard.emailSubject || 'Your Gift Card - {cardNumber}';
      emailSubject = emailSubject
        .replace('{cardNumber}', cardNumber)
        .replace('{amount}', `$${amount.toFixed(2)}`)
        .replace('{pin}', pin || '');

      // Send email
      const response = await emailRequest('/api/email/send-automated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: 'gift_card',
          email: email,
          subject: emailSubject,
          html: emailHTML,
          text: `Gift Card Number: ${cardNumber}${pin ? `\nPIN: ${pin}` : ''}\nAmount: $${amount.toFixed(2)}`,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send email');
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error sending gift card email:', error);
      return { success: false, error: error.message || 'Failed to send email' };
    }
  }
}

export default new GiftCardService();

