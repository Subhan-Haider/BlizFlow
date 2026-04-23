/**
 * Image compression utility to reduce file size before upload
 * Uses browser Canvas API for client-side compression
 */

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0
  maxSizeKB?: number; // Maximum file size in KB after compression
}

/**
 * Compress an image file using Canvas API
 * @param file - The image file to compress
 * @param options - Compression options
 * @returns Promise<File> - Compressed image file
 */
export async function compressImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const {
    maxWidth = 1920,
    maxHeight = 1920,
    quality = 0.85,
    maxSizeKB = 500, // Default 500KB max
  } = options;

  return new Promise((resolve, reject) => {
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

        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        // Draw and compress
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Convert to blob with quality compression
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }

            // If still too large, reduce quality further
            const sizeKB = blob.size / 1024;
            if (sizeKB > maxSizeKB && quality > 0.1) {
              // Recursively compress with lower quality
              const newQuality = Math.max(0.1, quality - 0.15);
              canvas.toBlob(
                (recompressedBlob) => {
                  if (!recompressedBlob) {
                    // Fallback: use the previous blob
                    const compressedFile = new File([blob], file.name, {
                      type: 'image/jpeg',
                      lastModified: Date.now(),
                    });
                    resolve(compressedFile);
                    return;
                  }
                  const compressedFile = new File([recompressedBlob], file.name, {
                    type: 'image/jpeg',
                    lastModified: Date.now(),
                  });
                  resolve(compressedFile);
                },
                'image/jpeg',
                newQuality
              );
            } else {
              // Size is acceptable
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            }
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      if (typeof e.target?.result === 'string') {
        img.src = e.target.result;
      } else {
        reject(new Error('Invalid file data'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Compress logo image (smaller dimensions)
 */
export async function compressLogo(file: File): Promise<File> {
  return compressImage(file, {
    maxWidth: 512,
    maxHeight: 512,
    quality: 0.9,
    maxSizeKB: 200, // 200KB max for logos
  });
}

/**
 * Compress background image (larger dimensions allowed)
 */
export async function compressBackground(file: File): Promise<File> {
  return compressImage(file, {
    maxWidth: 1920,
    maxHeight: 1920,
    quality: 0.85,
    maxSizeKB: 500, // 500KB max for backgrounds
  });
}

/**
 * Compress avatar/profile picture (optimized for profile photos)
 */
export async function compressAvatar(file: File): Promise<File> {
  return compressImage(file, {
    maxWidth: 800,
    maxHeight: 800,
    quality: 0.9,
    maxSizeKB: 300, // 300KB max for avatars (good balance between quality and size)
  });
}

