import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { userId, imageData, extractedData } = await request.json();
    
    if (!userId || !imageData) {
      return NextResponse.json(
        { success: false, error: 'Missing userId or imageData' },
        { status: 401 }
      );
    }
    
    // In a real implementation, you would:
    // 1. Upload image to Firebase Storage
    // 2. Use OCR service (Google Vision, Tesseract, etc.) to extract data
    // 3. Create expense with extracted data
    
    // For now, create expense with provided data
    const expenseRef = await addDoc(collection(db, 'users', userId, 'expenses'), {
      description: extractedData?.description || 'Receipt',
      amount: extractedData?.amount || 0,
      category: extractedData?.category || 'Other',
      date: Timestamp.now(),
      receiptUrl: `data:image/png;base64,${imageData}`, // Store as data URL for now
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return NextResponse.json({
      success: true,
      id: expenseRef.id,
      message: 'Receipt captured successfully'
    });
  } catch (error: any) {
    console.error('Error capturing receipt from extension:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to capture receipt' },
      { status: 500 }
    );
  }
}

