import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { code, redirectUri, userId } = await request.json();

        if (!code) {
            return NextResponse.json({ error: 'Code is required' }, { status: 400 });
        }

        const clientId = process.env.NEXT_PUBLIC_DROPBOX_APP_KEY || 'vckju4modo06xs9';
        const clientSecret = process.env.DROPBOX_APP_SECRET || '2fut9ggnp32hrqe';

        const params = new URLSearchParams();
        params.append('code', code);
        params.append('grant_type', 'authorization_code');
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        params.append('redirect_uri', redirectUri);

        const response = await fetch('https://api.dropbox.com/oauth2/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params,
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('Dropbox Token Error:', data);
            return NextResponse.json({ error: data.error_description || data.error || 'Failed to exchange token' }, { status: response.status });
        }

        // Usually we would save to Firestore here if we had admin access or return to client to save
        // To keep it consistent with the existing Google Drive pattern, we'll return the tokens 
        // and let the client service save them (since the client already has the Firestore connection).

        return NextResponse.json({
            success: true,
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            uid: data.uid,
            account_id: data.account_id
        });

    } catch (error: any) {
        console.error('Dropbox API Route Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
