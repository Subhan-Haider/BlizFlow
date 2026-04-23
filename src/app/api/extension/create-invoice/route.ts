import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { userId, clientEmail, clientName, amount, description } = await request.json();
    
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Missing userId' },
        { status: 401 }
      );
    }
    
    // Create invoice
    const invoiceNumber = `INV-${Date.now()}`;
    const invoiceRef = await addDoc(collection(db, 'users', userId, 'invoices'), {
      invoiceNumber,
      clientEmail: clientEmail || '',
      clientName: clientName || 'Client',
      issueDate: Timestamp.now(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      status: 'sent',
      lineItems: description ? [{
        description: description || 'Service',
        quantity: 1,
        unitPrice: amount || 0,
        total: amount || 0
      }] : [],
      subtotal: amount || 0,
      tax: 0,
      total: amount || 0,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    // Send notification to owner about invoice creation
    try {
      const pushNotificationService = (await import('@/services/pushNotificationService')).default;
      await pushNotificationService.sendNotification({
        userId: userId,
        title: '📄 New Invoice Created',
        body: `Invoice ${invoiceNumber} for ${clientName || 'Client'} - $${(amount || 0).toFixed(2)}`,
        icon: '/icons/icon-192x192.png',
        url: `/invoices/${invoiceRef.id}`,
        tag: 'new_invoice',
        type: 'invoice',
        requireInteraction: false,
      });
    } catch (notificationError) {
      console.error('Failed to send invoice notification:', notificationError);
      // Don't fail if notification fails
    }
    
    return NextResponse.json({
      success: true,
      id: invoiceRef.id,
      invoiceNumber
    });
  } catch (error: any) {
    console.error('Error creating invoice from extension:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create invoice' },
      { status: 500 }
    );
  }
}

