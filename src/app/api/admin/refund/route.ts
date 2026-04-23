import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { paymentId, amount, reason } = await request.json();

    if (!paymentId || !amount) {
      return NextResponse.json(
        { error: 'Payment ID and refund amount are required' },
        { status: 400 }
      );
    }

    // Get payment from Firestore
    const paymentDoc = await getDoc(doc(db, 'payments', paymentId));
    
    if (!paymentDoc.exists()) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      );
    }

    const payment = paymentDoc.data();

    // Update payment status
    await updateDoc(doc(db, 'payments', paymentId), {
      status: 'refunded',
      refunded: true,
      refundAmount: amount,
      refundReason: reason || '',
      refundedAt: new Date().toISOString(),
    });

    // In production, this would call Stripe/PayPal refund APIs
    return NextResponse.json({
      success: true,
      message: 'Refund processed successfully',
      refund: {
        paymentId,
        amount,
        reason,
      },
    });
  } catch (error: any) {
    console.error('Refund error:', error);
    return NextResponse.json(
      { error: 'Failed to process refund', details: error.message },
      { status: 500 }
    );
  }
}

