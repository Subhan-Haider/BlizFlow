import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';

/**
 * SendGrid Email Service
 * Handles email sending via SendGrid API
 */

class SendGridService {
  private apiKey: string | null = null;

  /**
   * Initialize SendGrid with API key
   */
  initialize(apiKey: string): void {
    this.apiKey = apiKey;
  }

  /**
   * Check if SendGrid is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Send email via SendGrid
   */
  async sendEmail(options: {
    to: string | string[];
    from: string;
    subject: string;
    html?: string;
    text?: string;
    attachments?: Array<{
      content: string;
      filename: string;
      type?: string;
      disposition?: string;
    }>;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.apiKey) {
      return {
        success: false,
        error: 'SendGrid API key not configured',
      };
    }

    try {
      // Dynamic import to avoid issues if package not installed
      const sgMail = await import('@sendgrid/mail');
      sgMail.default.setApiKey(this.apiKey);

      const msg: any = {
        to: Array.isArray(options.to) ? options.to : [options.to],
        from: options.from,
        subject: options.subject,
        html: options.html,
        text: options.text || (options.html ? options.html.replace(/<[^>]*>/g, '') : ''),
      };

      // Add attachments if provided
      if (options.attachments && options.attachments.length > 0) {
        msg.attachments = options.attachments.map(att => {
          // Ensure content is base64 string (not data URL)
          let content = att.content;
          if (content.startsWith('data:')) {
            // Remove data URL prefix if present
            content = content.replace(/^data:[^;]+;base64,/, '');
          }

          return {
            content: content,
            filename: att.filename,
            type: att.type || 'application/octet-stream',
            disposition: att.disposition || 'attachment',
          };
        });
      }

      const response = await sgMail.default.send(msg);

      if (response[0]?.statusCode === 202) {
        return {
          success: true,
          messageId: response[0]?.headers?.['x-message-id'] || 'sent',
        };
      } else {
        return {
          success: false,
          error: `SendGrid returned status ${response[0]?.statusCode}`,
        };
      }
    } catch (error: any) {
      console.error('SendGrid error:', error);

      // Check for sender identity error specifically
      let errorMessage = 'Failed to send email via SendGrid';
      if (error?.response?.body?.errors) {
        const errors = error.response.body.errors;
        for (const err of errors) {
          if (err.message && (err.message.includes('Sender Identity') || err.message.includes('verified Sender Identity'))) {
            errorMessage = err.message; // Return the specific error message
            break;
          }
        }
        // If no sender identity error found, use all error messages
        if (errorMessage === 'Failed to send email via SendGrid') {
          errorMessage = errors.map((e: any) => e.message).join(', ');
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Send invoice email via SendGrid
   */
  async sendInvoiceEmail(options: {
    to: string;
    from: string;
    invoiceNumber: string;
    invoice: any;
    subject?: string;
    html?: string;
    text?: string;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      // Generate invoice PDF if needed
      let attachments: any[] = [];

      if (options.invoice) {
        try {
          const { generateInvoiceHTML } = await import('@/lib/utils/invoice-pdf');
          const invoiceHTML = await generateInvoiceHTML(options.invoice);

          if (invoiceHTML) {
            // Convert HTML to base64 for SendGrid attachment
            // In production, you'd convert HTML to PDF first
            const base64Content = Buffer.from(invoiceHTML).toString('base64');

            attachments.push({
              content: base64Content,
              filename: `invoice-${options.invoiceNumber}.html`,
              type: 'text/html',
              disposition: 'attachment',
            });
          }
        } catch (error) {
          console.warn('Could not generate invoice attachment:', error);
        }
      }

      const subject = options.subject || `Invoice ${options.invoiceNumber} from BlizFlow`;
      const html = options.html || this.generateInvoiceEmailHTML(options.invoice, options.invoiceNumber);
      const text = options.text || html.replace(/<[^>]*>/g, '');

      return await this.sendEmail({
        to: options.to,
        from: options.from,
        subject,
        html,
        text,
        attachments,
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to send invoice email',
      };
    }
  }

  /**
   * Generate invoice email HTML template
   */
  private generateInvoiceEmailHTML(invoice: any, invoiceNumber: string): string {
    return renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="${emailStyles.heading}">Invoice ${invoiceNumber}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <p>Dear ${invoice.clientName || 'Customer'},</p>
              <p>Please find your invoice attached.</p>
              <div class="invoice-details" style="${emailStyles.panel}">
                <p><strong>Invoice Number:</strong> ${invoiceNumber}</p>
                <p><strong>Total Amount:</strong> $${invoice.total?.toFixed(2) || '0.00'}</p>
                <p><strong>Due Date:</strong> ${invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A'}</p>
              </div>
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
              <p>BlizFlow</p>
            </div>
          </div>
        `, `<style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #3b82f6; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9fafb; padding: 20px; }
            .invoice-details { background-color: white; padding: 15px; margin: 20px 0; border-radius: 8px; }
            .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }
          </style>`);
  }
}

const sendGridService = new SendGridService();
export default sendGridService;
