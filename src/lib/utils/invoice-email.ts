/**
 * Invoice Email Utility
 * Generates email content and sends invoices to customers
 */

interface InvoiceData {
  invoiceNumber: string;
  clientName: string;
  clientEmail?: string;
  issueDate: string;
  dueDate: string;
  status: string;
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountAmount?: number;
  subtotalAfterDiscount?: number;
  taxRate?: number;
  isTaxFree?: boolean;
  tax: number;
  total: number;
  logoUrl?: string | null;
  notes?: string;
  // Company information
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  companyTaxId?: string;
  // Customer information
  customerName?: string;
  customerCompany?: string;
  customerAddress?: string;
  customerPhone?: string;
}

export function generateInvoiceEmailHTML(invoice: InvoiceData): string {
  const lineItemsHTML = invoice.lineItems.map(item => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">${item.description}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">$${Number(item.unitPrice || 0).toFixed(2)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">$${Number(item.total || 0).toFixed(2)}</td>
    </tr>
  `).join('');

  // Safe date formatter for Firestore Timestamps or strings
  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    try {
      const d = date.toDate ? date.toDate() : new Date(date);
      return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) {
      return 'N/A';
    }
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h1 style="color: #2c3e50; margin: 0;">Invoice ${invoice.invoiceNumber}</h1>
  </div>

  <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <p>Dear ${invoice.clientName},</p>
    
    <p>Please find attached your invoice <strong>#${invoice.invoiceNumber}</strong>.</p>

    <div style="margin: 20px 0; padding: 15px; background: #f9f9f9; border-left: 4px solid #3498db;">
      <p style="margin: 5px 0;"><strong>Issue Date:</strong> ${formatDate(invoice.issueDate)}</p>
      <p style="margin: 5px 0;"><strong>Due Date:</strong> ${formatDate(invoice.dueDate)}</p>
      <p style="margin: 5px 0;"><strong>Total Amount:</strong> <span style="font-size: 18px; color: #2c3e50;">$${Number(invoice.total || 0).toFixed(2)}</span></p>
    </div>

    <h3 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">Invoice Details</h3>
    
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <thead>
        <tr style="background: #2c3e50; color: white;">
          <th style="padding: 12px; text-align: left;">Description</th>
          <th style="padding: 12px; text-align: center;">Qty</th>
          <th style="padding: 12px; text-align: right;">Unit Price</th>
          <th style="padding: 12px; text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${lineItemsHTML}
      </tbody>
    </table>

    <div style="text-align: right; margin-top: 20px;">
      <table style="margin-left: auto; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 15px; text-align: right; font-weight: bold;">Subtotal:</td>
          <td style="padding: 8px 15px; text-align: right;">$${Number(invoice.subtotal || 0).toFixed(2)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 15px; text-align: right; font-weight: bold;">Tax:</td>
          <td style="padding: 8px 15px; text-align: right;">$${Number(invoice.tax || 0).toFixed(2)}</td>
        </tr>
        <tr style="background: #2c3e50; color: white;">
          <td style="padding: 12px 15px; text-align: right; font-weight: bold; font-size: 18px;">Total:</td>
          <td style="padding: 12px 15px; text-align: right; font-weight: bold; font-size: 18px;">$${Number(invoice.total || 0).toFixed(2)}</td>
        </tr>
      </table>
    </div>

    ${invoice.notes ? `
      <div style="margin-top: 20px; padding: 15px; background: #f9f9f9; border-left: 4px solid #3498db;">
        <strong>Notes:</strong>
        <p style="margin: 5px 0;">${invoice.notes}</p>
      </div>
    ` : ''}

    <div style="margin-top: 30px; padding: 15px; background: #ecf0f1; border-radius: 4px;">
      <p style="margin: 0;"><strong>Payment Instructions:</strong></p>
      <p style="margin: 5px 0;">Please make payment by the due date. If you have any questions about this invoice, please contact us.</p>
    </div>

    <p style="margin-top: 30px;">Thank you for your business!</p>
    
    <p>Best regards,<br>BlizFlow Team</p>
  </div>

  <div style="text-align: center; margin-top: 20px; color: #7f8c8d; font-size: 12px;">
    <p>This is an automated email from BlizFlow Business Management System.</p>
  </div>
</body>
</html>
  `;
}

export function generateInvoiceEmailText(invoice: InvoiceData): string {
  return `
Invoice ${invoice.invoiceNumber}

Dear ${invoice.clientName},

Please find your invoice details below:

Issue Date: ${new Date(invoice.issueDate).toLocaleDateString()}
Due Date: ${new Date(invoice.dueDate).toLocaleDateString()}

Items:
${invoice.lineItems.map(item =>
    `- ${item.description}: ${item.quantity} x $${Number(item.unitPrice || 0).toFixed(2)} = $${Number(item.total || 0).toFixed(2)}`
  ).join('\n')}

Subtotal: $${Number(invoice.subtotal || 0).toFixed(2)}
Tax: $${Number(invoice.tax || 0).toFixed(2)}
Total: $${Number(invoice.total || 0).toFixed(2)}

${invoice.notes ? `Notes: ${invoice.notes}\n` : ''}

Thank you for your business!

Best regards,
BlizFlow Team
  `.trim();
}

export async function sendInvoiceEmail(
  invoice: InvoiceData,
  senderEmail: string,
  useAI: boolean = true,
  customInstructions?: string
): Promise<boolean> {
  if (!invoice.clientEmail) {
    throw new Error('Client email is required to send invoice');
  }

  if (!senderEmail) {
    throw new Error('Sender email is required');
  }

  let subject: string;
  let html: string;
  let text: string;

  // Use AI to generate email content if enabled
  if (useAI) {
    try {
      const { generateAIEmailContent } = await import('@/lib/utils/ai-email');
      const aiContent = await generateAIEmailContent(invoice, customInstructions);
      subject = aiContent.subject;
      html = aiContent.html;
      text = aiContent.body;
    } catch (aiError: any) {
      // Silently fallback to default email if AI fails
      // This ensures email sending always works
      if (!aiError.message?.includes('AI_UNAVAILABLE')) {
        console.warn('AI email generation unavailable, using default template:', aiError.message);
      }
      subject = `Invoice ${invoice.invoiceNumber} from BlizFlow`;
      html = generateInvoiceEmailHTML(invoice); // This function is defined below
      text = generateInvoiceEmailText(invoice); // This function is defined below
    }
  } else {
    // Use default email template
    subject = `Invoice ${invoice.invoiceNumber} from BlizFlow`;
    html = generateInvoiceEmailHTML(invoice);
    text = generateInvoiceEmailText(invoice);
  }

  // Get user's email format preference
  // Note: This will be handled server-side in the API route
  // We'll pass userId if available, otherwise the API will use default
  let userId: string | undefined;
  try {
    if (typeof window !== 'undefined') {
      const { auth } = await import('@/firebase');
      userId = auth.currentUser?.uid;
    }
  } catch (error) {
    console.warn('Could not get user ID:', error);
  }

  try {
    const response = await fetch('/api/send-invoice-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: senderEmail,
        to: invoice.clientEmail,
        subject,
        html,
        text,
        invoiceNumber: invoice.invoiceNumber,
        invoice: invoice, // Include invoice data for PDF attachment
        userId: userId, // Pass userId so API can fetch user's format preference
      }),
    });

    if (!response.ok) {
      const error = await response.json();

      // Check if it's a fallback scenario
      if (error.fallback) {
        // Return false to trigger mailto fallback
        return false;
      }

      throw new Error(error.error || error.message || 'Failed to send email');
    }

    const result = await response.json();

    // Check if server returned fallback message
    if (result.fallback) {
      return false; // Trigger mailto fallback
    }

    return true;
  } catch (error: any) {
    console.error('Error sending invoice email:', error);
    throw error;
  }
}

export function createMailtoLink(invoice: InvoiceData, senderEmail?: string): string {
  if (!invoice.clientEmail) {
    throw new Error('Client email is required');
  }

  const subject = encodeURIComponent(`Invoice ${invoice.invoiceNumber} from BlizFlow`);
  const body = encodeURIComponent(generateInvoiceEmailText(invoice));

  // Add sender email in CC if provided (some email clients support this)
  let mailtoLink = `mailto:${invoice.clientEmail}?subject=${subject}&body=${body}`;

  return mailtoLink;
}

