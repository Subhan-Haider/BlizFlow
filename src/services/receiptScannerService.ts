// Expense Receipt Scanner Service
import { collection, addDoc, getDocs, query, where, orderBy, deleteDoc, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/firebase';
import lootopsStorageService from './lootopsStorageService';

export interface ScannedReceipt {
  id?: string;
  userId: string;
  receiptUrl: string;
  thumbnailUrl?: string;
  extractedData: {
    vendor?: string;
    date?: string;
    total?: number;
    tax?: number;
    subtotal?: number;
    items?: Array<{
      description: string;
      quantity?: number;
      price?: number;
      total?: number;
    }>;
    paymentMethod?: string;
    receiptNumber?: string;
  };
  ocrText?: string;
  category?: string;
  tags?: string[];
  notes?: string;
  expenseId?: string; // Link to expense if created
  scannedAt: any;
  createdAt: any;
  updatedAt: any;
}

class ReceiptScannerService {
  /**
   * Scan receipt and extract expense data
   */
  async scanReceipt(
    userId: string,
    file: File,
    metadata?: {
      category?: string;
      tags?: string[];
      notes?: string;
    }
  ): Promise<{ success: boolean; receipt?: ScannedReceipt; error?: string }> {
    try {
      // Upload receipt image to Lootops Storage
      const result = await lootopsStorageService.uploadImage(file);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload receipt image');
      }

      const receiptUrl = result.url;

      // Generate thumbnail
      let thumbnailUrl: string | undefined = receiptUrl;

      // Extract data using OCR (basic implementation)
      // In production, integrate with OCR service (Google Vision API, Tesseract, etc.)
      let extractedData: ScannedReceipt['extractedData'] = {};
      let ocrText: string | undefined;

      // Basic extraction from filename (in production, use OCR)
      const filenameLower = file.name.toLowerCase();
      
      // Try to extract date from filename
      const dateMatch = filenameLower.match(/(\d{4}[-_]\d{2}[-_]\d{2})|(\d{2}[-_]\d{2}[-_]\d{4})/);
      if (dateMatch) {
        extractedData.date = dateMatch[0].replace(/_/g, '-');
      }

      // Try to extract amount from filename
      const amountMatch = filenameLower.match(/\$?(\d+\.?\d{0,2})/);
      if (amountMatch) {
        const potentialAmount = parseFloat(amountMatch[1]);
        // Ignore numbers that look like timestamps (larger than 10M)
        if (potentialAmount < 10000000) {
          extractedData.total = potentialAmount;
        }
      }

      // Create receipt record
      const receiptData: any = {
        userId,
        receiptUrl,
        thumbnailUrl: thumbnailUrl || null,
        extractedData: {
          vendor: extractedData.vendor || null,
          date: extractedData.date || null,
          total: extractedData.total || 0,
          tax: extractedData.tax || 0,
          subtotal: extractedData.subtotal || 0,
          items: extractedData.items || [],
          paymentMethod: extractedData.paymentMethod || null,
          receiptNumber: extractedData.receiptNumber || null,
        },
        ocrText: ocrText || '',
        category: metadata?.category || 'Other',
        tags: metadata?.tags || [],
        notes: metadata?.notes || null,
        scannedAt: Timestamp.now(),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, 'users', userId, 'scannedReceipts'), receiptData);

      return {
        success: true,
        receipt: {
          id: docRef.id,
          ...receiptData,
        },
      };
    } catch (error: any) {
      console.error('Error scanning receipt:', error);
      return {
        success: false,
        error: error.message || 'Failed to scan receipt',
      };
    }
  }

  /**
   * Create expense from scanned receipt
   */
  async createExpenseFromReceipt(
    userId: string,
    receiptId: string,
    expenseData: {
      description?: string;
      amount?: number;
      category?: string;
      date?: string;
      vendor?: string;
    }
  ): Promise<{ success: boolean; expenseId?: string; error?: string }> {
    try {
      // Get receipt data
      const receiptDoc = await getDocs(
        query(collection(db, 'users', userId, 'scannedReceipts'), where('__name__', '==', receiptId))
      );

      if (receiptDoc.empty) {
        return { success: false, error: 'Receipt not found' };
      }

      const receipt = receiptDoc.docs[0].data() as ScannedReceipt;

      // Create expense
      const expenseRef = await addDoc(collection(db, 'users', userId, 'expenses'), {
        description: expenseData.description || receipt.extractedData.vendor || 'Expense from receipt',
        amount: expenseData.amount || receipt.extractedData.total || 0,
        category: expenseData.category || receipt.category || 'Other',
        date: expenseData.date || receipt.extractedData.date || new Date().toISOString(),
        vendor: expenseData.vendor || receipt.extractedData.vendor,
        receiptUrl: receipt.receiptUrl,
        receiptId: receiptId,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      // Link receipt to expense
      await updateDoc(doc(db, 'users', userId, 'scannedReceipts', receiptId), {
        expenseId: expenseRef.id,
        updatedAt: Timestamp.now(),
      });

      return {
        success: true,
        expenseId: expenseRef.id,
      };
    } catch (error: any) {
      console.error('Error creating expense from receipt:', error);
      return {
        success: false,
        error: error.message || 'Failed to create expense',
      };
    }
  }

  /**
   * Get all scanned receipts
   */
  async getReceipts(
    userId: string,
    filters?: {
      category?: string;
      search?: string;
      hasExpense?: boolean;
    }
  ): Promise<ScannedReceipt[]> {
    try {
      let q = query(
        collection(db, 'users', userId, 'scannedReceipts'),
        orderBy('scannedAt', 'desc')
      );

      if (filters?.hasExpense !== undefined) {
        q = query(q, where('expenseId', filters.hasExpense ? '!=' : '==', null));
      }

      const snapshot = await getDocs(q);
      let receipts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as ScannedReceipt[];

      // Apply filters
      if (filters?.category) {
        receipts = receipts.filter(r => r.category === filters.category);
      }

      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        receipts = receipts.filter(r =>
          r.extractedData.vendor?.toLowerCase().includes(searchLower) ||
          r.ocrText?.toLowerCase().includes(searchLower) ||
          r.category?.toLowerCase().includes(searchLower)
        );
      }

      return receipts;
    } catch (error) {
      console.error('Error getting receipts:', error);
      return [];
    }
  }

  /**
   * Delete scanned receipt
   */
  async deleteReceipt(userId: string, receiptId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const receiptDoc = await getDocs(
        query(collection(db, 'users', userId, 'scannedReceipts'), where('__name__', '==', receiptId))
      );

      if (!receiptDoc.empty) {
        const receipt = receiptDoc.docs[0].data() as ScannedReceipt;

        // Delete file from storage
        if (receipt.receiptUrl) {
          try {
            const fileRef = ref(storage, receipt.receiptUrl);
            await deleteObject(fileRef);
          } catch (storageError) {
            console.warn('Error deleting receipt from storage:', storageError);
          }
        }
      }

      // Delete receipt record
      await deleteDoc(doc(db, 'users', userId, 'scannedReceipts', receiptId));

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting receipt:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete receipt',
      };
    }
  }
}

export default new ReceiptScannerService();

