// Server-side API route for Google Drive OAuth token exchange
// This is more secure than doing it client-side

import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { code, refreshToken, redirectUri } = await request.json();

    // Get client ID and secret from environment variables
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      process.env.GOOGLE_CLIENT_ID ||
      '395808219706-r2l4fftr1h2otii7hstfj9tsci9cup7t.apps.googleusercontent.com';

    const clientSecret = process.env.GOOGLE_CLIENT_SECRET ||
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET ||
      '';

    if (!clientSecret) {
      console.error('Google Client Secret is not configured');
      return NextResponse.json(
        {
          error: 'Google Drive is not properly configured. Please contact support.',
          details: 'Client secret is missing. Check environment variables.'
        },
        { status: 500 }
      );
    }

    let tokenParams: URLSearchParams;

    if (code) {
      // Exchange authorization code for tokens
      const finalRedirectUri = redirectUri ||
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/backup/google-drive/callback`;

      tokenParams = new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: finalRedirectUri,
        grant_type: 'authorization_code',
      });
      console.log('🔄 Exchanging Google Drive authorization code...');
    } else if (refreshToken) {
      // Refresh existing token
      tokenParams = new URLSearchParams({
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
      });
      console.log('🔄 Refreshing Google Drive access token...');
    } else {
      return NextResponse.json(
        { error: 'Either code or refreshToken is required' },
        { status: 400 }
      );
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenParams,
    });

    console.log('Token response status:', tokenResponse.status);

    let tokenData;
    try {
      tokenData = await tokenResponse.json();
      console.log('Token response data:', tokenData);
    } catch (parseError) {
      console.error('Failed to parse token response:', parseError);
      return NextResponse.json(
        {
          error: 'Invalid response from Google OAuth',
          details: 'Could not parse token response'
        },
        { status: 500 }
      );
    }

    if (!tokenResponse.ok) {
      console.error('Google OAuth token exchange failed:', {
        status: tokenResponse.status,
        statusText: tokenResponse.statusText,
        error: tokenData
      });

      let errorMessage = 'Failed to exchange authorization code';
      if (tokenData.error === 'invalid_client') {
        errorMessage = 'Invalid client credentials. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.';
      } else if (tokenData.error === 'invalid_grant') {
        errorMessage = 'Invalid or expired authorization code.';
      } else if (tokenData.error === 'redirect_uri_mismatch') {
        errorMessage = 'Redirect URI mismatch. Please check your OAuth configuration.';
      }

      return NextResponse.json(
        {
          error: errorMessage,
          details: tokenData.error_description || tokenData.error || 'Unknown error',
          debug: { status: tokenResponse.status, receivedError: tokenData.error }
        },
        { status: tokenResponse.status }
      );
    }

    if (tokenData.access_token && tokenData.refresh_token) {
      return NextResponse.json({
        success: true,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresIn: tokenData.expires_in,
      });
    }

    return NextResponse.json(
      { error: 'Invalid token response from Google' },
      { status: 500 }
    );
  } catch (error: any) {
    console.error('Error in Google Drive token exchange:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error.message
      },
      { status: 500 }
    );
  }
}

