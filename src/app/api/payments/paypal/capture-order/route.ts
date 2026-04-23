import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

/**
 * Capture PayPal Order
 * This endpoint captures a PayPal order after user approval
 */
export async function POST(request: NextRequest) {
  try {
    const { orderId, userId } = await request.json();

    if (!orderId || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields: orderId, userId' },
        { status: 400 }
      );
    }

    // Get PayPal credentials from admin settings
    // Get PayPal credentials (priority: Firestore > Env Vars)
    // Default to environment variables
    let paypalClientId = process.env.PAYPAL_CLIENT_ID || process.env.PAYPAL_CLIENT_ID_SANDBOX || '';
    let paypalSecret = process.env.PAYPAL_CLIENT_SECRET || process.env.PAYPAL_CLIENT_SECRET_SANDBOX || '';

    try {
      const apiSettingsRef = doc(db, 'systemSettings', 'api');
      const apiSettingsDoc = await getDoc(apiSettingsRef);

      if (apiSettingsDoc.exists()) {
        const apiSettings = apiSettingsDoc.data();
        if (apiSettings.paypalClientId) paypalClientId = apiSettings.paypalClientId;
        if (apiSettings.paypalSecret) paypalSecret = apiSettings.paypalSecret;
      }
    } catch (error) {
      console.warn('Could not load PayPal settings from Firestore:', error);
    }

    if (!paypalClientId || !paypalSecret) {
      return NextResponse.json(
        { error: 'PayPal is not configured' },
        { status: 400 }
      );
    }

    // Determine PayPal API base URL (sandbox or live)
    // Live client IDs typically don't contain 'sandbox' or contain 'live'
    const isLive = (paypalClientId.includes('live') && !paypalClientId.includes('sandbox')) ||
      process.env.PAYPAL_MODE === 'live';

    const paypalApiBase = isLive
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    // Get PayPal access token
    const tokenResponse = await fetch(`${paypalApiBase}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Language': 'en_US',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${paypalClientId}:${paypalSecret}`).toString('base64')}`,
      },
      body: 'grant_type=client_credentials',
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      return NextResponse.json(
        { error: 'Failed to get PayPal access token', details: errorData },
        { status: 500 }
      );
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Capture PayPal order
    const captureResponse = await fetch(
      `${paypalApiBase}/v2/checkout/orders/${orderId}/capture`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!captureResponse.ok) {
      const errorData = await captureResponse.json();
      return NextResponse.json(
        { error: 'Failed to capture PayPal order', details: errorData },
        { status: 500 }
      );
    }

    const captureData = await captureResponse.json();

    // Extract transaction ID
    const transactionId = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.id;

    return NextResponse.json({
      success: true,
      transactionId,
      orderData: captureData,
    });
  } catch (error: any) {
    console.error('Error capturing PayPal order:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to capture PayPal order' },
      { status: 500 }
    );
  }
}

