/**
 * Lootops Storage Service
 * Unified storage solution for files, images, logos, and documents.
 * Powered by lootops.me storage API.
 */

const LOCAL_API_URL = '/api/storage/upload';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

class LootopsStorageService {
  /**
   * Upload a file to Lootops storage via internal API
   * @param file The file to upload (File object)
   * @returns Promise with success status and the publicly accessible URL
   */
  async uploadFile(file: File): Promise<UploadResult> {
    try {
      if (!file) {
        throw new Error('No file provided for upload');
      }

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(LOCAL_API_URL, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Upload failed with status ${response.status}`);
      }
      
      if (data && data.url) {
        return {
          success: true,
          url: data.url
        };
      }

      throw new Error('Invalid response from storage service');
    } catch (error: any) {
      console.error('[Lootops Storage Error]:', error);
      return {
        success: false,
        error: error.message || 'An unknown error occurred during upload'
      };
    }
  }

  /**
   * Alias for uploadFile, specifically for images
   */
  async uploadImage(file: File): Promise<UploadResult> {
    // We can add image-specific logic here if needed (e.g., resizing)
    return this.uploadFile(file);
  }

  /**
   * Upload multiple files
   */
  async uploadMultiple(files: FileList | File[]): Promise<UploadResult[]> {
    const fileList = Array.from(files);
    const uploadPromises = fileList.map(file => this.uploadFile(file));
    return Promise.all(uploadPromises);
  }
}

const lootopsStorageService = new LootopsStorageService();
export default lootopsStorageService;
