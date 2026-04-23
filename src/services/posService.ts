import { collection, addDoc, getDocs, doc, getDoc, updateDoc, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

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
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * taxRate;
    const total = subtotal + tax - discount;
    return { subtotal, tax, discount, total };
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
    transaction: Omit<POSTransaction, 'id' | 'userId' | 'transactionNumber' | 'createdAt' | 'createdBy'>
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

      const docRef = await addDoc(collection(db, this.transactionsCollection), transactionData);

      // Auto-reduce stock for each item
      await this.reduceStockForItems(userId, transaction.items);

      return { success: true, id: docRef.id, transactionNumber };
    } catch (error: any) {
      console.error('Error creating POS transaction:', error);
      return { success: false, error: error.message };
    }
  }

  // Auto-reduce stock after sale
  private async reduceStockForItems(userId: string, items: Array<{ itemId?: string; quantity: number }>) {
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
              const newStock = Math.max(0, (productData.quantity || 0) - item.quantity);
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
                const newStock = Math.max(0, (productData.stock || 0) - item.quantity);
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
      console.error('Error reducing stock:', error);
      // Don't fail transaction if stock update fails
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

  // Get all products
  async getProducts(userId: string): Promise<POSProduct[]> {
    try {
      let posProducts: POSProduct[] = [];
      let invProducts: POSProduct[] = [];

      // Get dedicated POS products
      try {
        const q = query(
          collection(db, this.productsCollection),
          where('userId', '==', userId),
          where('enabled', '==', true)
        );
        const snapshot = await getDocs(q);
        posProducts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        })) as POSProduct[];
      } catch (posError) {
        console.warn('Error getting dedicated POS products (possibly permission denied):', posError);
      }

      // Get inventory products marked for POS
      try {
        const invQ = query(
          collection(db, `users/${userId}/inventory`),
          where('sellInPOS', '==', true)
        );
        const invSnapshot = await getDocs(invQ);
        invProducts = invSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            userId,
            name: data.name,
            price: data.price,
            category: data.category || 'Inventory',
            barcode: data.barcode || '',
            sku: data.sku || '',
            description: data.description || '',
            image: data.imageUrl || (data.imageUrls && data.imageUrls[0]) || '',
            stock: data.quantity || 0,
            enabled: true,
            createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
            updatedAt: data.updatedAt ? new Date(data.updatedAt) : new Date(),
            isInventorySystem: true, // Tag to identify source if needed
          };
        }) as POSProduct[];
      } catch (invError) {
        console.warn('Error getting inventory products for POS (possibly permission denied):', invError);
      }

      return [...posProducts, ...invProducts];
    } catch (error: any) {
      console.error('Error getting POS products:', error);
      return [];
    }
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
  generateReceiptHTML(transaction: POSTransaction, companyName: string = 'Your Store'): string {
    const receiptDate = transaction.createdAt.toLocaleString();

    // Format items row
    const itemsHTML = transaction.items.map(item => {
      const itemTotal = item.subtotal.toFixed(2);
      const itemPrice = item.price.toFixed(2);

      return `
        <tr style="border-bottom: 1px dashed #ddd;">
          <td style="padding: 5px 0; vertical-align: top;">
            <div style="font-weight: bold;">${item.name}</div>
          </td>
          <td style="padding: 5px 0; text-align: center; vertical-align: top;">${item.quantity}</td>
          <td style="padding: 5px 0; text-align: right; vertical-align: top;">$${itemPrice}</td>
          <td style="padding: 5px 0; text-align: right; vertical-align: top;">$${itemTotal}</td>
        </tr>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: 'Courier New', monospace; width: 80mm; margin: 0 auto; padding: 10px; font-size: 12px; color: #000; }
            .header { text-align: center; margin-bottom: 10px; }
            .company-name { font-weight: bold; font-size: 16px; margin-bottom: 5px; }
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
        <body>
          <div class="header">
            <div class="company-name">${companyName}</div>
            <div>Receipt</div>
          </div>
          
          <div style="font-size: 11px;">
            <div>Date: ${receiptDate}</div>
            <div>Ref: ${transaction.transactionNumber}</div>
            ${transaction.customerName ? `<div>Customer: ${transaction.customerName}</div>` : ''}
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
            Thank you for your purchase!
          </div>
        </body>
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
    }
  }

  // Send email receipt
  async sendEmailReceipt(
    userId: string,
    transactionId: string,
    customerEmail: string,
    pngAttachment?: { content: string; filename: string }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const transaction = await this.getTransaction(userId, transactionId);
      if (!transaction) {
        return { success: false, error: 'Transaction not found' };
      }

      // Get user/store info
      const userDoc = await getDoc(doc(db, 'users', userId));
      const storeName = userDoc.data()?.companyName || userDoc.data()?.displayName || 'Your Store';
      const storeEmail = userDoc.data()?.email || process.env.SMTP_USER || 'noreply@blizflow.online';

      // Generate receipt HTML
      const receiptHTML = this.generateReceiptHTML(transaction, storeName);

      // Prepare attachments
      const attachments: Array<{ content: string; filename: string; type?: string; disposition?: string }> = [];
      if (pngAttachment) {
        // Ensure content is base64 string (not data URL)
        let content = pngAttachment.content;
        if (content.startsWith('data:')) {
          // Remove data URL prefix if present
          content = content.replace(/^data:[^;]+;base64,/, '');
        }

        attachments.push({
          content: content,
          filename: pngAttachment.filename,
          type: 'image/png',
          disposition: 'attachment',
        });
      }

      // Send email via API
      const response = await fetch('/api/email/send-automated', {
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
          subject: `Receipt #${transaction.transactionNumber} from ${storeName}`,
          html: receiptHTML,
          text: `Receipt #${transaction.transactionNumber}\n\nTotal: $${transaction.total.toFixed(2)}\nDate: ${transaction.createdAt.toLocaleDateString()}\n\nThank you for your purchase!`,
          attachments: attachments.length > 0 ? attachments : undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send email');
      }

      return { success: true };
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
