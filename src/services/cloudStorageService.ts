'use server';

// Cloud Storage Service - Google Drive, OneDrive, and other cloud integrations
// Converted to Next.js Server Actions using Firebase Admin SDK

import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

export interface CloudStorageProvider {
  id: string;
  name: 'aws-s3';
  displayName: string;
  icon: string;
  color: string;
  connected: boolean;
  lastSync?: Date;
  totalFiles?: number;
  totalSize?: number;
  settings: {
    autoBackup: boolean;
    backupFrequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
    retentionDays: number;
    compressBackups: boolean;
    encryptBackups: boolean;
    folders: {
      users: string;
      backups: string;
      logs: string;
      analytics: string;
    };
  };
}

export interface BackupJob {
  id: string;
  providerId: string;
  type: 'full' | 'incremental' | 'users' | 'ai' | 'backups';
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  startTime: Date;
  endTime?: Date;
  fileCount: number;
  totalSize: number;
  uploadedSize: number;
  errorMessage?: string;
  metadata: {
    userId?: string;
    description?: string;
    tags?: string[];
  };
}

export interface StorageFile {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  modifiedTime: Date;
  downloadUrl?: string;
  thumbnailUrl?: string;
  shared: boolean;
  backupId?: string;
}

const PROVIDERS_COLLECTION = 'cloud_storage_providers';
const BACKUPS_COLLECTION = 'backup_jobs';
const FILES_COLLECTION = 'storage_files';

/** Helper to handle null adminDb gracefully */
function getDb() {
  if (!adminDb) throw new Error('Firebase Admin DB is not initialized');
  return adminDb;
}

// Initialize a cloud storage provider
export async function connectProvider(provider: Omit<CloudStorageProvider, 'connected' | 'lastSync' | 'totalFiles' | 'totalSize'>): Promise<void> {
  const db = getDb();
  try {
    const providerData: CloudStorageProvider = {
      ...provider,
      connected: false,
      totalFiles: 0,
      totalSize: 0,
      lastSync: new Date()
    };

    await db.collection(PROVIDERS_COLLECTION).doc(provider.id).set({
      ...providerData,
      lastSync: Timestamp.fromDate(providerData.lastSync || new Date())
    });
  } catch (error) {
    console.error('Error connecting cloud storage provider:', error);
    throw new Error('Failed to connect provider');
  }
}

// Get all connected providers
export async function getConnectedProviders(): Promise<CloudStorageProvider[]> {
  const db = getDb();
  try {
    const snapshot = await db.collection(PROVIDERS_COLLECTION).get();
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        lastSync: data.lastSync ? data.lastSync.toDate() : undefined
      } as CloudStorageProvider;
    });
  } catch (error) {
    console.error('Error getting connected providers:', error);
    return [];
  }
}

// Update provider settings
export async function updateProviderSettings(providerId: string, settings: Partial<CloudStorageProvider['settings']>): Promise<void> {
  const db = getDb();
  try {
    await db.collection(PROVIDERS_COLLECTION).doc(providerId).update({
      settings: settings,
      updatedAt: FieldValue.serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating provider settings:', error);
    throw new Error('Failed to update provider settings');
  }
}

// Start a backup job
export async function startBackup(providerId: string, type: BackupJob['type'], metadata?: BackupJob['metadata']): Promise<string> {
  const db = getDb();
  try {
    const jobId = `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const job: Omit<BackupJob, 'id'> = {
      providerId,
      type,
      status: 'pending',
      progress: 0,
      startTime: new Date(),
      fileCount: 0,
      totalSize: 0,
      uploadedSize: 0,
      metadata: metadata || {}
    };

    await db.collection(BACKUPS_COLLECTION).doc(jobId).set({
      ...job,
      startTime: Timestamp.fromDate(job.startTime)
    });

    // We purposely don't await processBackup here so it runs in background
    processBackup(jobId).catch(console.error);

    return jobId;
  } catch (error) {
    console.error('Error starting backup:', error);
    throw new Error('Failed to start backup');
  }
}

// Get backup jobs
export async function getBackupJobs(limitCount: number = 50): Promise<BackupJob[]> {
  const db = getDb();
  try {
    const snapshot = await db.collection(BACKUPS_COLLECTION)
      .orderBy('startTime', 'desc')
      .limit(limitCount)
      .get();
      
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        startTime: data.startTime ? data.startTime.toDate() : new Date(),
        endTime: data.endTime ? data.endTime.toDate() : undefined
      } as BackupJob;
    });
  } catch (error) {
    console.error('Error getting backup jobs:', error);
    return [];
  }
}

// Get storage files
export async function getStorageFiles(providerId: string, folder?: string): Promise<StorageFile[]> {
  const db = getDb();
  try {
    let query: FirebaseFirestore.Query = db.collection(FILES_COLLECTION);

    if (providerId) {
      query = query.where('providerId', '==', providerId);
    }

    if (folder) {
      query = query.where('path', '>=', folder).where('path', '<', folder + '\uf8ff');
    }

    const snapshot = await query.get();
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        modifiedTime: data.modifiedTime ? data.modifiedTime.toDate() : new Date()
      } as StorageFile;
    });
  } catch (error) {
    console.error('Error getting storage files:', error);
    return [];
  }
}

// Upload file to cloud storage (Metadata Only for Server Action wrapper)
// Note: In a real app, file content upload via Server Actions requires form data.
export async function registerFileUpload(providerId: string, fileName: string, fileSize: number, mimeType: string, path: string, metadata?: any): Promise<string> {
  const db = getDb();
  try {
    const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const storageFile: Omit<StorageFile, 'id'> = {
      name: fileName,
      path,
      size: fileSize,
      mimeType,
      modifiedTime: new Date(),
      shared: false
    };

    await db.collection(FILES_COLLECTION).doc(fileId).set({
      ...storageFile,
      providerId,
      modifiedTime: Timestamp.fromDate(storageFile.modifiedTime),
      ...metadata
    });

    await updateProviderStats(providerId, 1, fileSize);

    return fileId;
  } catch (error) {
    console.error('Error registering file upload:', error);
    throw new Error('Failed to register file upload');
  }
}

// Delete file from cloud storage
export async function deleteFile(fileId: string): Promise<void> {
  const db = getDb();
  try {
    const fileDoc = await db.collection(FILES_COLLECTION).doc(fileId).get();
    
    if (fileDoc.exists) {
      const fileData = fileDoc.data();
      await db.collection(FILES_COLLECTION).doc(fileId).delete();
      
      if (fileData?.providerId && fileData?.size) {
        await updateProviderStats(fileData.providerId, -1, -fileData.size);
      }
    }
  } catch (error) {
    console.error('Error deleting file:', error);
    throw new Error('Failed to delete file');
  }
}

// Export all app data
export async function exportAllData(): Promise<any> {
  const db = getDb();
  try {
    const exportData: { timestamp: string; collections: Record<string, any[]> } = {
      timestamp: new Date().toISOString(),
      collections: {}
    };

    const collectionsToExport = [
      'users',
      'subscriptions',
      'invoices',
      'ai_training_sessions',
      'backup_jobs',
      'cloud_storage_providers',
      'ai_usage_stats'
    ];

    for (const collectionName of collectionsToExport) {
      try {
        const snapshot = await db.collection(collectionName).get();
        exportData.collections[collectionName] = snapshot.docs.map(doc => {
          const data = doc.data();
          // Extremely basic sanitization of Firestore Timestamps for JSON serialization
          const sanitizedData: any = {};
          for (const [key, val] of Object.entries(data)) {
            if (val && typeof val === 'object' && 'toDate' in val && typeof val.toDate === 'function') {
              sanitizedData[key] = val.toDate().toISOString();
            } else {
              sanitizedData[key] = val;
            }
          }
          return { id: doc.id, ...sanitizedData };
        });
      } catch (error) {
        console.warn(`Failed to export collection ${collectionName}:`, error);
        exportData.collections[collectionName] = [];
      }
    }

    return exportData;
  } catch (error) {
    console.error('Error exporting all data:', error);
    throw new Error('Failed to export data');
  }
}

// Import data from backup
export async function importData(importData: any): Promise<void> {
  const db = getDb();
  try {
    const batch = db.batch();
    let operationCount = 0;

    for (const [collectionName, documents] of Object.entries(importData.collections || {})) {
      for (const docData of (documents as any[])) {
        const { id, ...data } = docData;
        const docRef = db.collection(collectionName).doc(id);
        batch.set(docRef, data);
        operationCount++;

        // Firestore batches have a 500 operation limit
        if (operationCount >= 490) {
          await batch.commit();
          operationCount = 0;
        }
      }
    }

    if (operationCount > 0) {
      await batch.commit();
    }
  } catch (error) {
    console.error('Error importing data:', error);
    throw new Error('Failed to import data');
  }
}

// Private helper methods (Server Action only internals)
async function processBackup(jobId: string): Promise<void> {
  const db = getDb();
  try {
    const jobRef = db.collection(BACKUPS_COLLECTION).doc(jobId);
    
    await jobRef.update({
      status: 'running',
      progress: 10
    });

    const steps = [
      { progress: 25, description: 'Collecting user data' },
      { progress: 50, description: 'Collecting AI data' },
      { progress: 75, description: 'Collecting backup files' },
      { progress: 90, description: 'Uploading to cloud' }
    ];

    for (const step of steps) {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate work
      await jobRef.update({
        progress: step.progress,
        status: 'running'
      });
    }

    await jobRef.update({
      status: 'completed',
      progress: 100,
      endTime: FieldValue.serverTimestamp(),
      fileCount: 150,
      totalSize: 52428800, // 50MB
      uploadedSize: 52428800
    });

  } catch (error) {
    console.error('Error processing backup:', error);
    try {
      await db.collection(BACKUPS_COLLECTION).doc(jobId).update({
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      });
    } catch (e) {
      // Ignore double fault
    }
  }
}

async function updateProviderStats(providerId: string, fileCount: number, sizeChange: number): Promise<void> {
  const db = getDb();
  try {
    const providerRef = db.collection(PROVIDERS_COLLECTION).doc(providerId);
    await providerRef.update({
      totalFiles: FieldValue.increment(fileCount),
      totalSize: FieldValue.increment(sizeChange),
      lastSync: FieldValue.serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating provider stats:', error);
  }
}
