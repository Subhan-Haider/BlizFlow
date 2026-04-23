import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: transactionId } = await params;
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    // Decode token
    let userId: string;
    let decodedTransactionId: string;
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      [userId, decodedTransactionId] = decoded.split(':');
    } catch (err) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 400 }
      );
    }

    if (decodedTransactionId !== transactionId) {
      return NextResponse.json(
        { error: 'Invalid receipt link' },
        { status: 400 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Get transaction using Admin SDK (bypasses Firestore rules)
    const transactionRef = adminDb.collection('posTransactions').doc(transactionId);
    const transactionDoc = await transactionRef.get();

    if (!transactionDoc.exists) {
      return NextResponse.json(
        { error: 'Receipt not found' },
        { status: 404 }
      );
    }

    const transactionData = transactionDoc.data();

    // Verify transaction belongs to the user in the token
    if (transactionData?.userId !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 403 }
      );
    }

    // Convert Firestore timestamps to ISO strings for JSON serialization
    const transaction: any = {
      id: transactionDoc.id,
      ...transactionData,
    };

    // Convert Firestore Timestamp to Date
    if (transaction.createdAt && transaction.createdAt.toDate) {
      transaction.createdAt = transaction.createdAt.toDate().toISOString();
    } else if (transaction.createdAt && typeof transaction.createdAt === 'object' && transaction.createdAt.seconds) {
      transaction.createdAt = new Date(transaction.createdAt.seconds * 1000).toISOString();
    }

    // Convert item timestamps
    if (transaction.items) {
      transaction.items = transaction.items.map((item: any) => {
        if (item.timestamp) {
          if (item.timestamp.toDate) {
            item.timestamp = item.timestamp.toDate().toISOString();
          } else if (typeof item.timestamp === 'object' && item.timestamp.seconds) {
            item.timestamp = new Date(item.timestamp.seconds * 1000).toISOString();
          }
        }
        return item;
      });
    }

    // Get receipt settings using Admin SDK
    let receiptSettings = null;
    try {
      const settingsRef = adminDb.collection('posReceiptSettings').doc(userId);
      const settingsDoc = await settingsRef.get();
      if (settingsDoc.exists) {
        receiptSettings = settingsDoc.data();
      }
    } catch (error) {
      console.warn('Could not load receipt settings:', error);
    }

    return NextResponse.json({
      success: true,
      transaction,
      receiptSettings,
    });
  } catch (error: any) {
    console.error('Error fetching receipt:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch receipt' },
      { status: 500 }
    );
  }
}
