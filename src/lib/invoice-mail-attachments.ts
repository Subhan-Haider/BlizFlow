import { generateInvoiceHTML } from '@/lib/utils/invoice-pdf';
import 'server-only';
import { adminDb } from '@/lib/firebase-admin';
import type { MailHubAttachment } from '@/lib/mailhub';
import { generateInvoicePDFBuffer } from '@/lib/utils/server-pdf';

export async function buildInvoiceMailAttachments(
  userId: string,
  invoice: Parameters<typeof generateInvoicePDFBuffer>[0],
  html: string,
): Promise<MailHubAttachment[]> {
  const settings = await adminDb?.collection('users').doc(userId).collection('settings').doc('invoice').get();
  const format = settings?.data()?.emailFormat;
  const safeNumber = String(invoice.invoiceNumber || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 96);
  const filename = `Invoice-${safeNumber}`;
  const attachments: MailHubAttachment[] = [];

  if (format !== 'html') {
    const pdf = await generateInvoicePDFBuffer(invoice);
    attachments.push({ filename: `${filename}.pdf`, content: pdf.toString('base64'), contentType: 'application/pdf' });
  }

  if (format !== 'pdf') {
    attachments.push({
      filename: `${filename}.html`,
      content: Buffer.from(invoice.invoiceDesign ? await generateInvoiceHTML(invoice) : html, 'utf8').toString('base64'),
      contentType: 'text/html',
    });
  }

  return attachments;
}
