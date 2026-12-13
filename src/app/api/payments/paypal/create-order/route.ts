import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import DOMAIN_CONFIG from '@/config/domain';

/**
 * Create PayPal Order
 * This endpoint creates a PayPal order for subscription payment
 */
export async function POST(request: NextRequest) {
  try {
    const { userId, plan, billing, amount, promoCode, metadata } = await request.json();

    if (!userId || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, amount' },
        { status: 400 }
      );
    }

    // For add-ons, metadata.type will be 'addon'
    const isAddon = metadata?.type === 'addon';
    if (!isAddon) {
      return NextResponse.json({ error: 'Subscription checkout has been discontinued.' }, { status: 410 });
    }
    const description = `Add-on: ${metadata.addonName || 'Add-on Purchase'}`;
    const referenceId = `addon-${metadata.addonId || userId}-${Date.now()}`;

    // Get PayPal credentials from admin settings
    // Get PayPal credentials (priority: Firestore > Env Vars)
    // Default to environment variables
    let paypalClientId = process.env.PAYPAL_CLIENT_ID || process.env.PAYPAL_CLIENT_ID_SANDBOX || '';
    let paypalSecret = process.env.PAYPAL_CLIENT_SECRET || process.env.PAYPAL_CLIENT_SECRET_SANDBOX || '';
    let paypalEnabled = !!(paypalClientId && paypalSecret); // Auto-enable if env vars exist

    try {
      const apiSettingsRef = doc(db, 'systemSettings', 'api');
      const apiSettingsDoc = await getDoc(apiSettingsRef);

      if (apiSettingsDoc.exists()) {
        const apiSettings = apiSettingsDoc.data();
        // Only override if strictly set in Firestore
        if (apiSettings.paypalClientId) paypalClientId = apiSettings.paypalClientId;
        if (apiSettings.paypalSecret) paypalSecret = apiSettings.paypalSecret;
        // If explicitly disabled in settings, respect that. If not set, keep env var status.
        if (typeof apiSettings.paypalEnabled === 'boolean') {
          paypalEnabled = apiSettings.paypalEnabled;
        }
      }
    } catch (error) {
      console.warn('Could not load PayPal settings from Firestore:', error);
      // Fallback to env vars (already set)
    }

    if (!paypalEnabled || !paypalClientId || !paypalSecret) {
      console.warn('PayPal Config Missing:', {
        hasClientId: !!paypalClientId,
        hasSecret: !!paypalSecret
      });
      return NextResponse.json(
        { error: 'PayPal is not configured. Please configure PayPal in admin settings.' },
        { status: 400 }
      );
    }

    // Determine PayPal API base URL (sandbox or live)
    // Check if it looks like a live client ID or if explicitly configured as live
    const isLive = (paypalClientId.includes('live') && !paypalClientId.includes('sandbox')) ||
      process.env.PAYPAL_MODE === 'live';

    const paypalApiBase = isLive
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    console.log('PayPal Auth Attempt:', {
      url: `${paypalApiBase}/v1/oauth2/token`,
      clientIdPrefix: paypalClientId.substring(0, 5) + '...',
      isLive,
      envMode: process.env.PAYPAL_MODE
    });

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
      console.error('PayPal Token Error:', JSON.stringify(errorData, null, 2));
      return NextResponse.json(
        { error: 'Failed to get PayPal access token', details: errorData },
        { status: 500 }
      );
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Create PayPal order
    const orderResponse = await fetch(`${paypalApiBase}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'PayPal-Request-Id': `order-${Date.now()}`,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: referenceId,
            description: description,
            amount: {
              currency_code: 'USD',
              value: (amount / 100).toFixed(2), // Convert from cents to dollars
            },
          },
        ],
        application_context: {
          brand_name: 'BlizFlow',
          landing_page: 'BILLING',
          user_action: 'PAY_NOW',
          return_url: `${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/checkout/success?payment_method=paypal`,
          cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || DOMAIN_CONFIG.BASE_URL}/checkout/cancel`,
        },
      }),
    });

    if (!orderResponse.ok) {
      const errorData = await orderResponse.json();
      return NextResponse.json(
        { error: 'Failed to create PayPal order', details: errorData },
        { status: 500 }
      );
    }

    const orderData = await orderResponse.json();

    return NextResponse.json({
      success: true,
      orderId: orderData.id,
      approvalUrl: orderData.links?.find((link: any) => link.rel === 'approve')?.href,
    });
  } catch (error: any) {
    console.error('Error creating PayPal order:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create PayPal order' },
      { status: 500 }
    );
  }
}

