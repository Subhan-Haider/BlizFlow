import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

/**
 * API Route to fetch shared resource by token
 * This bypasses client-side Firestore rules by using server-side access
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Get share link by token using Admin SDK
    const shareLinksSnapshot = await adminDb.collection('shareLinks')
      .where('token', '==', token)
      .limit(1)
      .get();

    if (shareLinksSnapshot.empty) {
      return NextResponse.json(
        { error: 'Share link not found or invalid' },
        { status: 404 }
      );
    }

    const shareLinkDoc = shareLinksSnapshot.docs[0];
    const shareLinkData = shareLinkDoc.data();
    const shareLink: any = {
      id: shareLinkDoc.id,
      ...shareLinkData,
    };

    // Check if link is expired
    if (shareLink.expiresAt) {
      const expiresAt = new Date(shareLink.expiresAt);
      const now = new Date();
      if (expiresAt < now) {
        return NextResponse.json(
          {
            error: 'Share link has expired',
            expiredAt: shareLink.expiresAt
          },
          { status: 410 }
        );
      }
    }

    // Also check linkExpiresAt from sharing data if available
    // This is set when sharing is enabled with expiration
    if (shareLink.linkExpiresAt) {
      const linkExpiresAt = new Date(shareLink.linkExpiresAt);
      const now = new Date();
      if (linkExpiresAt < now) {
        return NextResponse.json(
          {
            error: 'Share link has expired',
            expiredAt: shareLink.linkExpiresAt
          },
          { status: 410 }
        );
      }
    }

    // Fetch the resource using Admin SDK (bypasses Firestore rules)
    const resourcePath = `users/${shareLink.ownerId}/${shareLink.resourceType}s/${shareLink.resourceId}`;

    try {
      const resourceDoc = await adminDb.doc(resourcePath).get();

      if (!resourceDoc.exists) {
        return NextResponse.json(
          { error: 'Resource not found' },
          { status: 404 }
        );
      }

      // Check view limit BEFORE incrementing access count
      if (shareLink.maxViews && shareLink.maxViews > 0) {
        const currentAccessCount = shareLink.accessCount || 0;
        if (currentAccessCount >= shareLink.maxViews) {
          return NextResponse.json(
            { error: 'Maximum view limit reached. This document can no longer be accessed.' },
            { status: 403 }
          );
        }
      }

      const resourceData = {
        id: resourceDoc.id,
        ...resourceDoc.data(),
      };

      // Increment access count using Admin SDK (only if view limit not reached)
      try {
        await adminDb.collection('shareLinks').doc(shareLink.id).update({
          accessCount: (shareLink.accessCount || 0) + 1,
          lastAccessedAt: new Date().toISOString(),
        });
      } catch (updateError) {
        // Don't fail if access count update fails
        console.warn('Failed to update access count:', updateError);
      }

      return NextResponse.json({
        success: true,
        resource: resourceData,
        shareLink: {
          permission: shareLink.permission,
          passwordProtected: shareLink.passwordProtected,
          allowDownload: shareLink.allowDownload !== undefined ? shareLink.allowDownload : true, // Default to true
          maxViews: shareLink.maxViews,
          blockScreenshots: shareLink.blockScreenshots !== undefined ? shareLink.blockScreenshots : true, // Default to true
          accessCount: shareLink.accessCount || 0,
        },
      });
    } catch (firestoreError: any) {
      console.error('Error fetching resource:', firestoreError);
      return NextResponse.json(
        { error: firestoreError.message || 'Failed to fetch resource' },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error in shared resource API:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
