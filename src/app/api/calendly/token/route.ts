import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
    try {
        const { code, redirectUri, userId } = await request.json();

        if (!code || !userId) {
            return NextResponse.json(
                { error: 'Code and User ID are required' },
                { status: 400 }
            );
        }

        const clientId = process.env.CALENDLY_CLIENT_ID || 'XhTthl3NEfLoR3Orr3flddOndZYoJmYwr-B1jHoAhCg';
        const clientSecret = process.env.CALENDLY_CLIENT_SECRET || 'CFdsDKcwTLucpNdREz67tlbmq2AmUawZEVSidMMfjiI';

        if (!clientSecret) {
            console.error('Calendly Client Secret is not configured');
            return NextResponse.json(
                { error: 'Calendly integration is not properly configured.' },
                { status: 500 }
            );
        }

        const tokenResponse = await fetch('https://auth.calendly.com/oauth/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
            }),
        });

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok) {
            console.error('Calendly OAuth token exchange error:', tokenData);
            return NextResponse.json(
                {
                    error: 'Failed to exchange authorization code',
                    details: tokenData.error_description || tokenData.error || 'Unknown error'
                },
                { status: tokenResponse.status }
            );
        }

        // Store tokens in Firestore using adminDb
        if (adminDb) {
            await adminDb.collection('users').doc(userId).collection('settings').doc('calendly').set({
                accessToken: tokenData.access_token,
                refreshToken: tokenData.refresh_token,
                expiresAt: Date.now() + (tokenData.expires_in * 1000),
                organisation: tokenData.organisation,
                owner: tokenData.owner,
                updatedAt: new Date().toISOString(),
            }, { merge: true });
        }

        return NextResponse.json({
            success: true,
            organisation: tokenData.organisation,
            owner: tokenData.owner,
        });
    } catch (error: any) {
        console.error('Error in Calendly token exchange:', error);
        return NextResponse.json(
            { error: 'Internal server error', details: error.message },
            { status: 500 }
        );
    }
}
