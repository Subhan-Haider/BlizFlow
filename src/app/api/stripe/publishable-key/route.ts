import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET() {
  try {
    const settings = await adminDb?.collection('systemSettings').doc('api').get();
    const key = settings?.data()?.stripePublishableKey;
    if (typeof key === 'string' && /^pk_(?:test|live)_[A-Za-z0-9_]+$/.test(key)) {
      return NextResponse.json({ publishableKey: key });
    }
  } catch {
    console.warn('Could not load Stripe publishable key.');
  }
  return NextResponse.json({ error: 'Stripe publishable key is unavailable' }, { status: 503 });
}
