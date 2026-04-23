import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

/**
 * API Route to enable/configure email types
 * This ensures promoCodes and other email types are enabled
 */
export async function POST(request: NextRequest) {
  try {
    const { emailType, enabled = true, provider = 'smtp', fallbackProvider = 'sendgrid' } = await request.json();

    if (!emailType) {
      return NextResponse.json(
        { success: false, error: 'Email type is required' },
        { status: 400 }
      );
    }

    // Get current routing config
    const routingRef = doc(db, 'systemSettings', 'emailRouting');
    const routingDoc = await getDoc(routingRef);
    
    let routingConfig: any = {};
    if (routingDoc.exists()) {
      routingConfig = routingDoc.data();
    }

    // Update or add the email type configuration
    routingConfig[emailType] = {
      enabled,
      provider,
      fallbackProvider,
    };

    // Save updated config
    await setDoc(routingRef, routingConfig, { merge: true });

    return NextResponse.json({
      success: true,
      message: `Email type "${emailType}" has been ${enabled ? 'enabled' : 'disabled'}`,
      config: routingConfig[emailType],
    });
  } catch (error: any) {
    console.error('Error updating email routing config:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update email routing configuration' },
      { status: 500 }
    );
  }
}

