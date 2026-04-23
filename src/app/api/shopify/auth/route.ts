import { NextRequest, NextResponse } from 'next/server';
import { getUserIdFromRequest } from '@/lib/api-auth';

/**
 * Generate Shopify OAuth authorization URL
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const shopName = searchParams.get('shop');

    if (!shopName) {
      return NextResponse.json(
        { success: false, error: 'Shop name is required' },
        { status: 400 }
      );
    }

    // Validate shop name format (should be myshopify.com domain)
    const shopDomain = shopName.includes('.myshopify.com') 
      ? shopName 
      : `${shopName}.myshopify.com`;

    // Get Shopify API credentials from environment
    const apiKey = process.env.SHOPIFY_API_KEY || process.env.NEXT_PUBLIC_SHOPIFY_API_KEY;
    const apiSecret = process.env.SHOPIFY_API_SECRET;

    if (!apiKey) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Shopify API key not configured. Please set SHOPIFY_API_KEY or NEXT_PUBLIC_SHOPIFY_API_KEY in your environment variables. You can get your API key from your Shopify Partner Dashboard.',
          requiresConfiguration: true
        },
        { status: 500 }
      );
    }

    // Generate state for CSRF protection
    const state = Buffer.from(`${userId}:${Date.now()}`).toString('base64');

    // Build redirect URI
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 
                   (request.headers.get('origin') || 'http://localhost:3000');
    const redirectUri = `${baseUrl}/shopify/callback`;

    // Required scopes for the app
    const scopes = [
      'read_products',
      'write_products',
      'read_orders',
      'read_customers',
      'read_inventory',
      'read_locations',
    ].join(',');

    // Build authorization URL
    const authUrl = `https://${shopDomain}/admin/oauth/authorize?` +
      `client_id=${apiKey}&` +
      `scope=${scopes}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `state=${encodeURIComponent(state)}`;

    // Store state temporarily (in production, use Redis or database)
    // For now, we'll include it in the response and verify in callback
    return NextResponse.json({
      success: true,
      authUrl,
      state,
      redirectUri,
    });
  } catch (error: any) {
    console.error('Error generating Shopify auth URL:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate authorization URL' },
      { status: 500 }
    );
  }
}

