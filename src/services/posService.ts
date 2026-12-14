import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { emailRequest } from '@/lib/email-request';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, orderBy, limit, onSnapshot, runTransaction, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import posReceiptService, { type ReceiptSettings } from './posReceiptService';

async function renderReceiptPng(html: string): Promise<string> {
  const html2canvas = (await import('html2canvas')).default;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText = 'position:fixed;left:-1000px;top:0;width:600px;height:900px;border:0;pointer-events:none';
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      frame.onload = () => resolve();
      frame.onerror = () => reject(new Error('Receipt preview failed to load'));
      timeout = setTimeout(() => reject(new Error('Receipt preview timed out')), 3000);
      frame.srcdoc = html;
      document.body.append(frame);
    });
    const receipt = frame.contentDocument?.body;
    if (!receipt?.querySelector('.pos-email-receipt')) throw new Error('Receipt preview is unavailable');
    const canvas = await html2canvas(receipt, { backgroundColor: '#edf3ef', logging: false, scale: 1 });
    const image = canvas.toDataURL('image/png').split(',')[1];
    if (!image || image.length > 1_398_104) throw new Error('Receipt image is unavailable or too large');
    return image;
  } finally {
    clearTimeout(timeout);
    frame.remove();
  }
}

export interface POSItem {
  id?: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  barcode?: string;
  sku?: string;
  buyPrice?: number;
  purchaseSource?: string;
  purchaseLink?: string;
  purchaseEmail?: string;
  isInventorySystem?: boolean;
}

export interface POSTransaction {
  id?: string;
  userId: string;
  transactionNumber: string;
  items: Array<{
    itemId?: string;
    isInventorySystem?: boolean;
    name: string;
    price: number;
    quantity: number;
    subtotal: number;
    timestamp: Date;
  }>;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'digital' | 'other';
  cashReceived?: number;
  change?: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  notes?: string;
  status: 'completed' | 'refunded' | 'cancelled';
  createdAt: Date;
  createdBy: string;
}

export interface POSProduct {
  id?: string;
  userId: string;
  name: string;
  price: number;
  category: string;
  barcode?: string;
  sku?: string;
  description?: string;
  image?: string;
  stock?: number;
  buyPrice?: number;
  purchaseSource?: string;
  purchaseLink?: string;
  purchaseEmail?: string;
  enabled: boolean;
  isInventorySystem?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

class POSService {
  private transactionsCollection = 'posTransactions';
  private productsCollection = 'posProducts';

  // Calculate totals
  calculateTotals(cart: POSItem[], taxRate: number, discount: number) {
    const subtotal = cart.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
    const tax = Math.round(subtotal * taxRate);
    const discountCents = Math.min(subtotal + tax, Math.max(0, Math.round(discount * 100)));
    return { subtotal: subtotal / 100, tax: tax / 100, discount: discountCents / 100, total: (subtotal + tax - discountCents) / 100 };
  }

  // Generate unique transaction number
  private generateTransactionNumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `POS-${timestamp}-${random}`;
  }

  // Create a new transaction
  async createTransaction(
    userId: string,
    transaction: Omit<POSTransaction, 'id' | 'userId' | 'transactionNumber' | 'createdAt' | 'createdBy'>,
    redemption: { couponId?: string; giftCard?: { id: string; amount: number } } = {}
  ): Promise<{ success: boolean; id?: string; transactionNumber?: string; error?: string }> {
    try {
      const transactionNumber = this.generateTransactionNumber();

      // Remove undefined values to avoid Firestore errors
      const cleanTransaction: any = {
        items: transaction.items,
        subtotal: transaction.subtotal,
        tax: transaction.tax,
        discount: transaction.discount,
        total: transaction.total,
        paymentMethod: transaction.paymentMethod,
        status: transaction.status,
      };

      // Only add optional fields if they exist and are not undefined/null/empty
      if (transaction.cashReceived !== undefined && transaction.cashReceived !== null && transaction.cashReceived > 0) {
        cleanTransaction.cashReceived = transaction.cashReceived;
      }
      if (transaction.change !== undefined && transaction.change !== null && transaction.change > 0) {
        cleanTransaction.change = transaction.change;
      }
      // Only add customerName if it's a non-empty string
      if (transaction.customerName && typeof transaction.customerName === 'string' && transaction.customerName.trim().length > 0) {
        cleanTransaction.customerName = transaction.customerName.trim();
      }
      // Only add customerEmail if it's a non-empty string
      if (transaction.customerEmail && typeof transaction.customerEmail === 'string' && transaction.customerEmail.trim().length > 0) {
        cleanTransaction.customerEmail = transaction.customerEmail.trim();
      }
      // Only add customerPhone if it's a non-empty string
      if (transaction.customerPhone && typeof transaction.customerPhone === 'string' && transaction.customerPhone.trim().length > 0) {
        cleanTransaction.customerPhone = transaction.customerPhone.trim();
      }
      // Only add notes if it's a non-empty string
      if (transaction.notes && typeof transaction.notes === 'string' && transaction.notes.trim().length > 0) {
        cleanTransaction.notes = transaction.notes.trim();
      }

      // Remove any undefined values from cleanTransaction before creating transactionData
      const finalTransaction: any = {};
      Object.keys(cleanTransaction).forEach(key => {
        if (cleanTransaction[key] !== undefined) {
          finalTransaction[key] = cleanTransaction[key];
        }
      });

      const transactionData = {
        ...finalTransaction,
        userId,
        transactionNumber,
        createdAt: Timestamp.now(),
        createdBy: userId,
      };

      const docRef = doc(collection(db, this.transactionsCollection));
      const stockItems = new Map<string, { item: POSTransaction['items'][number]; quantity: number }>();
      for (const item of transaction.items) {
        if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || !Number.isFinite(item.price) || item.price < 0) {
          throw new Error('Invalid sale item or quantity');
        }
        if (!item.itemId) continue;
        const key = (item.isInventorySystem ? 'inventory:' : 'pos:') + item.itemId;
        stockItems.set(key, { item, quantity: (stockItems.get(key)?.quantity ?? 0) + item.quantity });
      }

      await runTransaction(db, async write => {
        const stockUpdates = await Promise.all([...stockItems.values()].map(async ({ item, quantity }) => {
          const inventory = item.isInventorySystem;
          const ref = doc(db, inventory ? `users/${userId}/inventory` : this.productsCollection, item.itemId!);
          const snapshot = await write.get(ref);
          const product = snapshot.data();
          if (!product || (inventory ? product.sellInPOS !== true : product.userId !== userId || product.enabled !== true)) {
            throw new Error(item.name + ' is no longer available for sale');
          }
          if (!Number.isFinite(product.price) || Math.round(product.price * 100) !== Math.round(item.price * 100)) {
            throw new Error(item.name + ' has a new price. Review the sale and try again.');
          }
          const field = inventory ? 'quantity' : 'stock';
          const available = inventory ? product.quantity ?? 0 : product.stock;
          if (available === undefined) return null;
          if (!Number.isFinite(available) || available < quantity) throw new Error('Not enough stock for ' + item.name);
          return { ref, field, remaining: available - quantity };
        }));
        const couponRef = redemption.couponId ? doc(db, 'coupons', redemption.couponId) : null;
        const gift = redemption.giftCard;
        const giftRef = gift ? doc(db, 'giftCards', gift.id) : null;
        const coupon = couponRef ? (await write.get(couponRef)).data() : null;
        const giftCard = giftRef ? (await write.get(giftRef)).data() : null;
        const now = Timestamp.now();
        if (couponRef) {
          if (!coupon || coupon.userId !== userId || coupon.status !== 'active' ||
              (coupon.validFrom && coupon.validFrom.toMillis() > now.toMillis()) ||
              (coupon.validUntil && coupon.validUntil.toMillis() < now.toMillis()) ||
              (coupon.usageLimit && (coupon.usedCount ?? 0) >= coupon.usageLimit)) {
            throw new Error('Coupon is no longer available. Remove it and try again.');
          }
          write.update(couponRef, { usedCount: (coupon.usedCount ?? 0) + 1, updatedAt: now });
        }
        if (giftRef && gift) {
          if (!giftCard || giftCard.userId !== userId || giftCard.status !== 'active' ||
              !Number.isFinite(giftCard.balance) || !Number.isFinite(gift.amount) ||
              gift.amount <= 0 || giftCard.balance < gift.amount) {
            throw new Error('Gift card balance is unavailable. Update the payment and try again.');
          }
          const balance = Math.round((giftCard.balance - gift.amount) * 100) / 100;
          write.update(giftRef, { balance, status: balance === 0 ? 'used' : 'active', updatedAt: now });
        }
        for (const update of stockUpdates) {
          if (update) write.update(update.ref, { [update.field]: update.remaining, updatedAt: now });
        }
        write.set(docRef, transactionData);
      });

      return { success: true, id: docRef.id, transactionNumber };
    } catch (error: any) {
      console.error('Error creating POS transaction:', error);
      return { success: false, error: error.message };
    }
  }

  // Create refund transaction
  async createRefund(
    userId: string,
    originalTransactionId: string,
    refundItems: Array<{ itemId?: string; name: string; quantity: number; price: number; subtotal: number }>,
    refundAmount: number,
    reason?: string
  ): Promise<{ success: boolean; id?: string; transactionNumber?: string; error?: string }> {
    try {
      const originalTransaction = await this.getTransaction(userId, originalTransactionId);
      if (!originalTransaction) {
        return { success: false, error: 'Original transaction not found' };
      }

      const transactionNumber = this.generateTransactionNumber();

      const refundTransaction: any = {
        items: refundItems.map(item => ({
          ...item,
          timestamp: new Date(),
        })),
        subtotal: refundAmount,
        tax: 0,
        discount: 0,
        total: -refundAmount, // Negative for refund
        paymentMethod: originalTransaction.paymentMethod,
        status: 'refunded',
        notes: `Refund for ${originalTransaction.transactionNumber}. ${reason || ''}`,
      };

      // Only add customer fields if they exist
      if (originalTransaction.customerName && typeof originalTransaction.customerName === 'string' && originalTransaction.customerName.trim().length > 0) {
        refundTransaction.customerName = originalTransaction.customerName.trim();
      }
      if (originalTransaction.customerEmail && typeof originalTransaction.customerEmail === 'string' && originalTransaction.customerEmail.trim().length > 0) {
        refundTransaction.customerEmail = originalTransaction.customerEmail.trim();
      }
      if (originalTransaction.customerPhone && typeof originalTransaction.customerPhone === 'string' && originalTransaction.customerPhone.trim().length > 0) {
        refundTransaction.customerPhone = originalTransaction.customerPhone.trim();
      }

      // Remove any undefined values
      const cleanRefundTransaction: any = {};
      Object.keys(refundTransaction).forEach(key => {
        if (refundTransaction[key] !== undefined) {
          cleanRefundTransaction[key] = refundTransaction[key];
        }
      });

      const transactionData = {
        ...cleanRefundTransaction,
        userId,
        transactionNumber: `REFUND-${transactionNumber}`,
        createdAt: Timestamp.now(),
        createdBy: userId,
      };

      const docRef = await addDoc(collection(db, this.transactionsCollection), transactionData);

      // Restore stock for refunded items
      await this.restoreStockForItems(userId, refundItems);

      // Mark original transaction as refunded
      await updateDoc(doc(db, this.transactionsCollection, originalTransactionId), {
        status: 'refunded',
        updatedAt: Timestamp.now(),
      });

      return { success: true, id: docRef.id, transactionNumber: transactionData.transactionNumber };
    } catch (error: any) {
      console.error('Error creating refund:', error);
      return { success: false, error: error.message };
    }
  }

  // Restore stock for refunded items
  private async restoreStockForItems(userId: string, items: Array<{ itemId?: string; quantity: number }>) {
    try {
      for (const item of items) {
        if (item.itemId) {
          // Check if it's an inventory system item
          const isInventory = (item as any).isInventorySystem;

          if (isInventory) {
            const productRef = doc(db, `users/${userId}/inventory`, item.itemId);
            const productSnap = await getDoc(productRef);
            if (productSnap.exists()) {
              const productData = productSnap.data();
              const newStock = (productData.quantity || 0) + item.quantity;
              await updateDoc(productRef, {
                quantity: newStock,
                updatedAt: Timestamp.now(),
              });
            }
          } else {
            const productRef = doc(db, this.productsCollection, item.itemId);
            const productSnap = await getDoc(productRef);

            if (productSnap.exists()) {
              const productData = productSnap.data();
              if (productData.userId === userId && productData.stock !== undefined) {
                const newStock = (productData.stock || 0) + item.quantity;
                await updateDoc(productRef, {
                  stock: newStock,
                  updatedAt: Timestamp.now(),
                });
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error restoring stock:', error);
    }
  }

  // Get all transactions
  async getTransactions(userId: string, limitCount: number = 100): Promise<POSTransaction[]> {
    try {
      // Try query with orderBy first (requires composite index)
      try {
        const q = query(
          collection(db, this.transactionsCollection),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          items: doc.data().items?.map((item: any) => ({
            ...item,
            timestamp: item.timestamp?.toDate ? item.timestamp.toDate() : (item.timestamp instanceof Date ? item.timestamp : new Date(item.timestamp)),
          })) || [],
        })) as POSTransaction[];
      } catch (error: any) {
        // If index error, fall back to client-side sorting
        if (error.code === 'failed-precondition') {
          console.warn('Firestore index missing, using client-side sort');
          const q = query(
            collection(db, this.transactionsCollection),
            where('userId', '==', userId),
            limit(limitCount * 2) // Get more to sort client-side
          );
          const snapshot = await getDocs(q);
          const transactions = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            items: doc.data().items?.map((item: any) => ({
              ...item,
              timestamp: item.timestamp?.toDate ? item.timestamp.toDate() : (item.timestamp instanceof Date ? item.timestamp : new Date(item.timestamp)),
            })) || [],
          })) as POSTransaction[];

          // Sort by date descending
          return transactions.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limitCount);
        }
        throw error;
      }
    } catch (error: any) {
      console.error('Error getting POS transactions:', error);
      return [];
    }
  }

  // Get single transaction
  async getTransaction(userId: string, transactionId: string): Promise<POSTransaction | null> {
    try {
      const docRef = doc(db, this.transactionsCollection, transactionId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists() && docSnap.data().userId === userId) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          items: data.items?.map((item: any) => ({
            ...item,
            timestamp: item.timestamp?.toDate ? item.timestamp.toDate() : (item.timestamp instanceof Date ? item.timestamp : new Date(item.timestamp)),
          })) || [],
        } as POSTransaction;
      }
      return null;
    } catch (error: any) {
      console.error('Error getting POS transaction:', error);
      return null;
    }
  }

  // Get payroll entries for a run
  async getPayrollEntries(payrollRunId: string): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'payrollEntries'),
        where('payrollRunId', '==', payrollRunId),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      }));
    } catch (error) {
      console.error('Error getting payroll entries:', error);
      return [];
    }
  }

  // Create product
  async createProduct(userId: string, product: Omit<POSProduct, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const productData = {
        ...product,
        userId,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, this.productsCollection), productData);
      return { success: true, id: docRef.id };
    } catch (error: any) {
      console.error('Error creating POS product:', error);
      return { success: false, error: error.message };
    }
  }

  watchProducts(
    userId: string,
    onProducts: (products: POSProduct[], error?: Error) => void
  ): () => void {
    const registerQuery = query(
      collection(db, this.productsCollection),
      where('userId', '==', userId),
      where('enabled', '==', true)
    );
    const inventoryQuery = query(
      collection(db, 'users', userId, 'inventory'),
      where('sellInPOS', '==', true)
    );
    let registerProducts: POSProduct[] | undefined;
    let inventoryProducts: POSProduct[] | undefined;
    let registerError: Error | undefined;
    let inventoryError: Error | undefined;
    const publish = () => {
      if (registerProducts && inventoryProducts) {
        onProducts([...registerProducts, ...inventoryProducts], registerError ?? inventoryError);
      }
    };

    const stopRegister = onSnapshot(registerQuery, snapshot => {
      registerProducts = snapshot.docs.map(product => {
        const data = product.data();
        return {
          ...data,
          id: product.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as POSProduct;
      });
      publish();
    }, error => {
      registerError = error;
      registerProducts = [];
      publish();
    });

    const stopInventory = onSnapshot(inventoryQuery, snapshot => {
      inventoryProducts = snapshot.docs.map(product => {
        const data = product.data();
        return {
          id: product.id,
          userId,
          name: data.name,
          price: data.price,
          category: data.category || 'Inventory',
          barcode: data.barcode || '',
          sku: data.sku || '',
          description: data.description || '',
          image: data.imageUrl || data.imageUrls?.[0] || '',
          stock: data.quantity ?? 0,
          enabled: true,
          createdAt: data.createdAt?.toDate?.() ?? new Date(data.createdAt ?? Date.now()),
          updatedAt: data.updatedAt?.toDate?.() ?? new Date(data.updatedAt ?? Date.now()),
          isInventorySystem: true,
        };
      });
      publish();
    }, error => {
      inventoryError = error;
      inventoryProducts = [];
      publish();
    });

    return () => {
      stopRegister();
      stopInventory();
    };
  }

  // Update product
  async updateProduct(userId: string, productId: string, updates: Partial<POSProduct>, isInventorySystem: boolean = false): Promise<{ success: boolean; error?: string }> {
    try {
      const collectionPath = isInventorySystem ? `users/${userId}/inventory` : this.productsCollection;
      const productRef = doc(db, collectionPath, productId);
      const productSnap = await getDoc(productRef);

      if (!productSnap.exists() || (isInventorySystem ? false : productSnap.data()?.userId !== userId)) {
        return { success: false, error: 'Product not found or unauthorized' };
      }

      // Map POSProduct fields to Inventory fields if necessary
      const dataToSave: any = { ...updates };
      if (isInventorySystem) {
        if (updates.image) dataToSave.imageUrl = updates.image;
        if (updates.stock !== undefined) dataToSave.quantity = updates.stock;
        dataToSave.updatedAt = new Date().toISOString();
      } else {
        dataToSave.updatedAt = Timestamp.now();
      }

      await updateDoc(productRef, dataToSave);
      return { success: true };
    } catch (error: any) {
      console.error('Error updating product:', error);
      return { success: false, error: error.message };
    }
  }

  // Delete product
  async deleteProduct(userId: string, productId: string, isInventorySystem: boolean = false): Promise<{ success: boolean; error?: string }> {
    try {
      const collectionPath = isInventorySystem ? `users/${userId}/inventory` : this.productsCollection;
      const productRef = doc(db, collectionPath, productId);
      const productSnap = await getDoc(productRef);

      if (!productSnap.exists() || (isInventorySystem ? false : productSnap.data()?.userId !== userId)) {
        return { success: false, error: 'Product not found or unauthorized' };
      }

      if (isInventorySystem) {
        // Soft delete for inventory: just hide from POS
        await updateDoc(productRef, {
          sellInPOS: false,
          updatedAt: new Date().toISOString(),
        });
      } else {
        // Soft delete: set enabled to false
        await updateDoc(productRef, {
          enabled: false,
          updatedAt: Timestamp.now(),
        });
      }
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting product:', error);
      return { success: false, error: error.message };
    }
  }

  // Generate receipt HTML
  generateReceiptHTML(transaction: POSTransaction, companyName: string = 'Your Store', settings?: ReceiptSettings | null, format: 'print' | 'email' = 'print'): string {
    const receiptDate = transaction.createdAt.toLocaleString();
    const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const accent = { simple: '#374151', professional: '#065846', modern: '#0e7490', elegant: '#78350f', minimal: '#111827' };
    const headerColor = settings ? accent[settings.emailTheme ?? 'professional'] : '#000';
    const contactDetails = [
      settings?.showStoreAddress !== false && settings?.storeAddress,
      settings?.showStorePhone !== false && settings?.storePhone,
      settings?.showStoreEmail !== false && settings?.storeEmail,
      settings?.showWebsite !== false && settings?.storeWebsite,
      settings?.businessNumber && 'Business number: ' + settings.businessNumber,
      settings?.gstNumber && 'GST: ' + settings.gstNumber,
      settings?.hstNumber && 'HST: ' + settings.hstNumber,
    ].filter((value): value is string => typeof value === 'string' && value.length > 0);


    // Format items row
    const itemsHTML = transaction.items.map(item => {
      const itemTotal = item.subtotal.toFixed(2);
      const itemPrice = item.price.toFixed(2);

      return `
        <tr style="border-bottom: 1px dashed #ddd;">
          <td style="padding: 5px 0; vertical-align: top;">
            <div style="font-weight: bold;">${escape(item.name)}</div>
          </td>
          <td style="padding: 5px 0; text-align: center; vertical-align: top;">${item.quantity}</td>
          <td style="padding: 5px 0; text-align: right; vertical-align: top;">$${itemPrice}</td>
          <td style="padding: 5px 0; text-align: right; vertical-align: top;">$${itemTotal}</td>
        </tr>
      `;
    }).join('');

    const receiptBody = `
          <div class="header">
            <div class="company-name">${escape(companyName)}</div>
            ${contactDetails.map(value => '<div>' + escape(value) + '</div>').join('')}
            ${format === 'print' ? '<div>Receipt</div>' : ''}
          </div>
          
          <div style="font-size: 11px;">
            <div>Date: ${receiptDate}</div>
            <div>Ref: ${escape(transaction.transactionNumber)}</div>
            ${transaction.customerName ? `<div>Customer: ${escape(transaction.customerName)}</div>` : ''}
          </div>

          <div class="divider"></div>

          <table>
            <thead>
              <tr>
                <th style="width: 40%">Item</th>
                <th style="width: 15%; text-align: center;">Qty</th>
                <th style="width: 20%; text-align: right;">Price</th>
                <th style="width: 25%; text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
            </tbody>
          </table>

          <div class="divider"></div>

          <div>
            <div class="total-row">
              <span>Subtotal:</span>
              <span>$${transaction.subtotal.toFixed(2)}</span>
            </div>
            ${transaction.discount > 0 ? `
            <div class="total-row">
              <span>Discount:</span>
              <span>-$${transaction.discount.toFixed(2)}</span>
            </div>
            ` : ''}
            ${transaction.tax > 0 ? `
            <div class="total-row">
              <span>Tax:</span>
              <span>$${transaction.tax.toFixed(2)}</span>
            </div>
            ` : ''}
            <div class="total-row grand-total">
              <span>TOTAL:</span>
              <span>$${transaction.total.toFixed(2)}</span>
            </div>
            <div class="total-row" style="margin-top: 5px;">
              <span>Payment:</span>
              <span>${transaction.paymentMethod.toUpperCase()}</span>
            </div>
            ${transaction.cashReceived && transaction.cashReceived > 0 ? `
            <div class="total-row">
              <span>Cash:</span>
              <span>$${transaction.cashReceived.toFixed(2)}</span>
            </div>
            ` : ''}
            ${transaction.change && transaction.change > 0 ? `
            <div class="total-row">
              <span>Change:</span>
              <span>$${transaction.change.toFixed(2)}</span>
            </div>
            ` : ''}
          </div>

          <div class="footer">
            ${escape(settings?.footerMessage || 'Thank you for your purchase!')}
          </div>
        `;

    if (format === 'email') {
      return renderPremiumEmail(`
        <div class="pos-email-receipt">
          <h1 style="${emailStyles.heading}">Receipt</h1>
          ${receiptBody}
        </div>
      `, `<style>
        .pos-email-receipt .header { color: #51675f; font-size: 13px; margin-bottom: 16px; }
        .pos-email-receipt .company-name { font-size: 15px; font-weight: bold; color: #17493d; }
        .pos-email-receipt .divider { border-top: 1px solid #dce7e3; margin: 16px 0; }
        .pos-email-receipt table { width: 100%; border-collapse: collapse; }
        .pos-email-receipt th { background: #f0f6f3; color: #183c31; text-align: left; padding: 8px 4px; }
        .pos-email-receipt .total-row { text-align: right; }
        .pos-email-receipt .total-row span + span { margin-left: 12px; }
        .pos-email-receipt .grand-total { color: #17493d; font-size: 18px; font-weight: bold; }
        .pos-email-receipt .footer { color: #51675f; border-top: 1px solid #dce7e3; margin-top: 20px; padding-top: 14px; }
      </style>`, companyName, settings ? headerColor : undefined);
    }

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: 'Courier New', monospace; width: 80mm; margin: 0 auto; padding: 10px; font-size: 12px; color: #000; }
            .header { text-align: center; margin-bottom: 10px; }
            .company-name { color: ${headerColor}; font-weight: bold; font-size: 16px; margin-bottom: 5px; }
            .divider { border-top: 1px dashed #000; margin: 10px 0; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; border-bottom: 1px dashed #000; padding: 5px 0; font-size: 11px; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .total-row { display: flex; justify-content: space-between; margin: 3px 0; }
            .grand-total { font-weight: bold; font-size: 14px; border-top: 1px dashed #000; padding-top: 5px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 15px; font-size: 10px; }
          </style>
        </head>
        <body>${receiptBody}</body>
      </html>
    `;
  }

  // Print receipt
  printReceipt(transaction: POSTransaction, companyName: string = 'Your Store') {
    const receiptHTML = this.generateReceiptHTML(transaction, companyName);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(receiptHTML);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.print();
      }, 250);
      return true;
    }
    return false;
  }

  // Send email receipt
  async sendEmailReceipt(
    userId: string,
    transactionId: string,
    customerEmail: string
  ): Promise<{ success: boolean; error?: string; attachmentFiles?: string[]; imageUnavailable?: boolean }> {
    try {
      const transaction = await this.getTransaction(userId, transactionId);
      if (!transaction) {
        return { success: false, error: 'Transaction not found' };
      }

      // Get user/store info
      const userDoc = await getDoc(doc(db, 'users', userId));
      const receiptSettings = await posReceiptService.getReceiptSettings(userId);
      const configuredName = receiptSettings?.storeName;
      const storeName = (configuredName !== 'Your Store Name' && configuredName) || userDoc.data()?.companyName || userDoc.data()?.displayName || 'Your Store';
      // Generate receipt HTML
      const receiptHTML = this.generateReceiptHTML(transaction, storeName, receiptSettings, 'email');
      let receiptImage: string | undefined;
      const includeImage = receiptSettings?.emailIncludePNG !== false;
      if (includeImage) {
        try {
          receiptImage = await renderReceiptPng(receiptHTML);
        } catch (error) {
          console.warn('Could not generate the receipt image attachment:', error);
        }
      }

      // Send email via API
      const response = await emailRequest('/api/email/send-automated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: 'pos_receipt',
          email: customerEmail,
          variables: {
            transactionNumber: transaction.transactionNumber,
            total: transaction.total.toFixed(2),
            date: transaction.createdAt.toLocaleDateString(),
            storeName: storeName,
          },
          subject: receiptSettings?.emailSubject?.trim()
            ? receiptSettings.emailSubject.replace(/{{(transactionNumber|storeName)}}/g, (_, key) =>
                key === 'transactionNumber' ? transaction.transactionNumber : storeName
              )
            : `Receipt #${transaction.transactionNumber} from ${storeName}`,
          html: receiptHTML,
          receiptImage,
          text: `Receipt #${transaction.transactionNumber}\n\nTotal: $${transaction.total.toFixed(2)}\nDate: ${transaction.createdAt.toLocaleDateString()}\n\nThank you for your purchase!`,
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || result.message || 'Failed to send email');
      }

      const attachmentFiles = result.attachmentFiles || [];
      return { success: true, attachmentFiles, imageUnavailable: includeImage && !attachmentFiles.some((file: string) => file.endsWith('.png')) };
    } catch (error: any) {
      console.error('Error sending email receipt:', error);
      return { success: false, error: error.message || 'Failed to send email receipt' };
    }
  }

  // Delete transaction
  async deleteTransaction(userId: string, transactionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { deleteDoc } = await import('firebase/firestore');
      const transactionRef = doc(db, this.transactionsCollection, transactionId);
      const transactionSnap = await getDoc(transactionRef);

      if (!transactionSnap.exists() || transactionSnap.data()?.userId !== userId) {
        return { success: false, error: 'Transaction not found or unauthorized' };
      }

      await deleteDoc(transactionRef);
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting transaction:', error);
      return { success: false, error: error.message || 'Failed to delete transaction' };
    }
  }
}

export default new POSService();
