// Document Scanner Service
import { collection, addDoc, getDocs, query, where, orderBy, deleteDoc, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/firebase';
import lootopsStorageService from './lootopsStorageService';

export interface ScannedDocument {
  id?: string;
  userId: string;
  name: string;
  type: 'document' | 'receipt' | 'invoice' | 'contract' | 'other';
  fileUrl: string;
  thumbnailUrl?: string;
  ocrText?: string;
  extractedData?: {
    text?: string;
    date?: string;
    amount?: number;
    vendor?: string;
    items?: Array<{ description: string; amount: number }>;
  };
  category?: string;
  tags?: string[];
  notes?: string;
  scannedAt: any;
  createdAt: any;
  updatedAt: any;
}

class DocumentScannerService {
  /**
   * Scan and upload document
   */
  async scanDocument(
    userId: string,
    file: File,
    metadata: {
      name?: string;
      type?: ScannedDocument['type'];
      category?: string;
      tags?: string[];
      notes?: string;
    }
  ): Promise<{ success: boolean; document?: ScannedDocument; error?: string }> {
    try {
      // Upload file to Lootops Storage
      const result = await lootopsStorageService.uploadFile(file);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload document');
      }

      const fileUrl = result.url;

      // Generate thumbnail if image
      let thumbnailUrl: string | undefined;
      if (file.type.startsWith('image/')) {
        try {
          // Create thumbnail (in production, use image processing library)
          thumbnailUrl = fileUrl; // For now, use same URL
        } catch (error) {
          console.warn('Thumbnail generation failed:', error);
        }
      }

      // Extract text using OCR (basic implementation - in production use OCR service)
      let ocrText: string | undefined;
      let extractedData: ScannedDocument['extractedData'] | undefined;

      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        // In production, integrate with OCR service (Google Vision, Tesseract, etc.)
        // For now, we'll extract basic info from filename
        ocrText = metadata.name || file.name;
      }

      // Create document record
      const documentData: any = {
        userId,
        name: metadata.name || file.name,
        type: metadata.type || 'document',
        fileUrl,
        thumbnailUrl: thumbnailUrl || null,
        ocrText: ocrText || '',
        extractedData: extractedData || null,
        category: metadata.category || null,
        tags: metadata.tags || [],
        notes: metadata.notes || null,
        scannedAt: Timestamp.now(),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, 'users', userId, 'scannedDocuments'), documentData);

      return {
        success: true,
        document: {
          id: docRef.id,
          ...documentData,
        },
      };
    } catch (error: any) {
      console.error('Error scanning document:', error);
      return {
        success: false,
        error: error.message || 'Failed to scan document',
      };
    }
  }

  /**
   * Get all scanned documents for a user
   */
  async getDocuments(
    userId: string,
    filters?: {
      type?: ScannedDocument['type'];
      category?: string;
      search?: string;
    }
  ): Promise<ScannedDocument[]> {
    try {
      let q = query(
        collection(db, 'users', userId, 'scannedDocuments'),
        orderBy('scannedAt', 'desc')
      );

      if (filters?.type) {
        q = query(q, where('type', '==', filters.type));
      }

      const snapshot = await getDocs(q);
      let documents = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as ScannedDocument[];

      // Apply search filter
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        documents = documents.filter(doc =>
          doc.name.toLowerCase().includes(searchLower) ||
          doc.ocrText?.toLowerCase().includes(searchLower) ||
          doc.category?.toLowerCase().includes(searchLower)
        );
      }

      return documents;
    } catch (error) {
      console.error('Error getting documents:', error);
      return [];
    }
  }

  /**
   * Delete scanned document
   */
  async deleteDocument(userId: string, documentId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const docRef = doc(db, 'users', userId, 'scannedDocuments', documentId);
      const docSnap = await getDocs(query(collection(db, 'users', userId, 'scannedDocuments'), where('__name__', '==', documentId)));
      
      if (!docSnap.empty) {
        const documentData = docSnap.docs[0].data() as ScannedDocument;
        
        // Delete file from storage
        if (documentData.fileUrl) {
          try {
            const fileRef = ref(storage, documentData.fileUrl);
            await deleteObject(fileRef);
          } catch (storageError) {
            console.warn('Error deleting file from storage:', storageError);
          }
        }

        // Delete thumbnail if exists
        if (documentData.thumbnailUrl && documentData.thumbnailUrl !== documentData.fileUrl) {
          try {
            const thumbRef = ref(storage, documentData.thumbnailUrl);
            await deleteObject(thumbRef);
          } catch (storageError) {
            console.warn('Error deleting thumbnail:', storageError);
          }
        }
      }

      // Delete document record
      await deleteDoc(docRef);

      return { success: true };
    } catch (error: any) {
      console.error('Error deleting document:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete document',
      };
    }
  }

  /**
   * Update document metadata
   */
  async updateDocument(
    userId: string,
    documentId: string,
    updates: Partial<Pick<ScannedDocument, 'name' | 'category' | 'tags' | 'notes' | 'type'>>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const docRef = doc(db, 'users', userId, 'scannedDocuments', documentId);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: Timestamp.now(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error updating document:', error);
      return {
        success: false,
        error: error.message || 'Failed to update document',
      };
    }
  }
}

export default new DocumentScannerService();

