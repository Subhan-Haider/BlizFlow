import { doc, getDoc, setDoc, updateDoc, collection, addDoc, query, where, getDocs, deleteDoc, deleteField } from 'firebase/firestore';
import { db } from '@/firebase';

export type SharePermission = 'view' | 'edit';
export type ShareType = 'document' | 'project';

export interface ShareSettings {
  enabled: boolean;
  permission: SharePermission;
  shareableLink?: string;
  linkExpiresAt?: string;
  passwordProtected?: boolean;
  password?: string;
  allowDownload?: boolean;
  maxViews?: number; // Maximum number of times document can be viewed
  blockScreenshots?: boolean; // Enable/disable screenshot blocking
  sharedWith?: SharedUser[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SharedUser {
  userId: string;
  email: string;
  name?: string;
  permission: SharePermission;
  sharedAt: string;
  sharedBy: string;
}

export interface ShareLink {
  id: string;
  token: string;
  resourceType: ShareType;
  resourceId: string;
  ownerId: string;
  permission: SharePermission;
  expiresAt?: string;
  passwordProtected: boolean;
  password?: string;
  allowDownload?: boolean;
  maxViews?: number; // Maximum number of times document can be viewed
  blockScreenshots?: boolean; // Enable/disable screenshot blocking
  accessCount: number;
  createdAt: string;
}

class SharingService {
  /**
   * Generate a unique share token
   */
  private generateShareToken(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}-${Math.random().toString(36).substring(2, 15)}`;
  }

  /**
   * Enable sharing for a document or project
   */
  async enableSharing(
    ownerId: string,
    resourceType: ShareType,
    resourceId: string,
    permission: SharePermission = 'view',
    options?: {
      expiresInDays?: number;
      passwordProtected?: boolean;
      password?: string;
      allowDownload?: boolean;
      maxViews?: number;
      blockScreenshots?: boolean;
    }
  ): Promise<ShareLink> {
    const token = this.generateShareToken();
    const expiresAt = options?.expiresInDays
      ? new Date(Date.now() + options.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    const shareLink: ShareLink = {
      id: `${resourceType}-${resourceId}`,
      token,
      resourceType,
      resourceId,
      ownerId,
      permission,
      expiresAt,
      passwordProtected: options?.passwordProtected || false,
      password: options?.password || undefined,
      allowDownload: options?.allowDownload !== undefined ? options.allowDownload : true, // Default to true
      maxViews: options?.maxViews,
      blockScreenshots: options?.blockScreenshots !== undefined ? options.blockScreenshots : true, // Default to true
      accessCount: 0,
      createdAt: new Date().toISOString(),
    };

    // Prepare share link data, removing undefined values
    const shareLinkData: any = {
      id: shareLink.id,
      token: shareLink.token,
      resourceType: shareLink.resourceType,
      resourceId: shareLink.resourceId,
      ownerId: shareLink.ownerId,
      permission: shareLink.permission,
      passwordProtected: shareLink.passwordProtected,
      accessCount: shareLink.accessCount,
      createdAt: shareLink.createdAt,
    };

    // Only include expiresAt if it has a value
    if (expiresAt) {
      shareLinkData.expiresAt = expiresAt;
    }

    // Only include password if it has a value
    if (shareLink.password) {
      shareLinkData.password = shareLink.password;
    }

    // Only include allowDownload if it's explicitly set
    if (shareLink.allowDownload !== undefined) {
      shareLinkData.allowDownload = shareLink.allowDownload;
    }

    // Only include maxViews if it has a value
    if (shareLink.maxViews !== undefined && shareLink.maxViews > 0) {
      shareLinkData.maxViews = shareLink.maxViews;
    }

    // Only include blockScreenshots if it's explicitly set
    if (shareLink.blockScreenshots !== undefined) {
      shareLinkData.blockScreenshots = shareLink.blockScreenshots;
    }

    // Store share link
    await setDoc(
      doc(db, 'shareLinks', shareLink.id),
      shareLinkData,
      { merge: true }
    );

    // Update resource with sharing enabled
    const resourcePath = `users/${ownerId}/${resourceType}s/${resourceId}`;
    const sharingData: any = {
      enabled: true,
      permission,
      shareableLink: this.getShareUrl(token),
      passwordProtected: options?.passwordProtected || false,
      allowDownload: options?.allowDownload !== undefined ? options.allowDownload : true, // Default to true
      blockScreenshots: options?.blockScreenshots !== undefined ? options.blockScreenshots : true, // Default to true
      updatedAt: new Date().toISOString(),
    };

    // Only include linkExpiresAt if it has a value
    if (expiresAt) {
      sharingData.linkExpiresAt = expiresAt;
    }

    // Only include password if it has a value (IMPORTANT: Save password when passwordProtected is true)
    if (options?.passwordProtected && options?.password) {
      sharingData.password = options.password;
    }

    // Only include maxViews if it has a value
    if (options?.maxViews !== undefined && options.maxViews > 0) {
      sharingData.maxViews = options.maxViews;
    }

    await updateDoc(doc(db, resourcePath), {
      sharing: sharingData,
    });

    return shareLink;
  }

  /**
   * Disable sharing for a resource
   */
  async disableSharing(
    ownerId: string,
    resourceType: ShareType,
    resourceId: string
  ): Promise<void> {
    const shareLinkId = `${resourceType}-${resourceId}`;

    // Delete share link
    await deleteDoc(doc(db, 'shareLinks', shareLinkId));

    // Update resource
    const resourcePath = `users/${ownerId}/${resourceType}s/${resourceId}`;
    await updateDoc(doc(db, resourcePath), {
      sharing: {
        enabled: false,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  /**
   * Share with specific users
   */
  async shareWithUsers(
    ownerId: string,
    resourceType: ShareType,
    resourceId: string,
    users: Array<{ userId: string; email: string; name?: string }>,
    permission: SharePermission = 'view'
  ): Promise<void> {
    const resourcePath = `users/${ownerId}/${resourceType}s/${resourceId}`;
    const resourceDoc = await getDoc(doc(db, resourcePath));

    if (!resourceDoc.exists()) {
      throw new Error('Resource not found');
    }

    const currentSharing = resourceDoc.data().sharing || { sharedWith: [] };
    const existingUsers = currentSharing.sharedWith || [];

    // Merge with existing users (update if exists, add if new)
    const updatedUsers = [...existingUsers];
    users.forEach((user) => {
      const existingIndex = updatedUsers.findIndex((u: SharedUser) => u.userId === user.userId);
      if (existingIndex >= 0) {
        updatedUsers[existingIndex] = {
          ...updatedUsers[existingIndex],
          permission,
          updatedAt: new Date().toISOString(),
        };
      } else {
        updatedUsers.push({
          userId: user.userId,
          email: user.email,
          name: user.name,
          permission,
          sharedAt: new Date().toISOString(),
          sharedBy: ownerId,
        });
      }
    });

    await updateDoc(doc(db, resourcePath), {
      sharing: {
        ...currentSharing,
        sharedWith: updatedUsers,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  /**
   * Remove user from shared access
   */
  async removeSharedUser(
    ownerId: string,
    resourceType: ShareType,
    resourceId: string,
    userId: string
  ): Promise<void> {
    const resourcePath = `users/${ownerId}/${resourceType}s/${resourceId}`;
    const resourceDoc = await getDoc(doc(db, resourcePath));

    if (!resourceDoc.exists()) {
      throw new Error('Resource not found');
    }

    const currentSharing = resourceDoc.data().sharing || { sharedWith: [] };
    const updatedUsers = (currentSharing.sharedWith || []).filter(
      (u: SharedUser) => u.userId !== userId
    );

    await updateDoc(doc(db, resourcePath), {
      sharing: {
        ...currentSharing,
        sharedWith: updatedUsers,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  /**
   * Get share URL
   */
  getShareUrl(token: string): string {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    return `${baseUrl}/shared/${token}`;
  }

  /**
   * Get share link by token
   */
  async getShareLinkByToken(token: string): Promise<ShareLink | null> {
    const shareLinksRef = collection(db, 'shareLinks');
    const q = query(shareLinksRef, where('token', '==', token));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const shareLinkDoc = querySnapshot.docs[0];
    return { id: shareLinkDoc.id, ...shareLinkDoc.data() } as ShareLink;
  }

  /**
   * Verify share link access
   */
  async verifyShareAccess(
    token: string,
    password?: string
  ): Promise<{ valid: boolean; shareLink?: ShareLink; error?: string }> {
    const shareLink = await this.getShareLinkByToken(token);

    if (!shareLink) {
      return { valid: false, error: 'Share link not found or invalid' };
    }

    // Check expiration
    if (shareLink.expiresAt && new Date(shareLink.expiresAt) < new Date()) {
      return { valid: false, error: 'Share link has expired' };
    }

    // Check password
    if (shareLink.passwordProtected) {
      if (!password || password !== shareLink.password) {
        return { valid: false, error: 'Incorrect password' };
      }
    }

    // Increment access count
    await updateDoc(doc(db, 'shareLinks', shareLink.id), {
      accessCount: shareLink.accessCount + 1,
    });

    return { valid: true, shareLink };
  }

  /**
   * Get shared resources for a user
   */
  async getSharedResources(userId: string, resourceType?: ShareType): Promise<any[]> {
    const sharedResources: any[] = [];

    // Query all resources where user is in sharedWith array
    // Note: This requires a collection group query or indexing
    // For now, we'll use a simpler approach by checking user's sharedResources collection
    
    const sharedRef = collection(db, `users/${userId}/sharedResources`);
    const q = resourceType
      ? query(sharedRef, where('resourceType', '==', resourceType))
      : query(sharedRef);
    
    const querySnapshot = await getDocs(q);
    querySnapshot.forEach((doc) => {
      sharedResources.push({ id: doc.id, ...doc.data() });
    });

    return sharedResources;
  }

  /**
   * Update share permissions
   */
  async updateSharePermission(
    ownerId: string,
    resourceType: ShareType,
    resourceId: string,
    permission: SharePermission
  ): Promise<void> {
    const resourcePath = `users/${ownerId}/${resourceType}s/${resourceId}`;
    const resourceDoc = await getDoc(doc(db, resourcePath));

    if (!resourceDoc.exists()) {
      throw new Error('Resource not found');
    }

    const currentSharing = resourceDoc.data().sharing || {};

    await updateDoc(doc(db, resourcePath), {
      sharing: {
        ...currentSharing,
        permission,
        updatedAt: new Date().toISOString(),
      },
    });

    // Update share link
    const shareLinkId = `${resourceType}-${resourceId}`;
    const shareLinkDoc = await getDoc(doc(db, 'shareLinks', shareLinkId));
    if (shareLinkDoc.exists()) {
      await updateDoc(doc(db, 'shareLinks', shareLinkId), {
        permission,
      });
    }
  }

  /**
   * Update sharing settings (password protection, expiration, etc.)
   */
  async updateSharingSettings(
    ownerId: string,
    resourceType: ShareType,
    resourceId: string,
    settings: {
      passwordProtected?: boolean;
      password?: string;
      expiresInDays?: number;
      allowDownload?: boolean;
      maxViews?: number;
      blockScreenshots?: boolean;
    }
  ): Promise<void> {
    const resourcePath = `users/${ownerId}/${resourceType}s/${resourceId}`;
    const resourceDoc = await getDoc(doc(db, resourcePath));

    if (!resourceDoc.exists()) {
      throw new Error('Resource not found');
    }

    const currentSharing = resourceDoc.data().sharing || {};
    const expiresAt = settings.expiresInDays
      ? new Date(Date.now() + settings.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : currentSharing.linkExpiresAt;

    // Build update object using dot notation for all nested fields
    // This allows deleteField() to work at the top level
    const resourceUpdate: any = {
      'sharing.updatedAt': new Date().toISOString(),
    };

    // Preserve existing sharing fields first
    Object.keys(currentSharing).forEach((key) => {
      if (key !== 'updatedAt') {
        resourceUpdate[`sharing.${key}`] = currentSharing[key];
      }
    });

    // Update password protection
    if (settings.passwordProtected !== undefined) {
      resourceUpdate['sharing.passwordProtected'] = settings.passwordProtected;
      if (settings.passwordProtected && settings.password) {
        resourceUpdate['sharing.password'] = settings.password;
      } else if (!settings.passwordProtected) {
        // Use deleteField at top level with dot notation
        resourceUpdate['sharing.password'] = deleteField();
      }
    } else if (settings.password !== undefined && currentSharing.passwordProtected) {
      resourceUpdate['sharing.password'] = settings.password;
    }

    // Update expiration
    if (settings.expiresInDays !== undefined) {
      if (settings.expiresInDays > 0) {
        resourceUpdate['sharing.linkExpiresAt'] = expiresAt;
      } else {
        // Use deleteField at top level with dot notation
        resourceUpdate['sharing.linkExpiresAt'] = deleteField();
      }
    }

    // Update other settings
    if (settings.allowDownload !== undefined) {
      resourceUpdate['sharing.allowDownload'] = settings.allowDownload;
    }
    if (settings.maxViews !== undefined) {
      if (settings.maxViews > 0) {
        resourceUpdate['sharing.maxViews'] = settings.maxViews;
      } else {
        // Use deleteField at top level with dot notation
        resourceUpdate['sharing.maxViews'] = deleteField();
      }
    }
    if (settings.blockScreenshots !== undefined) {
      resourceUpdate['sharing.blockScreenshots'] = settings.blockScreenshots;
    }

    await updateDoc(doc(db, resourcePath), resourceUpdate);

    // Update share link (these fields are at top level, so deleteField can be used directly)
    const shareLinkId = `${resourceType}-${resourceId}`;
    const shareLinkDoc = await getDoc(doc(db, 'shareLinks', shareLinkId));
    if (shareLinkDoc.exists()) {
      const shareLinkUpdate: any = {};
      
      if (settings.passwordProtected !== undefined) {
        shareLinkUpdate.passwordProtected = settings.passwordProtected;
        if (settings.passwordProtected && settings.password) {
          shareLinkUpdate.password = settings.password;
        } else if (!settings.passwordProtected) {
          // deleteField can be used at top level for shareLinks
          shareLinkUpdate.password = deleteField();
        }
      } else if (settings.password !== undefined && shareLinkDoc.data().passwordProtected) {
        shareLinkUpdate.password = settings.password;
      }

      if (settings.expiresInDays !== undefined) {
        if (settings.expiresInDays > 0) {
          shareLinkUpdate.expiresAt = expiresAt;
        } else {
          // deleteField can be used at top level for shareLinks
          shareLinkUpdate.expiresAt = deleteField();
        }
      }

      if (settings.allowDownload !== undefined) {
        shareLinkUpdate.allowDownload = settings.allowDownload;
      }
      if (settings.maxViews !== undefined) {
        if (settings.maxViews > 0) {
          shareLinkUpdate.maxViews = settings.maxViews;
        } else {
          // deleteField can be used at top level for shareLinks
          shareLinkUpdate.maxViews = deleteField();
        }
      }
      if (settings.blockScreenshots !== undefined) {
        shareLinkUpdate.blockScreenshots = settings.blockScreenshots;
      }

      if (Object.keys(shareLinkUpdate).length > 0) {
        await updateDoc(doc(db, 'shareLinks', shareLinkId), shareLinkUpdate);
      }
    }
  }
}

const sharingService = new SharingService();
export default sharingService;
