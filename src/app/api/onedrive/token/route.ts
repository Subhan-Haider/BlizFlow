import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { code, redirectUri } = await request.json();

        if (!code) {
            return NextResponse.json({ error: 'Code is required' }, { status: 400 });
        }

        const clientId = process.env.ONEDRIVE_CLIENT_ID || 'b35fc88a-45fe-4518-9fe4-b055c715be69';
        const clientSecret = process.env.ONEDRIVE_CLIENT_SECRET || 'EV68Q~lZaM5-PVkqFADSokDviz1dcZYiyFyL6bEh';
        const tenantId = process.env.ONEDRIVE_TENANT_ID || '310d15b8-2222-453f-ab8b-f44e21b1ad66';

        const params = new URLSearchParams();
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        params.append('code', code);
        params.append('redirect_uri', redirectUri);
        params.append('grant_type', 'authorization_code');

        const response = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params,
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('OneDrive Token Error:', data);
            return NextResponse.json({
                error: data.error_description || data.error || 'Failed to exchange token',
                details: data.error_codes
            }, { status: response.status });
        }

        return NextResponse.json({
            success: true,
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            expires_in: data.expires_in,
            token_type: data.token_type,
            scope: data.scope,
        });

    } catch (error: any) {
        console.error('OneDrive API Route Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
