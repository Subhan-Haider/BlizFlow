import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { userId, email, name, phone, company } = await request.json();
    
    if (!userId || !email) {
      return NextResponse.json(
        { success: false, error: 'Missing userId or email' },
        { status: 401 }
      );
    }
    
    // Create client
    const clientRef = await addDoc(collection(db, 'users', userId, 'clients'), {
      name: name || email.split('@')[0],
      email,
      phone: phone || '',
      company: company || '',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    return NextResponse.json({
      success: true,
      id: clientRef.id
    });
  } catch (error: any) {
    console.error('Error adding client from extension:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to add client' },
      { status: 500 }
    );
  }
}

