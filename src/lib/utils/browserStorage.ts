/**
 * Browser Storage Utility
 * Stores files as base64 data URLs in IndexedDB when cloud storage isn't available.
 * Falls back to localStorage for small files if IndexedDB isn't available.
 */

const DB_NAME = 'blizflow_files';
const STORE_NAME = 'uploads';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
            const db = (e.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'key' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Save a file to IndexedDB as a base64 data URL.
 * Returns the data URL (usable as an img src immediately).
 */
export async function saveFileToBrowser(
    file: File,
    key?: string
): Promise<{ success: boolean; url?: string; key?: string; error?: string }> {
    try {
        const fileKey = key || `blizflow_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

        // Convert file to base64 data URL
        const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });

        // Store in IndexedDB
        const db = await openDB();
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put({
                key: fileKey,
                dataUrl,
                fileName: file.name,
                fileType: file.type,
                size: file.size,
                savedAt: new Date().toISOString(),
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });

        console.log(`[BrowserStorage] Saved "${file.name}" to IndexedDB with key: ${fileKey}`);
        return { success: true, url: dataUrl, key: fileKey };
    } catch (error: any) {
        console.warn('[BrowserStorage] IndexedDB failed, trying localStorage:', error.message);

        // Fallback: try localStorage for small files
        try {
            const fileKey = key || `blizflow_${Date.now()}_${file.name}`;
            const dataUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsDataURL(file);
            });

            localStorage.setItem(fileKey, dataUrl);
            return { success: true, url: dataUrl, key: fileKey };
        } catch (lsError: any) {
            return {
                success: false,
                error: `Browser storage unavailable: ${lsError.message}. File is too large or storage is full.`,
            };
        }
    }
}

/**
 * Retrieve a file data URL from browser storage by key.
 */
export async function getFileFromBrowser(key: string): Promise<string | null> {
    try {
        const db = await openDB();
        const result = await new Promise<any>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const req = tx.objectStore(STORE_NAME).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        return result?.dataUrl ?? null;
    } catch {
        // Try localStorage fallback
        return localStorage.getItem(key);
    }
}

/**
 * List all files stored in browser storage.
 */
export async function listBrowserFiles(): Promise<Array<{ key: string; fileName: string; size: number; savedAt: string }>> {
    try {
        const db = await openDB();
        const all = await new Promise<any[]>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const req = tx.objectStore(STORE_NAME).getAll();
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        return all.map(({ key, fileName, size, savedAt }) => ({ key, fileName, size, savedAt }));
    } catch {
        return [];
    }
}

/**
 * Delete a file from browser storage by key.
 */
export async function deleteFileFromBrowser(key: string): Promise<void> {
    try {
        const db = await openDB();
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).delete(key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch {
        localStorage.removeItem(key);
    }
}
