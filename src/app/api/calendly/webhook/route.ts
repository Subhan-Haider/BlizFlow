import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminDb } from '@/lib/firebase-admin';

const WEBHOOK_SIGNING_KEY = process.env.CALENDLY_WEBHOOK_SIGNING_KEY?.trim();

export async function POST(req: NextRequest) {
    if (!WEBHOOK_SIGNING_KEY) {
        return NextResponse.json({ error: 'Calendly webhook is not configured' }, { status: 503 });
    }
    try {
        const body = await req.text();
        const signature = req.headers.get('calendly-webhook-signature');

        if (!signature) {
            return NextResponse.json({ error: 'No signature' }, { status: 401 });
        }

        // Verify signature
        // Calendly signature format: t=<timestamp>,v1=<signature>
        const parts = signature.split(',');
        const timestamp = parts.find(p => p.startsWith('t='))?.split('=')[1];
        const hash = parts.find(p => p.startsWith('v1='))?.split('=')[1];

        if (!timestamp || !hash) {
            return NextResponse.json({ error: 'Invalid signature format' }, { status: 401 });
        }

        const signedPayload = `${timestamp}.${body}`;
        const expectedHash = crypto
            .createHmac('sha256', WEBHOOK_SIGNING_KEY)
            .update(signedPayload)
            .digest('hex');

        if (hash !== expectedHash) {
            console.error('Calendly webhook signature mismatch');
            return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
        }

        const payload = JSON.parse(body);
        const eventType = payload.event;
        const eventData = payload.payload;

        console.log(`Received Calendly event: ${eventType}`);

        // Log event to Firestore
        if (adminDb) {
            await adminDb.collection('calendlyEvents').add({
                eventType,
                eventData,
                receivedAt: new Date().toISOString(),
            });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Calendly webhook error:', error);
        return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
    }
}
