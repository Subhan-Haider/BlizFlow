import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    // Check if any SMTP accounts already exist
    const accountsRef = collection(db, 'smtpAccounts');
    const q = query(accountsRef, where('enabled', '==', true));
    const snapshot = await getDocs(q);

    if (snapshot.size > 0) {
      return NextResponse.json({
        success: false,
        error: 'SMTP accounts already exist. Use the admin panel to manage them.'
      });
    }

    // Create default Gmail SMTP account
    const defaultAccount = {
      name: 'Default Gmail SMTP',
      host: 'smtp.gmail.com',
      port: 587,
      username: process.env.SMTP_USER || 'setupg98@gmail.com',
      password: process.env.SMTP_PASS || '',
      secure: false,
      requireTLS: true,
      enabled: true,
      dailyLimit: 500,
      currentCount: 0,
      lastResetDate: new Date().toISOString().split('T')[0],
      priority: 1,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    };

    if (!defaultAccount.password) {
      return NextResponse.json({
        success: false,
        error: 'SMTP_PASS environment variable not set. Please configure SMTP credentials in .env.local'
      });
    }

    const docRef = await addDoc(accountsRef, defaultAccount);

    return NextResponse.json({
      success: true,
      message: 'Default SMTP account created successfully',
      accountId: docRef.id
    });

  } catch (error: any) {
    console.error('Error creating default SMTP account:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create SMTP account' },
      { status: 500 }
    );
  }
}
