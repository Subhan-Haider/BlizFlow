import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

/**
 * Public API route to fetch invoice by token
 * This allows unauthenticated access to invoices via secure token
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  try {
    const { invoiceId } = await params;
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    // Decode token (format: userId:invoiceId)
    let userId: string;
    let decodedInvoiceId: string;
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      [userId, decodedInvoiceId] = decoded.split(':');
    } catch (err) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 400 }
      );
    }

    if (decodedInvoiceId !== invoiceId) {
      return NextResponse.json(
        { error: 'Invalid invoice link' },
        { status: 400 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { 
          error: 'Invoice system is not fully configured.',
          details: 'Firebase Admin SDK credentials are missing. Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in your .env.local file.',
          link: '/settings'
        },
        { status: 500 }
      );
    }

    // Get invoice using Admin SDK (bypasses Firestore rules)
    let invoiceRef = adminDb.collection('users').doc(userId).collection('invoices').doc(invoiceId);
    let invoiceDoc = await invoiceRef.get();

    // Fallback for older invoices saved in the root collection before the secure path fix
    if (!invoiceDoc.exists) {
      invoiceRef = adminDb.collection('invoices').doc(invoiceId);
      invoiceDoc = await invoiceRef.get();
    }

    if (!invoiceDoc.exists) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    const invoiceData = invoiceDoc.data();

    // --- ENFORCE VIEW LIMIT ---
    // Get user settings for view limit
    const settingsDoc = await adminDb.collection('users').doc(userId).collection('settings').doc('invoice').get();
    const settingsData = settingsDoc.exists ? settingsDoc.data() : {};
    const viewLimit = settingsData?.publicViewLimit || 0; // 0 = unlimited
    const currentViewCount = invoiceData?.viewCount || 0;

    if (viewLimit > 0 && currentViewCount >= viewLimit) {
      return NextResponse.json(
        { 
          error: 'This link has expired.', 
          details: 'The maximum view limit for this invoice has been reached. Please contact the sender for a new link.' 
        },
        { status: 403 }
      );
    }

    // Increment view count
    await invoiceRef.update({
      viewCount: (invoiceData?.viewCount || 0) + 1,
      lastViewedAt: new Date().toISOString()
    });
    // --------------------------

    // Convert Firestore timestamps to ISO strings for JSON serialization
    const invoice: any = {
      id: invoiceDoc.id,
      ...invoiceData,
    };

    // Convert Firestore Timestamp to Date
    if (invoiceData?.issueDate?.toDate) {
      invoice.issueDate = invoiceData.issueDate.toDate().toISOString();
    }
    if (invoiceData?.dueDate?.toDate) {
      invoice.dueDate = invoiceData.dueDate.toDate().toISOString();
    }
    if (invoiceData?.createdAt?.toDate) {
      invoice.createdAt = invoiceData.createdAt.toDate().toISOString();
    }
    if (invoiceData?.updatedAt?.toDate) {
      invoice.updatedAt = invoiceData.updatedAt.toDate().toISOString();
    }
    if (invoiceData?.paidAt?.toDate) {
      invoice.paidAt = invoiceData.paidAt.toDate().toISOString();
    }

    return NextResponse.json({
      success: true,
      invoice,
    });
  } catch (error: any) {
    console.error('Error fetching public invoice:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch invoice' },
      { status: 500 }
    );
  }
}
