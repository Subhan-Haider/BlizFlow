import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthToken } from '@/lib/api-auth';
import { sendMailHubEmail } from '@/lib/mailhub';
import { buildInvoiceMailAttachments } from '@/lib/invoice-mail-attachments';

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
  }

  const { to, subject, html, text, invoice } = (await request.json().catch(() => null)) ?? {};
  if (typeof to !== 'string' || typeof subject !== 'string' || typeof html !== 'string' ||
      !to.trim() || !subject.trim() || !html.trim()) {
    return NextResponse.json({ error: 'Recipient, subject, and invoice email are required' }, { status: 400 });
  }

  if (invoice !== undefined && (!invoice || typeof invoice.invoiceNumber !== 'string' ||
      !invoice.invoiceNumber.trim() || !Array.isArray(invoice.lineItems))) {
    return NextResponse.json({ error: 'Invoice number and line items are required' }, { status: 400 });
  }

  try {
    const attachments = invoice ? await buildInvoiceMailAttachments(userId, invoice, html) : undefined;
    const result = await sendMailHubEmail({ to, subject, html, text, attachments });
    return NextResponse.json({ success: true, ...result, attachmentFiles: attachments?.map(file => file.filename) ?? [] });
  } catch (error) {
    console.error('Invoice email delivery failed:', error);
    const message = error instanceof Error ? error.message : 'Could not send invoice email';
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  }
}
