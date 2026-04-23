/**
 * Image Upload Utility
 *
 * Priority order:
 *  1. Admin Google Drive — if a super-admin has connected Google Drive, all uploads go there.
 *  2. Firebase Storage  — if admin Drive isn't connected or fails, use Firebase Storage (Shared).
 *  3. Browser Storage   — last resort, save the file locally in IndexedDB (local only).
 */

import { optimizeImage, formatFileSize, type ImageOptimizationOptions } from './imageOptimizer';
import { saveFileToBrowser } from './browserStorage';
import { toast } from 'sonner';

export interface ImageUploadOptions {
  path: string;
  fileName?: string;
  optimization?: ImageOptimizationOptions;
  showProgress?: boolean;
  onProgress?: (progress: number) => void;
}

export interface ImageUploadResult {
  success: boolean;
  url?: string;
  storageProvider?: 'google-drive' | 'firebase' | 'browser' | 'lootops';
  error?: string;
  originalSize?: string;
  optimizedSize?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Find the first super-admin UID in Firestore. Cached after first call. */
let _cachedAdminUid: string | null | undefined = undefined; // undefined = not yet fetched

async function getAdminUid(): Promise<string | null> {
  if (_cachedAdminUid !== undefined) return _cachedAdminUid;

  try {
    const { auth } = await import('@/firebase');
    const currentUser = auth.currentUser;
    
    // We use the current user as the "admin" for their own uploads. 
    // This resolves permission issues where one user tries to check another user's Drive settings.
    _cachedAdminUid = currentUser?.uid || null;
  } catch (error) {
    _cachedAdminUid = null;
  }

  return _cachedAdminUid || null;
}

/** Load the admin's saved Google Drive tokens from Firestore. */
async function getAdminDriveTokens(): Promise<{ accessToken: string; refreshToken: string } | null> {
  const adminUid = await getAdminUid();
  if (!adminUid) return null;

  try {
    const { doc, getDoc } = await import('firebase/firestore');
    const { db } = await import('@/firebase');

    // Each user (admin/owner) checks their own Google Drive settings.
    // This respects security rules and allows individual connections.
    const snap = await getDoc(doc(db, 'users', adminUid, 'settings', 'googleDrive'));
    if (!snap.exists()) return null;

    const data = snap.data();
    if (data?.accessToken && data?.refreshToken) {
      return { accessToken: data.accessToken, refreshToken: data.refreshToken };
    }
    return null;
  } catch (error) {
    // If we get a permission error here, it means the user isn't logged in correctly 
    // or doesn't have a settings doc. We just skip Google Drive.
    return null;
  }
}

/** Upload a file to admin's Google Drive using their stored OAuth tokens. */
async function uploadToAdminDrive(
  file: File,
  fileName: string,
  folderPath: string,
  onProgress?: (p: number) => void
): Promise<ImageUploadResult> {
  try {
    const googleDriveService = (await import('@/services/googleDriveService')).default;
    const tokens = await getAdminDriveTokens();
    if (!tokens) {
      return { success: false, error: 'Admin Google Drive not connected' };
    }

    // Initialize service with admin tokens
    await googleDriveService.initialize(tokens.accessToken, tokens.refreshToken);

    const result = await googleDriveService.uploadImage(file, fileName, folderPath, onProgress);

    if (result.success && result.webViewLink) {
      return {
        success: true,
        url: result.webViewLink,
        storageProvider: 'google-drive',
      };
    }

    return { success: false, error: result.error || 'Upload to Google Drive failed' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Google Drive upload failed' };
  }
}
async function uploadToLootopsStorage(
  file: File,
  fileName: string,
  path: string,
  onProgress?: (p: number) => void
): Promise<ImageUploadResult> {
  try {
    const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
    
    // Lootops doesn't support progress events natively yet in our wrapper, 
    // so we simulate progress or just call it directly.
    if (onProgress) {
      onProgress(50);
    }
    
    const result = await lootopsStorageService.uploadImage(file);
    
    if (result.success && result.url) {
      if (onProgress) {
        onProgress(100);
      }
      return {
        success: true,
        url: result.url,
        storageProvider: 'lootops',
      };
    }

    return { success: false, error: result.error || 'Lootops upload failed' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Lootops Storage upload failed' };
  }
}

/** Upload to Firebase Storage */
async function uploadToFirebase(
  file: File,
  fileName: string,
  path: string,
  onProgress?: (p: number) => void
): Promise<ImageUploadResult> {
  try {
    const { ref, uploadBytesResumable, getDownloadURL } = await import('firebase/storage');
    const { storage } = await import('@/firebase');

    const storageRef = ref(storage, `${path}${fileName}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          if (onProgress) {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress(progress);
          }
        },
        (error) => {
          resolve({ success: false, error: error.message });
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({
            success: true,
            url: downloadURL,
            storageProvider: 'firebase',
          });
        }
      );
    });
  } catch (error: any) {
    return { success: false, error: error.message || 'Firebase upload failed' };
  }
}

// ── Main export ────────────────────────────────────────────────────────────────

/**
 * Upload an image:
 *  - If admin has Google Drive connected → upload to admin's Drive
 *  - Otherwise → save to browser IndexedDB (base64 data URL)
 */
export async function uploadImage(
  file: File,
  options: ImageUploadOptions
): Promise<ImageUploadResult> {
  const {
    path,
    fileName,
    optimization = { maxWidth: 1920, maxHeight: 1920, quality: 0.85, maxSizeKB: 500 },
    showProgress = true,
    onProgress,
  } = options;

  try {
    // 1. Validate file type
    if (!file.type.startsWith('image/')) {
      return { success: false, error: 'Please select an image file' };
    }

    // 2. Validate file size (max 10 MB before optimisation)
    if (file.size > 10 * 1024 * 1024) {
      return { success: false, error: 'Image size must be less than 10 MB' };
    }

    const originalSize = formatFileSize(file.size);

    // 3. Optimise if > 1 MB
    let fileToUpload = file;
    let optimizedSize: string | undefined;

    if (file.size > 1024 * 1024) {
      if (showProgress) toast.info('Optimizing image...', { duration: 2000 });
      try {
        fileToUpload = await optimizeImage(file, optimization);
        optimizedSize = formatFileSize(fileToUpload.size);
      } catch {
        // Continue with original file
      }
    }

    // 4. Generate file name
    const timestamp = Date.now();
    const finalFileName = fileName || `${timestamp}_${file.name}`;

    // 5. Check admin Google Drive
    const adminTokens = await getAdminDriveTokens();
    const adminDriveAvailable = !!adminTokens;

    if (adminDriveAvailable) {
      // ── Path A: Admin Google Drive ──
      if (showProgress) toast.info('Uploading to Google Drive...', { duration: 3000 });

      const folderPath = `BlizFlow/${path.replace(/^\/|\/$/g, '').replace(/users\/[^/]+\//, '')}`;
      const driveResult = await uploadToAdminDrive(fileToUpload, finalFileName, folderPath, onProgress);

      if (driveResult.success) {
        if (showProgress) toast.success('Uploaded to Google Drive!', { duration: 2000 });
        return { ...driveResult, originalSize, optimizedSize: optimizedSize || originalSize };
      }

      // Drive upload failed — warn and fall through to Firebase
      console.warn('[ImageUpload] Admin Drive upload failed, falling back to Firebase Storage:', driveResult.error);
      if (showProgress) toast.warning('Google Drive upload failed — trying Firebase Storage...');
    }

    // ── Path B: Lootops Storage (Primary Shared) ──
    if (showProgress) toast.info('Uploading to Cloud Storage...', { duration: 2000 });

    const sharedResult = await uploadToLootopsStorage(fileToUpload, finalFileName, path, onProgress);

    if (sharedResult.success) {
      if (showProgress) {
        toast.success(adminDriveAvailable ? 'Successfully uploaded to Cloud Storage (as backup)' : 'File uploaded successfully', { duration: 2000 });
      }
      return { ...sharedResult, originalSize, optimizedSize: optimizedSize || originalSize };
    }

    // Shared storage failed — fallback to Firebase Storage (Project Native)
    console.warn('[ImageUpload] Shared Storage upload failed, falling back to Firebase:', sharedResult.error);
    if (showProgress) toast.warning('Primary storage failed — trying secondary cloud fallback...');

    const firebaseResult = await uploadToFirebase(fileToUpload, finalFileName, path, onProgress);
    if (firebaseResult.success) {
      if (showProgress) toast.success('File uploaded to backup Cloud storage', { duration: 2000 });
      return { ...firebaseResult, originalSize, optimizedSize: optimizedSize || originalSize };
    }

    // Both Cloud providers failed — fallback to local browser storage
    console.warn('[ImageUpload] Both Cloud providers failed, falling back to browser storage:', firebaseResult.error);
    if (showProgress) toast.warning('All Cloud providers failed — saving locally to browser');

    // ── Path C: Browser storage (IndexedDB) ──
    if (showProgress) toast.info('Saving to browser storage...', { duration: 2000 });

    const browserResult = await saveFileToBrowser(fileToUpload, `${path}${finalFileName}`);

    if (browserResult.success && browserResult.url) {
      return {
        success: true,
        url: browserResult.url,
        storageProvider: 'browser',
        originalSize,
        optimizedSize: optimizedSize || originalSize,
      };
    }

    return {
      success: false,
      error: browserResult.error || 'Failed to save file after all attempts',
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to upload image' };
  }
}
