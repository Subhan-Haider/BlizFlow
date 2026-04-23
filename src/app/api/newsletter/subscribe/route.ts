import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';
import { collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Valid email is required' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Try Admin SDK first (Preferred for server-side)
    if (adminDb) {
      try {
        // Check if email already exists
        const newsletterRef = adminDb.collection('newsletterSubscribers');
        const existing = await newsletterRef.where('email', '==', normalizedEmail).get();

        if (!existing.empty) {
          return NextResponse.json(
            { success: false, error: 'This email is already subscribed' },
            { status: 400 }
          );
        }

        // Add subscriber using Admin SDK (bypasses security rules)
        await newsletterRef.add({
          email: normalizedEmail,
          subscribed: true,
          subscribedAt: Timestamp.now(),
          source: 'footer',
        });

        return NextResponse.json({
          success: true,
          message: 'Successfully subscribed to newsletter!',
        });
      } catch (adminError: any) {
        console.warn('Admin SDK failed, falling back to client SDK:', adminError.message);
        // Fall through to client SDK
      }
    }

    // Fallback to client SDK (works because Firestore rules allow public creates and reads)
    // This is useful if Admin SDK initialization failed for some reason
    const newsletterRef = collection(db, 'newsletterSubscribers');

    // Check if email already exists
    try {
      const q = query(newsletterRef, where('email', '==', normalizedEmail));
      const existing = await getDocs(q);

      if (!existing.empty) {
        return NextResponse.json(
          { success: false, error: 'This email is already subscribed' },
          { status: 400 }
        );
      }
    } catch (queryError: any) {
      // If query fails due to permissions, log but continue (might be duplicate, but we'll try)
      if (queryError.code === 'permission-denied') {
        console.warn('Could not check for duplicate email due to permissions. Proceeding with create.');
      } else {
        throw queryError;
      }
    }

    // Add subscriber using client SDK
    try {
      await addDoc(newsletterRef, {
        email: normalizedEmail,
        subscribed: true,
        subscribedAt: serverTimestamp(),
        source: 'footer',
      });
    } catch (createError: any) {
      // If it's a permission error, provide helpful message
      if (createError.code === 'permission-denied') {
        console.error('Permission denied creating newsletter subscription. Check Firestore rules.');
        return NextResponse.json(
          { success: false, error: 'Permission denied. Please contact support.' },
          { status: 403 }
        );
      }
      // For other errors, re-throw to be handled below
      throw createError;
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully subscribed to newsletter!',
    });
  } catch (error: any) {
    console.error('Newsletter subscription error:', error);

    // Provide more helpful error messages
    let errorMessage = 'Failed to subscribe';
    if (error.code === 'permission-denied') {
      errorMessage = 'Permission denied. Please check Firestore security rules.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
