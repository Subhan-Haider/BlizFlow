import DOMAIN_CONFIG from '@/config/domain';

class GoogleDriveService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  /**
   * Initialize Google Drive with OAuth2
   */
  async initialize(accessToken: string, refreshToken?: string): Promise<boolean> {
    try {
      this.accessToken = accessToken;
      this.refreshToken = refreshToken || null;
      return true;
    } catch (error) {
      console.error('Error initializing Google Drive:', error);
      return false;
    }
  }

  /**
   * Get OAuth2 authorization URL
   */
  getAuthUrl(): string {
    // Use environment variable or fallback to the configured Web Client ID
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      '395808219706-r2l4fftr1h2otii7hstfj9tsci9cup7t.apps.googleusercontent.com';
    // Use environment variable for redirect URI or construct from current origin
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
    const redirectUri = `${baseUrl}/backup/google-drive/callback`;

    // Log the redirect URI for debugging (only in development)
    if (process.env.NODE_ENV === 'development') {
      console.log('🔗 Google Drive OAuth Redirect URI:', redirectUri);
      console.log('💡 Make sure this exact URI is added in Google Cloud Console:');
      console.log('   1. Go to: https://console.cloud.google.com/apis/credentials');
      console.log('   2. Edit OAuth 2.0 Client ID:', clientId);
      console.log('   3. Add this URI under "Authorized redirect URIs":', redirectUri);
    }

    // Request broader scopes to access user's Google Drive
    const scopes = [
      'https://www.googleapis.com/auth/drive.file', // Create and manage files
      'https://www.googleapis.com/auth/drive', // Full access to Google Drive (for user's own account)
    ].join(' ');

    return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scopes)}&access_type=offline&prompt=consent`;
  }

  /**
   * Exchange authorization code for tokens (using server-side API route)
   */
  async exchangeCodeForTokens(code: string, userId?: string): Promise<{ accessToken: string; refreshToken: string } | null> {
    try {
      // Use same baseUrl logic as getAuthUrl for consistency
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL;
      const redirectUri = `${baseUrl}/backup/google-drive/callback`;

      // Use server-side API route for secure token exchange
      const response = await fetch('/api/google-drive/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          redirectUri,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Token exchange error:', data);
        throw new Error(data.details || data.error || 'Failed to exchange authorization code');
      }

      if (data.success && data.accessToken && data.refreshToken) {
        this.accessToken = data.accessToken;
        this.refreshToken = data.refreshToken;

        // Save tokens to Firestore (per user)
        await this.saveTokens(data.accessToken, data.refreshToken, userId);

        return {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
      }

      return null;
    } catch (error: any) {
      console.error('Error exchanging code for tokens:', error);
      throw error; // Re-throw to show error message to user
    }
  }

  /**
   * Save tokens to Firestore (per user)
   */
  private async saveTokens(accessToken: string, refreshToken: string, userId?: string): Promise<void> {
    try {
      const { doc, setDoc } = await import('firebase/firestore');
      const { db, auth } = await import('@/firebase');

      const uid = userId || auth.currentUser?.uid;
      if (!uid) {
        throw new Error('User not authenticated');
      }

      await setDoc(doc(db, 'users', uid, 'settings', 'googleDrive'), {
        accessToken,
        refreshToken,
        connectedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error saving tokens:', error);
    }
  }

  /**
   * Refresh Google Drive access token
   */
  async refreshAccessToken(userId?: string): Promise<string | null> {
    try {
      if (!this.refreshToken) {
        const tokens = await this.getSavedTokens(userId);
        if (tokens?.refreshToken) {
          this.refreshToken = tokens.refreshToken;
        }
      }

      if (!this.refreshToken) {
        console.warn('[GoogleDrive] Cannot refresh token: No refresh token available');
        return null;
      }

      const response = await fetch('/api/google-drive/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.accessToken) {
          this.accessToken = data.accessToken;
          if (data.refreshToken) {
            this.refreshToken = data.refreshToken;
          }
          await this.saveTokens(data.accessToken, this.refreshToken || '', userId);
          return data.accessToken;
        }
      }

      // Refresh failed — parse what we can for a useful warning
      let reason = `HTTP ${response.status}`;
      try {
        const errData = await response.json();
        if (errData?.error_description) reason += ` — ${errData.error_description}`;
        else if (errData?.error) reason += ` — ${errData.error}`;
      } catch { /* response body empty or not JSON */ }

      console.warn(
        `[GoogleDrive] Token refresh failed (${reason}). ` +
        'The stored OAuth token may be expired or revoked. ' +
        'Re-connect Google Drive in Admin Panel > Integrations > Google Drive to restore access. ' +
        'Uploads will fall back to Firebase Storage in the meantime.'
      );

      // Clear stale tokens so we don't keep retrying on every upload
      this.accessToken = null;
      this.refreshToken = null;

      return null;
    } catch (error) {
      console.warn('[GoogleDrive] Error during token refresh:', error);
      return null;
    }
  }

  /**
   * Helper to call Google Drive API with automatic token refresh
   */
  private async callDriveAPI(url: string, options: RequestInit = {}, userId?: string): Promise<Response> {
    if (!this.accessToken) {
      const tokens = await this.getSavedTokens(userId);
      if (tokens) {
        this.accessToken = tokens.accessToken;
        this.refreshToken = tokens.refreshToken;
      }
    }

    if (!this.accessToken) {
      throw new Error('Not connected to Google Drive');
    }

    const makeRequest = (token: string) => {
      const headers = new Headers(options.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      return fetch(url, { ...options, headers });
    };

    let response = await makeRequest(this.accessToken);

    // If unauthorized, try to refresh token once
    if (response.status === 401 && this.refreshToken) {
      console.log('⚠️ Google Drive token expired, attempting refresh...');
      const newToken = await this.refreshAccessToken(userId);
      if (newToken) {
        response = await makeRequest(newToken);
      }
    }

    return response;
  }

  /**
   * Get saved tokens from Firestore (per user)
   */
  async getSavedTokens(userId?: string): Promise<{ accessToken: string; refreshToken: string } | null> {
    try {
      const { doc, getDoc } = await import('firebase/firestore');
      const { db, auth } = await import('@/firebase');

      const uid = userId || auth.currentUser?.uid;
      if (!uid) {
        return null;
      }

      const tokensDoc = await getDoc(doc(db, 'users', uid, 'settings', 'googleDrive'));

      if (tokensDoc.exists()) {
        const data = tokensDoc.data();
        return {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting saved tokens:', error);
      return null;
    }
  }

  /**
   * Check if Google Drive is connected
   */
  async isConnected(): Promise<boolean> {
    try {
      const tokens = await this.getSavedTokens();
      if (!tokens) return false;

      await this.initialize(tokens.accessToken, tokens.refreshToken);
      if (!this.accessToken) return false;

      // Test connection by getting user info
      const response = await this.callDriveAPI('https://www.googleapis.com/drive/v3/about?fields=user');

      if (response.ok) {
        const data = await response.json();
        return !!data.user;
      }

      // Non-OK means token expired / revoked — treat as disconnected, not an error
      return false;
    } catch {
      // Silently return false — token may be expired/revoked
      return false;
    }
  }

  /**
   * Get Google Drive storage info
   */
  async getStorageInfo(): Promise<{ used: number; total: number; percentage: number } | null> {
    try {
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) return null;

      const response = await this.callDriveAPI('https://www.googleapis.com/drive/v3/about?fields=storageQuota');

      if (!response.ok) return null;

      const data = await response.json();
      const quota = data.storageQuota;
      if (!quota) return null;

      const used = parseInt(quota.usage || '0', 10);
      const total = parseInt(quota.limit || '0', 10);
      const percentage = total > 0 ? (used / total) * 100 : 0;

      return { used, total, percentage };
    } catch (error) {
      console.error('Error getting storage info:', error);
      return null;
    }
  }

  /**
   * Create a backup file in Google Drive
   */
  async createBackup(data: any, fileName: string): Promise<string | null> {
    try {
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) {
        throw new Error('Google Drive not initialized');
      }

      const jsonData = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonData], { type: 'application/json' });

      // Create file metadata
      const metadata = {
        name: fileName,
        mimeType: 'application/json',
      };

      // Create form data
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', blob);

      const response = await this.callDriveAPI('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: {
          // Authorization will be added by callDriveAPI
        },
        body: form,
      });

      if (!response.ok) {
        throw new Error('Failed to create backup file');
      }

      const fileData = await response.json();
      return fileData.id || null;
    } catch (error) {
      console.error('Error creating backup:', error);
      return null;
    }
  }

  /**
   * List backup files
   */
  async listBackups(): Promise<Array<{ id: string; name: string; createdTime: string; size: number }>> {
    try {
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) return [];

      const query = encodeURIComponent("mimeType='application/json' and name contains 'backup'");
      const response = await this.callDriveAPI(
        `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,createdTime,size)&orderBy=createdTime desc&pageSize=50`
      );

      if (!response.ok) return [];

      const data = await response.json();
      return (data.files || []).map((file: any) => ({
        id: file.id || '',
        name: file.name || '',
        createdTime: file.createdTime || '',
        size: parseInt(file.size || '0', 10),
      }));
    } catch (error) {
      console.error('Error listing backups:', error);
      return [];
    }
  }

  /**
   * Download a backup file
   */
  async downloadBackup(fileId: string): Promise<any | null> {
    try {
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) return null;

      const response = await this.callDriveAPI(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`);

      if (!response.ok) return null;

      return await response.json();
    } catch (error) {
      console.error('Error downloading backup:', error);
      return null;
    }
  }

  /**
   * Delete a backup file
   */
  async deleteBackup(fileId: string): Promise<boolean> {
    try {
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) return false;

      const response = await this.callDriveAPI(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
        method: 'DELETE'
      });

      return response.ok;
    } catch (error) {
      console.error('Error deleting backup:', error);
      return false;
    }
  }

  /**
   * Upload image file to Google Drive
   */
  async uploadImage(
    file: File | Blob,
    fileName: string,
    folderPath: string = 'BlizFlow/Images',
    onProgress?: (progress: number) => void
  ): Promise<{ success: boolean; fileId?: string; webViewLink?: string; error?: string }> {
    try {
      // Ensure we have access token
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) {
        return {
          success: false,
          error: 'Google Drive not connected. Please connect your Google Drive account.',
        };
      }

      // Create folder structure if it doesn't exist
      const folderId = await this.ensureFolderExists(folderPath);

      // Create file metadata
      const metadata = {
        name: fileName,
        parents: folderId ? [folderId] : undefined,
      };

      // Create form data for multipart upload
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      // Upload file with progress tracking
      const xhr = new XMLHttpRequest();

      return new Promise((resolve) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable && onProgress) {
            const progress = (e.loaded / e.total) * 100;
            onProgress(progress);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            try {
              const fileData = JSON.parse(xhr.responseText);
              resolve({
                success: true,
                fileId: fileData.id,
                webViewLink: fileData.webViewLink,
              });
            } catch (error) {
              resolve({
                success: false,
                error: 'Failed to parse upload response',
              });
            }
          } else {
            let errorMessage = 'Failed to upload image to Google Drive';
            try {
              const errorData = JSON.parse(xhr.responseText);
              errorMessage = errorData.error?.message || errorMessage;
            } catch {
              // Use default error message
            }
            resolve({
              success: false,
              error: errorMessage,
            });
          }
        });

        xhr.addEventListener('error', () => {
          resolve({
            success: false,
            error: 'Network error while uploading to Google Drive',
          });
        });

        xhr.open('POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink');
        xhr.setRequestHeader('Authorization', `Bearer ${this.accessToken}`);
        xhr.send(form);
      });
    } catch (error: any) {
      console.error('Error uploading image to Google Drive:', error);
      return {
        success: false,
        error: error.message || 'Failed to upload image to Google Drive',
      };
    }
  }

  /**
   * Ensure folder exists, create if it doesn't
   */
  private async ensureFolderExists(folderPath: string): Promise<string | null> {
    try {
      if (!this.accessToken) return null;

      const folders = folderPath.split('/').filter(Boolean);
      let parentId: string | null = null;

      for (const folderName of folders) {
        // Check if folder exists
        const query: string = `name='${folderName}' and mimeType='application/vnd.google-apps.folder'${parentId ? ` and '${parentId}' in parents` : ' and parents in root'}`;
        const response = await fetch(
          `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`,
          {
            headers: {
              Authorization: `Bearer ${this.accessToken}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.files && data.files.length > 0) {
            parentId = data.files[0].id;
            continue;
          }
        }

        // Create folder if it doesn't exist
        const folderMetadata = {
          name: folderName,
          mimeType: 'application/vnd.google-apps.folder',
          parents: parentId ? [parentId] : undefined,
        };

        const createResponse = await fetch('https://www.googleapis.com/drive/v3/files', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(folderMetadata),
        });

        if (createResponse.ok) {
          const folderData = await createResponse.json();
          parentId = folderData.id;
        } else {
          console.warn(`Failed to create folder: ${folderName}`);
          return null;
        }
      }

      return parentId;
    } catch (error) {
      console.error('Error ensuring folder exists:', error);
      return null;
    }
  }

  /**
   * Upload any file to Google Drive (generic upload)
   */
  async uploadFile(
    file: File | Blob,
    fileName: string,
    folderPath: string = 'BlizFlow/Files',
    mimeType?: string,
    onProgress?: (progress: number) => void
  ): Promise<{ success: boolean; fileId?: string; webViewLink?: string; error?: string }> {
    try {
      // Ensure we have access token
      if (!this.accessToken) {
        const tokens = await this.getSavedTokens();
        if (tokens) {
          await this.initialize(tokens.accessToken, tokens.refreshToken);
        }
      }

      if (!this.accessToken) {
        return {
          success: false,
          error: 'Google Drive not connected. Please connect your Google Drive account.',
        };
      }

      // Create folder structure if it doesn't exist
      const folderId = await this.ensureFolderExists(folderPath);

      // Create file metadata
      const metadata: any = {
        name: fileName,
        parents: folderId ? [folderId] : undefined,
      };

      if (mimeType) {
        metadata.mimeType = mimeType;
      }

      // Create form data for multipart upload
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      // Upload file with progress tracking
      const xhr = new XMLHttpRequest();

      return new Promise((resolve) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable && onProgress) {
            const progress = (e.loaded / e.total) * 100;
            onProgress(progress);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            try {
              const fileData = JSON.parse(xhr.responseText);
              resolve({
                success: true,
                fileId: fileData.id,
                webViewLink: fileData.webViewLink,
              });
            } catch (error) {
              resolve({
                success: false,
                error: 'Failed to parse upload response',
              });
            }
          } else {
            let errorMessage = 'Failed to upload file to Google Drive';
            try {
              const errorData = JSON.parse(xhr.responseText);
              errorMessage = errorData.error?.message || errorMessage;
            } catch {
              // Use default error message
            }
            resolve({
              success: false,
              error: errorMessage,
            });
          }
        });

        xhr.addEventListener('error', () => {
          resolve({
            success: false,
            error: 'Network error while uploading to Google Drive',
          });
        });

        xhr.open('POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink');
        xhr.setRequestHeader('Authorization', `Bearer ${this.accessToken}`);
        xhr.send(form);
      });
    } catch (error: any) {
      console.error('Error uploading file to Google Drive:', error);
      return {
        success: false,
        error: error.message || 'Failed to upload file to Google Drive',
      };
    }
  }

  /**
   * Disconnect Google Drive
   */
  async disconnect(userId?: string): Promise<boolean> {
    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      const { db, auth } = await import('@/firebase');

      const uid = userId || auth.currentUser?.uid;
      if (!uid) {
        return false;
      }

      await deleteDoc(doc(db, 'users', uid, 'settings', 'googleDrive'));

      this.accessToken = null;
      this.refreshToken = null;

      return true;
    } catch (error) {
      console.error('Error disconnecting:', error);
      return false;
    }
  }
}

export default new GoogleDriveService();

