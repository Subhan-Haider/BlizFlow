import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { shouldUseMailHub, sendMailHubEmail } from '@/lib/mailhub';
import { verifyAuthToken } from '@/lib/api-auth';
import { buildInvoiceMailAttachments } from '@/lib/invoice-mail-attachments';
import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import nodemailer from 'nodemailer';

const smtpConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'pcsome6@gmail.com',
    pass: process.env.SMTP_PASS || '',
  },
};

export async function POST(request: NextRequest) {
  try {
    const userId = shouldUseMailHub() ? await verifyAuthToken(request) : null;
    if (shouldUseMailHub() && !userId) {
      return NextResponse.json({ error: 'Sign in to send email' }, { status: 401 });
    }
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json(
        { error: 'Invoice ID is required' },
        { status: 400 }
      );
    }

    // Get invoice from Firestore
    const invoiceDoc = await getDoc(doc(db, 'invoices', invoiceId));

    if (!invoiceDoc.exists()) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    const invoice = invoiceDoc.data();
    if (userId && invoice.userId !== userId) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }
    const recipientEmail = invoice.userEmail || invoice.customerEmail;

    if (!recipientEmail) {
      return NextResponse.json(
        { error: 'No email address found for invoice recipient' },
        { status: 400 }
      );
    }



    // Generate invoice HTML
    const invoiceHtml = renderPremiumEmail(`
          <div class="header" style="${emailStyles.header}">
            <h1 style="${emailStyles.heading}">Invoice ${invoice.invoiceNumber}</h1>
          </div>

          <div class="invoice-details" style="${emailStyles.panel}">
            <p><strong>Customer:</strong> ${invoice.customerName || 'N/A'}</p>
            <p><strong>Date:</strong> ${invoice.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</p>
            ${invoice.dueDate ? `<p><strong>Due Date:</strong> ${invoice.dueDate.toDate?.()?.toLocaleDateString() || 'N/A'}</p>` : ''}
            <p><strong>Status:</strong> ${invoice.status}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${(invoice.items || []).map((item: any) => `
                <tr>
                  <td>${item.description || 'N/A'}</td>
                  <td>${item.quantity || 0}</td>
                  <td>$${(item.price || 0).toFixed(2)}</td>
                  <td>$${(item.total || 0).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="total">
            <p>Subtotal: $${(invoice.subtotal || 0).toFixed(2)}</p>
            <p>Tax: $${(invoice.tax || 0).toFixed(2)}</p>
            <p style="font-size: 20px; color: #007bff;">Total: $${(invoice.total || 0).toFixed(2)}</p>
          </div>

          <p>Thank you for your business!</p>

          <p>If you have any questions about this invoice, please contact us.</p>
        `, `<style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              border-bottom: 2px solid #007bff;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .invoice-details {
              background-color: #f8f9fa;
              padding: 20px;
              border-radius: 5px;
              margin-bottom: 20px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            th, td {
              padding: 12px;
              text-align: left;
              border-bottom: 1px solid #ddd;
            }
            th {
              background-color: #007bff;
              color: white;
            }
            .total {
              text-align: right;
              margin-top: 20px;
              font-size: 18px;
              font-weight: bold;
            }
            .button {
              display: inline-block;
              padding: 12px 24px;
              background-color: #007bff;
              color: white;
              text-decoration: none;
              border-radius: 5px;
              margin-top: 20px;
            }
          </style>`);

    // Send email
    const mailOptions = {
      from: process.env.SMTP_USER || 'info@santabox.shop',
      to: recipientEmail,
      subject: `Invoice ${invoice.invoiceNumber} - ${invoice.customerName || 'Invoice'}`,
      html: invoiceHtml,
      text: `Invoice ${invoice.invoiceNumber}\n\nCustomer: ${invoice.customerName || 'N/A'}\nTotal: $${(invoice.total || 0).toFixed(2)}\n\nThank you for your business!`,
    };

    if (userId) {
      const attachments = await buildInvoiceMailAttachments(userId, {
        ...invoice,
        invoiceNumber: String(invoice.invoiceNumber || invoiceId),
        clientName: invoice.customerName || '',
        issueDate: invoice.createdAt,
        dueDate: invoice.dueDate,
        status: invoice.status,
        subtotal: Number(invoice.subtotal || 0),
        tax: Number(invoice.tax || 0),
        total: Number(invoice.total || 0),
        lineItems: (invoice.items || []).map((item: {description?: string; quantity?: number; price?: number; total?: number}) => ({
          description: item.description || '',
          quantity: Number(item.quantity || 0),
          unitPrice: Number(item.price || 0),
          total: Number(item.total || 0),
        })),
      }, invoiceHtml);
      await sendMailHubEmail({ ...mailOptions, attachments });
    } else {
      await nodemailer.createTransport(smtpConfig).sendMail(mailOptions);
    }

    // Update invoice status to 'sent' if it was 'draft'
    if (invoice.status === 'draft') {
      await updateDoc(doc(db, 'invoices', invoiceId), {
        status: 'sent',
        sentAt: new Date().toISOString(),
      });
    }

    // Send notification to owner about invoice sent
    try {
      const pushNotificationService = (await import('@/services/pushNotificationService')).default;
      const ownerId = invoice.userId || invoice.ownerId;
      if (ownerId) {
        await pushNotificationService.sendNotification({
          userId: ownerId,
          title: '📧 Invoice Sent',
          body: `Invoice ${invoice.invoiceNumber} sent to ${invoice.customerName || recipientEmail}`,
          icon: '/icons/icon-192x192.png',
          url: `/invoices/${invoiceId}`,
          tag: 'invoice_sent',
          type: 'invoice',
          requireInteraction: false,
        });
      }
    } catch (notificationError) {
      console.error('Failed to send invoice sent notification:', notificationError);
      // Don't fail if notification fails
    }

    return NextResponse.json({
      success: true,
      message: 'Invoice email sent successfully',
    });
  } catch (error: any) {
    console.error('Email sending error:', error);
    return NextResponse.json(
      { error: 'Failed to send invoice email', details: error.message },
      { status: 500 }
    );
  }
}

