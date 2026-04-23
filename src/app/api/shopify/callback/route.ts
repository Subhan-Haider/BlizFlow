import { NextRequest, NextResponse } from 'next/server';
import { getUserIdFromRequest } from '@/lib/api-auth';
import crypto from 'crypto';

/**
 * Handle Shopify OAuth callback and exchange code for access token
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const shop = searchParams.get('shop');
    const state = searchParams.get('state');
    const hmac = searchParams.get('hmac');

    if (!code || !shop || !state) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Verify HMAC (Shopify security)
    const apiSecret = process.env.SHOPIFY_API_SECRET;
    if (apiSecret && hmac) {
      const params = new URLSearchParams(searchParams);
      params.delete('hmac');
      params.delete('signature');
      const sortedParams = Array.from(params.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join('&');
      
      const calculatedHmac = crypto
        .createHmac('sha256', apiSecret)
        .update(sortedParams)
        .digest('hex');

      if (calculatedHmac !== hmac) {
        return NextResponse.json(
          { success: false, error: 'Invalid HMAC signature' },
          { status: 401 }
        );
      }
    }

    // Decode state to get userId
    let userId: string;
    try {
      const decoded = Buffer.from(state, 'base64').toString('utf-8');
      [userId] = decoded.split(':');
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid state parameter' },
        { status: 401 }
      );
    }

    // Verify user is authenticated
    const authenticatedUserId = await getUserIdFromRequest(request);
    if (!authenticatedUserId || authenticatedUserId !== userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Exchange authorization code for access token
    const apiKey = process.env.SHOPIFY_API_KEY || process.env.NEXT_PUBLIC_SHOPIFY_API_KEY;
    // Reuse apiSecret from above (line 24)
    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { success: false, error: 'Shopify API credentials not configured' },
        { status: 500 }
      );
    }

    const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;

    // Exchange code for access token
    const tokenResponse = await fetch(`https://${shopDomain}/admin/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: apiKey,
        client_secret: apiSecret,
        code,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error('Shopify token exchange error:', errorData);
      return NextResponse.json(
        { success: false, error: errorData.error_description || 'Failed to exchange code for token' },
        { status: 400 }
      );
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;
    const scope = tokenData.scope;

    // Return success with token (client will save it)
    return NextResponse.json({
      success: true,
      accessToken,
      shopName: shop,
      scope,
    });
  } catch (error: any) {
    console.error('Error handling Shopify callback:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to process callback' },
      { status: 500 }
    );
  }
}

