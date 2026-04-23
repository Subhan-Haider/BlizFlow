// Image Optimization Utility
// Compresses and resizes images before upload to reduce upload time

export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0
  maxSizeKB?: number; // Maximum file size in KB
  aggressiveCompression?: boolean; // Use more aggressive compression
}

/**
 * Optimize image before upload
 * Compresses and resizes image to reduce upload time
 * Uses aggressive compression by default for faster uploads
 */
export async function optimizeImage(
  file: File,
  options: ImageOptimizationOptions = {}
): Promise<File> {
  const {
    maxWidth = 1200, // Reduced from 1920 for faster uploads
    maxHeight = 1200, // Reduced from 1920 for faster uploads
    quality = 0.7, // Reduced from 0.85 for more compression
    maxSizeKB = 300, // Reduced from 500KB for faster uploads
    aggressiveCompression = true, // Enable aggressive compression by default
  } = options;

  return new Promise((resolve, reject) => {
    // If file is already small enough, still optimize if aggressive mode is on
    if (!aggressiveCompression && file.size <= maxSizeKB * 1024) {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = width * ratio;
          height = height * ratio;
        }
        
        // Create canvas and compress
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }
        
        // Draw image with better quality
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to blob with compression
        // Use JPEG for better compression (smaller file size)
        const outputType = aggressiveCompression ? 'image/jpeg' : (file.type || 'image/jpeg');
        const initialQuality = aggressiveCompression ? Math.min(quality, 0.7) : quality;
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }
            
            // Progressive compression - keep reducing quality until target size is met
            const compressRecursively = (currentBlob: Blob, currentQuality: number, attempts: number = 0): void => {
              if (currentBlob.size <= maxSizeKB * 1024 || attempts >= 3) {
                const optimizedFile = new File(
                  [currentBlob],
                  file.name.replace(/\.[^/.]+$/, '.jpg'), // Change extension to .jpg for JPEG
                  { type: outputType }
                );
                resolve(optimizedFile);
                return;
              }
              
              // Reduce quality more aggressively
              const newQuality = Math.max(0.3, currentQuality * 0.7);
              
              canvas.toBlob(
                (smallerBlob) => {
                  if (!smallerBlob) {
                    // If compression fails, use current blob
                    const optimizedFile = new File(
                      [currentBlob],
                      file.name.replace(/\.[^/.]+$/, '.jpg'),
                      { type: outputType }
                    );
                    resolve(optimizedFile);
                    return;
                  }
                  
                  // Continue compressing if still too large
                  compressRecursively(smallerBlob, newQuality, attempts + 1);
                },
                outputType,
                newQuality
              );
            };
            
            compressRecursively(blob, initialQuality);
          },
          outputType,
          initialQuality
        );
      };
      
      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };
      
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
}

/**
 * Get image dimensions
 */
export function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      
      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };
      
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

