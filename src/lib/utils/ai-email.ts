/**
 * AI Email Generation Utility
 * Uses AI to generate professional email content for invoices
 */

import { callOpenRouter } from '@/lib/api/openrouter';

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

export async function generateAIEmailContent(
  invoice: InvoiceData,
  customInstructions?: string
): Promise<{ subject: string; body: string; html: string }> {
  try {
    // Safe date formatter for Firestore Timestamps or strings
    const formatDate = (date: any) => {
      if (!date) return 'N/A';
      try {
        const d = date.toDate ? date.toDate() : new Date(date);
        return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString();
      } catch (e) {
        return 'N/A';
      }
    };

    // Prepare invoice summary for AI
    const invoiceSummary = `
Invoice Number: ${invoice.invoiceNumber || 'N/A'}
Client: ${invoice.clientName || 'Valued Client'}
Issue Date: ${formatDate(invoice.issueDate)}
Due Date: ${formatDate(invoice.dueDate)}
Total Amount: $${Number(invoice.total || 0).toFixed(2)}
Status: ${invoice.status || 'Sent'}

Line Items:
${invoice.lineItems.map(item =>
      `- ${item.description}: ${item.quantity} x $${Number(item.unitPrice || 0).toFixed(2)} = $${Number(item.total || 0).toFixed(2)}`
    ).join('\n')}

Subtotal: $${Number(invoice.subtotal || 0).toFixed(2)}
Tax: $${Number(invoice.tax || 0).toFixed(2)}
Total: $${Number(invoice.total || 0).toFixed(2)}
${invoice.notes ? `\nNotes: ${invoice.notes}` : ''}
    `.trim();

    // Create AI prompt
    const prompt = customInstructions
      ? `${customInstructions}\n\nInvoice Details:\n${invoiceSummary}\nSender Name: ${invoice.companyName || 'BlizFlow Team'}`
      : `Write a professional, friendly email to send an invoice to a client. The email should:
- Be professional but warm and friendly
- Clearly state the invoice number and total amount
- Mention the due date
- Include a brief summary of what's being invoiced
- Be concise (2-3 short paragraphs)
- End with a professional closing
- IMPORTANT: DO NOT use placeholders like [Client Name] or [Your Name]. Use the exact Client name provided below, and use the Sender Name provided below for the closing.
- IMPORTANT: DO NOT provide variations, options, or extra text. Provide exactly ONE final email.
- IMPORTANT: DO NOT use any placeholders like [Your Position], [Contact Information], or [Company Name]. Just sign off with the Sender Name.

Invoice Details:
${invoiceSummary}
Sender Name: ${invoice.companyName || 'BlizFlow Team'}

Generate both:
1. A subject line (keep it short and clear, do not use markdown formatting like asterisks)
2. The email body (professional but friendly tone)`;

    const messages = [
      {
        role: 'system' as const,
        content: 'You are an automated email generator. You MUST output ONLY the final email text. NEVER provide variations, options, or explanatory text. NEVER use placeholders like [Name] or [Company] - use the provided data directly.',
      },
      {
        role: 'user' as const,
        content: prompt,
      },
    ];

    // Call AI to generate email
    let aiResponse: string;
    try {
      aiResponse = await callOpenRouter(messages, 'google/gemini-2.0-flash-lite-preview-02-05:free');
    } catch (aiError: any) {
      // Fallback to default email content
      console.warn('[AI Email] OpenRouter failed, using default template:', aiError.message);
      return {
        subject: `Invoice ${invoice.invoiceNumber} from BlizFlow`,
        body: `Dear ${invoice.clientName},\n\nPlease find attached your invoice #${invoice.invoiceNumber} for $${Number(invoice.total || 0).toFixed(2)}.\n\nDue Date: ${new Date(invoice.dueDate).toLocaleDateString()}\n\nThank you for your business!\n\nBest regards,\nBlizFlow Team`,
        html: generateFallbackEmailHTML(invoice),
      };
    }

    try {
    } catch (routerError: any) {
      // If authentication fails, silently fallback to default email
      // Don't log or throw - just return default content
      if (routerError.message === 'OPENROUTER_AUTH_FAILED' ||
        routerError.message?.includes('OPENROUTER_AUTH_FAILED') ||
        routerError.message?.includes('authentication') ||
        routerError.message?.includes('401') ||
        routerError.message?.includes('auth')) {
        // Return default email content without throwing
        return {
          subject: `Invoice ${invoice.invoiceNumber} from BlizFlow`,
          body: `Dear ${invoice.clientName},\n\nPlease find attached your invoice #${invoice.invoiceNumber} for $${Number(invoice.total || 0).toFixed(2)}.\n\nDue Date: ${new Date(invoice.dueDate).toLocaleDateString()}\n\nThank you for your business!\n\nBest regards,\nBlizFlow Team`,
          html: generateFallbackEmailHTML(invoice),
        };
      }
      // For other errors, also fallback silently
      return {
        subject: `Invoice ${invoice.invoiceNumber} from BlizFlow`,
        body: `Dear ${invoice.clientName},\n\nPlease find attached your invoice #${invoice.invoiceNumber} for $${Number(invoice.total || 0).toFixed(2)}.\n\nDue Date: ${new Date(invoice.dueDate).toLocaleDateString()}\n\nThank you for your business!\n\nBest regards,\nBlizFlow Team`,
        html: generateFallbackEmailHTML(invoice),
      };
    }

    // Parse AI response to extract subject and body
    let subject = `Invoice ${invoice.invoiceNumber} from BlizFlow`;
    let body = aiResponse;

    // Try to extract subject if AI included it
    const subjectMatch = aiResponse.match(/Subject[:\s]+(.+?)(?:\n|$)/i) ||
      aiResponse.match(/^Subject: (.+)$/im);
    if (subjectMatch) {
      subject = subjectMatch[1].trim();
      body = aiResponse.replace(/Subject[:\s]+.+?(\n|$)/i, '').trim();
    }

    // Split if AI provided both subject and body
    const parts = aiResponse.split(/\n\n+/);
    if (parts.length >= 2 && parts[0].toLowerCase().includes('subject')) {
      subject = parts[0].replace(/subject[:\s]+/i, '').trim();
      body = parts.slice(1).join('\n\n');
    }

    // Clean up subject line (remove markdown formatting like asterisks or quotes)
    subject = subject.replace(/^\*+|\*+$/g, '').replace(/^"|"$/g, '').trim();
    // In case the AI still included ** inside
    subject = subject.replace(/\*\*/g, '');
    
    // Clean up body (remove placeholders and markdown bold)
    body = body.replace(/\[Client\]|\[Client Name\]/gi, invoice.clientName);
    body = body.replace(/\[Your Name\]|\[Sender Name\]/gi, invoice.companyName || 'BlizFlow Team');
    body = body.replace(/\[(?:Your )?Company Name\]/gi, invoice.companyName || 'BlizFlow Team');
    body = body.replace(/\[(?:Your )?Position\]\n?/gi, '');
    body = body.replace(/\[Contact Information\]\n?/gi, '');
    body = body.replace(/\[brief description.*?\]/gi, 'our recent services');
    body = body.replace(/\*\*(?:Optional Variation|Alternative|Option).*?\*\*/gi, '');
    body = body.replace(/\*\*/g, '');

    // Generate HTML version
    const html = generateEmailHTML(body, invoice);

    return {
      subject: subject || `Invoice ${invoice.invoiceNumber} from BlizFlow`,
      body: body || `Dear ${invoice.clientName},\n\nPlease find attached invoice #${invoice.invoiceNumber} for $${Number(invoice.total || 0).toFixed(2)}.\n\nThank you for your business!`,
      html,
    };
  } catch (error: any) {
    // Silently fallback to default email if AI fails
    // This ensures email sending always works even if AI is unavailable
    // No console logging - completely silent fallback
    return {
      subject: `Invoice ${invoice.invoiceNumber} from BlizFlow`,
      body: `Dear ${invoice.clientName},\n\nPlease find attached your invoice #${invoice.invoiceNumber} for $${Number(invoice.total || 0).toFixed(2)}.\n\nDue Date: ${new Date(invoice.dueDate).toLocaleDateString()}\n\nThank you for your business!\n\nBest regards,\nBlizFlow Team`,
      html: generateFallbackEmailHTML(invoice),
    };
  }
}

// Generate HTML email from body text
function generateEmailHTML(body: string, invoice: InvoiceData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    ${body.split('\n').map(paragraph => {
    if (paragraph.trim()) {
      return `<p style="margin: 15px 0;">${paragraph.trim()}</p>`;
    }
    return '';
  }).join('')}
    
    <div style="margin-top: 30px; padding: 15px; background: #f9f9f9; border-left: 4px solid #3498db; border-radius: 4px;">
      <p style="margin: 5px 0;"><strong>Invoice Summary:</strong></p>
      <p style="margin: 5px 0;">Invoice #${invoice.invoiceNumber}</p>
      <p style="margin: 5px 0;">Total Amount: <strong style="font-size: 18px; color: #2c3e50;">$${Number(invoice.total || 0).toFixed(2)}</strong></p>
      <p style="margin: 5px 0;">Due Date: ${new Date(invoice.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>

    <p style="margin-top: 30px;">Thank you for your business!</p>
    
    <p>Best regards,<br>${invoice.companyName || 'BlizFlow'} Team</p>
  </div>

  <div style="text-align: center; margin-top: 20px; color: #7f8c8d; font-size: 12px;">
    <p>This is an automated email from ${invoice.companyName || 'BlizFlow'} Business Management System.</p>
    <p><em>Please see the attached files for complete details.</em></p>
  </div>
</body>
</html>
  `.trim();
}

// Fallback HTML generator (simplified version)
function generateFallbackEmailHTML(invoice: InvoiceData): string {
  const lineItemsHTML = invoice.lineItems.map(item => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">${item.description}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">$${Number(item.unitPrice || 0).toFixed(2)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">$${Number(item.total || 0).toFixed(2)}</td>
    </tr>
  `).join('');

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
      <p style="margin: 5px 0;"><strong>Issue Date:</strong> ${new Date(invoice.issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <p style="margin: 5px 0;"><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <p style="margin: 5px 0;"><strong>Total Amount:</strong> <span style="font-size: 18px; color: #2c3e50;">$${Number(invoice.total || 0).toFixed(2)}</span></p>
    </div>

    <p style="margin-top: 30px;">Thank you for your business!</p>
    
    <p>Best regards,<br>BlizFlow Team</p>
  </div>

  <div style="text-align: center; margin-top: 20px; color: #7f8c8d; font-size: 12px;">
    <p>This is an automated email from BlizFlow Business Management System.</p>
    <p><em>Please see attached invoice PDF for complete details.</em></p>
  </div>
</body>
</html>
  `;
}

