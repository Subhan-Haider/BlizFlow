import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthToken } from '@/lib/api-auth';
import { sendMailHubEmail } from '@/lib/mailhub';

export async function POST(request: NextRequest) {
  if (!(await verifyAuthToken(request))) {
    return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
  }

  const { to, subject, html, text } = await request.json().catch(() => ({}));
  if (typeof to !== 'string' || typeof subject !== 'string' || typeof html !== 'string' ||
      !to.trim() || !subject.trim() || !html.trim()) {
    return NextResponse.json({ error: 'Recipient, subject, and invoice email are required' }, { status: 400 });
  }

  try {
    const result = await sendMailHubEmail({ to, subject, html, text });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('Invoice email delivery failed:', error);
    const message = error instanceof Error ? error.message : 'Could not send invoice email';
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  }
}
