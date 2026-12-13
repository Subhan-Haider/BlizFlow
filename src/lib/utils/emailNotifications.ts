import { DOMAIN_CONFIG } from '@/config/domain';
import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { emailRequest } from '@/lib/email-request';
/**
 * Centralized Email Notification Utility
 * Provides easy-to-use functions for sending email notifications throughout the app
 */

export type EmailNotificationType =
  | 'invoice_created'
  | 'invoice_updated'
  | 'invoice_paid'
  | 'invoice_cancelled'
  | 'invoice_overdue'
  | 'payment_received'
  | 'payment_failed'
  | 'order_created'
  | 'order_confirmed'
  | 'order_shipped'
  | 'order_delivered'
  | 'order_cancelled'
  | 'client_created'
  | 'client_updated'
  | 'expense_created'
  | 'expense_approved'
  | 'expense_rejected'
  | 'project_created'
  | 'project_updated'
  | 'project_status_changed'
  | 'ticket_created'
  | 'ticket_status_changed'
  | 'ticket_message_added'
  | 'attendance_checkin'
  | 'attendance_checkout'
  | 'store_visit'
  | 'new_store_order';

interface EmailNotificationData {
  to: string | string[];
  subject?: string;
  variables?: Record<string, any>;
  customHtml?: string;
  attachments?: Array<{
    filename: string;
    content: string;
    contentType: string;
    encoding?: string;
  }>;
}

/**
 * Send email notification via API route
 */
/**
 * Replace variables in a template string
 */
function replaceVariables(template: string, variables: Record<string, any>): string {
  let result = template;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    result = result.replace(regex, String(value || ''));
  });
  return result;
}

async function sendEmailNotification(
  type: EmailNotificationType,
  data: EmailNotificationData
): Promise<{ success: boolean; error?: string }> {
  try {
    const variables = {
      companyName: 'BlizFlow',
      ...(data.variables || {})
    };
    const defaultSubject = getDefaultSubject(type);
    const subject = data.subject || replaceVariables(defaultSubject, variables);

    const response = await emailRequest('/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        purpose: 'notifications',
        to: Array.isArray(data.to) ? data.to.join(', ') : data.to,
        from: 'noreply@blizflow.online',
        subject: subject,
        html: data.customHtml || getDefaultHtml(type, variables),
        attachments: data.attachments || [],
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || 'Failed to send email');
    }

    if (result.skipped) {
      console.warn('Email notification skipped:', result.message);
      return { success: true, error: 'skipped' };
    }

    return { success: true };
  } catch (error: any) {
    console.error(`Failed to send ${type} email notification:`, error);
    return { success: false, error: error.message || 'Failed to send email' };
  }
}

/**
 * Get default subject for notification type
 */
function getDefaultSubject(type: EmailNotificationType): string {
  const subjects: Record<EmailNotificationType, string> = {
    invoice_created: 'New Invoice from {{companyName}}',
    invoice_updated: 'Invoice Updated - {{invoiceNumber}}',
    invoice_paid: 'Payment Received - Invoice {{invoiceNumber}}',
    invoice_cancelled: 'Invoice Cancelled - {{invoiceNumber}}',
    invoice_overdue: 'Overdue Invoice - {{invoiceNumber}}',
    payment_received: 'Payment Received - {{amount}}',
    payment_failed: 'Payment Failed - {{invoiceNumber}}',
    order_created: 'Order Confirmation - {{orderNumber}}',
    order_confirmed: 'Order Confirmed - {{orderNumber}}',
    order_shipped: 'Your Order Has Shipped - {{orderNumber}}',
    order_delivered: 'Your Order Has Been Delivered! - {{orderNumber}}',
    order_cancelled: 'Order Cancelled - {{orderNumber}}',
    client_created: 'Welcome to {{companyName}}',
    client_updated: 'Your Account Has Been Updated',
    expense_created: 'New Expense Submitted',
    expense_approved: 'Expense Approved',
    expense_rejected: 'Expense Rejected',
    project_created: 'New Project: {{projectName}}',
    project_updated: 'Project Updated: {{projectName}}',
    project_status_changed: 'Project Status Changed: {{projectName}}',
    ticket_created: 'Support Ticket Created - #{{ticketId}}',
    ticket_status_changed: 'Ticket Status Updated - #{{ticketId}}',
    ticket_message_added: 'New Message on Ticket #{{ticketId}}',
    attendance_checkin: 'Check-In Confirmed',
    attendance_checkout: 'Check-Out Confirmed',
    store_visit: 'New Visitor in Your Store: {{pageName}}',
    new_store_order: 'New Order Received! - {{orderNumber}}',
  };

  return subjects[type] || 'Notification from BlizFlow';
}

/**
 * Get default HTML template for notification type
 */
function getDefaultHtml(type: EmailNotificationType, variables: Record<string, any>): string {
  const appUrl = DOMAIN_CONFIG.BASE_URL;

  const companyName = variables.companyName || 'BlizFlow';
  const baseTemplate = renderPremiumEmail(`
      <div class="container" style="${emailStyles.container}">
        <div class="header" style="${emailStyles.header}">
          <h1 style="${emailStyles.heading}">{{title}}</h1>
        </div>
        <div class="content" style="${emailStyles.content}">
          {{body}}
        </div>
        <div class="footer" style="${emailStyles.footer}">
          <p>This is an automated email from ${companyName}.</p>
          <p>If you have any questions, please contact support.</p>
        </div>
      </div>
    `, `<style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #047857 0%, #115e59 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; padding: 12px 30px; background: #047857; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        .info-box { background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0; border-radius: 4px; }
        .success-box { background: #e8f5e9; border-left: 4px solid #4caf50; padding: 15px; margin: 20px 0; border-radius: 4px; }
        .warning-box { background: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; margin: 20px 0; border-radius: 4px; }
        .error-box { background: #ffebee; border-left: 4px solid #f44336; padding: 15px; margin: 20px 0; border-radius: 4px; }
      </style>`, String(companyName));

  // Replace variables in template
  let html = baseTemplate;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    html = html.replace(regex, String(value || ''));
  });

  // Get specific content based on type
  const { title, body } = getNotificationContent(type, variables, appUrl);
  html = html.replace('{{title}}', title);
  html = html.replace('{{body}}', body);

  return html;
}

/**
 * Get notification content based on type
 */
function getNotificationContent(
  type: EmailNotificationType,
  variables: Record<string, any>,
  appUrl: string
): { title: string; body: string } {
  const name = variables.name || variables.customerName || 'there';
  const invoiceNumber = variables.invoiceNumber || '';
  const orderNumber = variables.orderNumber || '';
  const amount = variables.amount ? `$${parseFloat(variables.amount).toFixed(2)}` : '';
  const projectName = variables.projectName || '';
  const ticketId = variables.ticketId || '';

  switch (type) {
    case 'invoice_created':
      let publicInvoiceLink = `${appUrl}/invoices`;
      let downloadLink = '';
      if (variables.invoiceId && variables.userId) {
        try {
          const token = btoa(`${variables.userId}:${variables.invoiceId}`);
          publicInvoiceLink = `${appUrl}/invoices/public/${variables.invoiceId}?token=${token}`;
          downloadLink = `${appUrl}/api/public/invoices/${variables.invoiceId}/download?token=${token}`;
        } catch (err) {
          console.warn('Failed to generate invoice token:', err);
        }
      }

      return {
        title: 'New Invoice',
        body: `
          <p>Hello ${name},</p>
          <p>A new invoice has been created for you.</p>
          <div class="info-box">
            <p><strong>Invoice Number:</strong> ${invoiceNumber}</p>
            <p><strong>Amount:</strong> ${amount}</p>
            <p><strong>Due Date:</strong> ${variables.dueDate || 'N/A'}</p>
          </div>
          <div style="margin-top: 25px;">
            <a href="${publicInvoiceLink}" class="button" style="background: #3498db; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block; margin-right: 10px;">View Online</a>
            ${downloadLink ? `<a href="${downloadLink}" class="button" style="background: #2ecc71; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Download PDF</a>` : ''}
          </div>
        `,
      };

    case 'invoice_paid':
      let paidInvoiceLink = `${appUrl}/invoices`;
      let paidDownloadLink = '';
      if (variables.invoiceId && variables.userId) {
        try {
          const token = btoa(`${variables.userId}:${variables.invoiceId}`);
          paidInvoiceLink = `${appUrl}/invoices/public/${variables.invoiceId}?token=${token}`;
          paidDownloadLink = `${appUrl}/api/public/invoices/${variables.invoiceId}/download?token=${token}`;
        } catch (err) {
          console.warn('Failed to generate invoice token:', err);
        }
      }

      return {
        title: 'Payment Received',
        body: `
          <p>Hello ${name},</p>
          <div class="success-box">
            <p><strong>Payment Received!</strong></p>
            <p>We have received your payment of ${amount} for invoice ${invoiceNumber}.</p>
            <p>Thank you for your payment!</p>
          </div>
          <div style="margin-top: 25px;">
            <a href="${paidInvoiceLink}" class="button" style="background: #3498db; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block; margin-right: 10px;">View Receipt Online</a>
            ${paidDownloadLink ? `<a href="${paidDownloadLink}" class="button" style="background: #2ecc71; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Download PDF</a>` : ''}
          </div>
        `,
      };

    case 'invoice_cancelled':
      return {
        title: 'Invoice Cancelled',
        body: `
          <p>Hello ${name},</p>
          <div class="warning-box">
            <p>Invoice ${invoiceNumber} has been cancelled.</p>
            ${variables.reason ? `<p><strong>Reason:</strong> ${variables.reason}</p>` : ''}
          </div>
        `,
      };

    case 'invoice_overdue':
      return {
        title: 'Overdue Invoice',
        body: `
          <p>Hello ${name},</p>
          <div class="error-box">
            <p><strong>Invoice Overdue</strong></p>
            <p>Invoice ${invoiceNumber} for ${amount} is now overdue.</p>
            <p>Please make payment as soon as possible.</p>
          </div>
          <a href="${appUrl}/invoices" class="button">Pay Invoice</a>
        `,
      };

    case 'order_created':
      const trackingLink = variables.trackingLink || `${appUrl}/orders`;
      return {
        title: 'Order Confirmation',
        body: `
          <p>Hello ${name},</p>
          <p>Thank you for your order!</p>
          <div class="info-box">
            <p><strong>Order Number:</strong> ${orderNumber}</p>
            <p><strong>Total:</strong> ${amount || variables.amount}</p>
            <p><strong>Status:</strong> Pending</p>
          </div>
          <p>We will notify you once your order is confirmed and shipped.</p>
          <a href="${trackingLink}" class="button">Track Your Order</a>
        `,
      };
    case 'order_confirmed':
      const orderLink = variables.trackingLink || `${appUrl}/orders`;
      return {
        title: 'Order Confirmed',
        body: `
          <p>Hello ${name},</p>
          <div class="success-box">
            <p><strong>Great news! Your order has been confirmed.</strong></p>
            <p>Order Number: ${orderNumber}</p>
            <p>Total: ${amount || variables.amount}</p>
          </div>
          <p>Our team is now preparing your items for shipment.</p>
          <a href="${orderLink}" class="button">View Order Details</a>
        `,
      };

    case 'order_shipped':
      return {
        title: 'Order Shipped',
        body: `
          <p>Hello ${name},</p>
          <div class="success-box">
            <p><strong>Your order has been shipped!</strong></p>
            <p>Order ${orderNumber} is on its way to you.</p>
            ${variables.trackingNumber ? `<p><strong>Tracking Number:</strong> ${variables.trackingNumber}</p>` : ''}
          </div>
          <a href="${appUrl}/orders" class="button">Track Order</a>
        `,
      };

    case 'order_delivered':
      return {
        title: 'Order Delivered',
        body: `
          <p>Hello ${name},</p>
          <div class="success-box">
            <p><strong>Your order has been delivered!</strong></p>
            <p>Order ${orderNumber} was marked as delivered. We hope you enjoy your purchase!</p>
          </div>
          <a href="${appUrl}/orders" class="button">View Order</a>
        `,
      };
    case 'client_created':
      return {
        title: 'Welcome!',
        body: `
          <p>Hello ${name},</p>
          <p>Welcome to ${variables.companyName || 'BlizFlow'}! Your account has been created.</p>
          <a href="${appUrl}" class="button">Access Your Account</a>
        `,
      };

    case 'expense_created':
      return {
        title: 'New Expense Submitted',
        body: `
          <p>Hello ${name},</p>
          <p>A new expense has been submitted for your review.</p>
          <div class="info-box">
            <p><strong>Amount:</strong> ${amount}</p>
            <p><strong>Category:</strong> ${variables.category || 'N/A'}</p>
            ${variables.description ? `<p><strong>Description:</strong> ${variables.description}</p>` : ''}
            ${variables.employeeName ? `<p><strong>Submitted by:</strong> ${variables.employeeName}</p>` : ''}
          </div>
          <a href="${appUrl}/expenses" class="button">Review Expense</a>
        `,
      };

    case 'expense_approved':
      return {
        title: 'Expense Approved',
        body: `
          <p>Hello ${name},</p>
          <div class="success-box">
            <p>Your expense for ${amount} has been approved.</p>
            ${variables.description ? `<p><strong>Description:</strong> ${variables.description}</p>` : ''}
            ${variables.category ? `<p><strong>Category:</strong> ${variables.category}</p>` : ''}
          </div>
          <a href="${appUrl}/expenses" class="button">View Expenses</a>
        `,
      };

    case 'expense_rejected':
      return {
        title: 'Expense Rejected',
        body: `
          <p>Hello ${name},</p>
          <div class="error-box">
            <p>Your expense for ${amount} has been rejected.</p>
            ${variables.description ? `<p><strong>Description:</strong> ${variables.description}</p>` : ''}
            ${variables.category ? `<p><strong>Category:</strong> ${variables.category}</p>` : ''}
            ${variables.reason ? `<p><strong>Reason:</strong> ${variables.reason}</p>` : ''}
            <p>Please review the reason above and submit a new expense if needed.</p>
          </div>
          <a href="${appUrl}/expenses" class="button">View Expenses</a>
        `,
      };

    case 'project_created':
      return {
        title: 'New Project',
        body: `
          <p>Hello ${name},</p>
          <p>You have been assigned to a new project: <strong>${projectName}</strong></p>
          ${variables.description ? `<p>${variables.description}</p>` : ''}
          <a href="${appUrl}/projects" class="button">View Project</a>
        `,
      };

    case 'ticket_created':
      return {
        title: 'Support Ticket Created',
        body: `
          <p>Hello ${name},</p>
          <p>Your support ticket has been created successfully.</p>
          <div class="info-box">
            <p><strong>Ticket ID:</strong> #${ticketId}</p>
            <p><strong>Subject:</strong> ${variables.subject || 'N/A'}</p>
            <p><strong>Status:</strong> Open</p>
          </div>
          <a href="${appUrl}/support/tickets" class="button">View Ticket</a>
        `,
      };

    case 'ticket_status_changed':
      return {
        title: 'Ticket Status Updated',
        body: `
          <p>Hello ${name},</p>
          <p>The status of your support ticket #${ticketId} has been updated to: <strong>${variables.status || 'N/A'}</strong></p>
          <a href="${appUrl}/support/tickets" class="button">View Ticket</a>
        `,
      };

    case 'store_visit':
      return {
        title: 'New Store Visitor',
        body: `
          <p>Hello,</p>
          <div class="info-box">
            <p><strong>Page:</strong> ${variables.pageName || 'Your Store'}</p>
            <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            <p>Somebody just visited your published product page!</p>
          </div>
          <a href="${appUrl}/business" class="button">Go to Dashboard</a>
        `,
      };
    case 'new_store_order':
      return {
        title: 'New Order Alert!',
        body: `
          <p>Hello,</p>
          <div class="success-box">
            <p><strong>You just received a new order!</strong></p>
            <p><strong>Order Number:</strong> ${variables.orderNumber}</p>
            <p><strong>Customer:</strong> ${variables.customerName}</p>
            <p><strong>Total Amount:</strong> ${variables.totalAmount}</p>
          </div>
          <a href="${appUrl}/business" class="button">Manage Orders</a>
        `,
      };
    case 'payment_received':
      return {
        title: 'Payment Received',
        body: `
          <p>Hello ${name},</p>
          <div class="success-box">
            <p>We have received a payment of ${amount}.</p>
            ${invoiceNumber ? `<p><strong>Invoice:</strong> ${invoiceNumber}</p>` : ''}
          </div>
        `,
      };

    default:
      return {
        title: 'Notification',
        body: `<p>Hello ${name},</p><p>You have a new notification.</p>`,
      };
  }
}

/**
 * Export individual notification functions for easy use
 */
export const emailNotifications = {
  invoiceCreated: (data: EmailNotificationData & { invoiceNumber: string; amount: string; dueDate?: string }) =>
    sendEmailNotification('invoice_created', { ...data, variables: { ...data.variables, ...data } }),

  invoicePaid: (data: EmailNotificationData & { invoiceNumber: string; amount: string }) =>
    sendEmailNotification('invoice_paid', { ...data, variables: { ...data.variables, ...data } }),

  invoiceCancelled: (data: EmailNotificationData & { invoiceNumber: string; reason?: string }) =>
    sendEmailNotification('invoice_cancelled', { ...data, variables: { ...data.variables, ...data } }),

  invoiceOverdue: (data: EmailNotificationData & { invoiceNumber: string; amount: string }) =>
    sendEmailNotification('invoice_overdue', { ...data, variables: { ...data.variables, ...data } }),

  orderCreated: (data: EmailNotificationData & { orderNumber: string; amount: string }) =>
    sendEmailNotification('order_created', { ...data, variables: { ...data.variables, ...data } }),

  orderShipped: (data: EmailNotificationData & { orderNumber: string; trackingNumber?: string }) =>
    sendEmailNotification('order_shipped', { ...data, variables: { ...data.variables, ...data } }),

  orderDelivered: (data: EmailNotificationData & { orderNumber: string }) =>
    sendEmailNotification('order_delivered', { ...data, variables: { ...data.variables, ...data } }),

  clientCreated: (data: EmailNotificationData & { name: string }) =>
    sendEmailNotification('client_created', { ...data, variables: { ...data.variables, ...data } }),

  expenseCreated: (data: EmailNotificationData & { amount: string; description?: string; category?: string; employeeName?: string }) =>
    sendEmailNotification('expense_created', { ...data, variables: { ...data.variables, ...data } }),

  expenseApproved: (data: EmailNotificationData & { amount: string; description?: string; category?: string }) =>
    sendEmailNotification('expense_approved', { ...data, variables: { ...data.variables, ...data } }),

  expenseRejected: (data: EmailNotificationData & { amount: string; reason?: string; description?: string; category?: string }) =>
    sendEmailNotification('expense_rejected', { ...data, variables: { ...data.variables, ...data } }),

  projectCreated: (data: EmailNotificationData & { projectName: string; description?: string }) =>
    sendEmailNotification('project_created', { ...data, variables: { ...data.variables, ...data } }),

  ticketCreated: (data: EmailNotificationData & { ticketId: string; subject: string }) =>
    sendEmailNotification('ticket_created', { ...data, variables: { ...data.variables, ...data } }),

  ticketStatusChanged: (data: EmailNotificationData & { ticketId: string; status: string }) =>
    sendEmailNotification('ticket_status_changed', { ...data, variables: { ...data.variables, ...data } }),

  paymentReceived: (data: EmailNotificationData & { amount: string; invoiceNumber?: string }) =>
    sendEmailNotification('payment_received', { ...data, variables: { ...data.variables, ...data } }),

  paymentFailed: (data: EmailNotificationData & { amount: string; reason?: string; invoiceNumber?: string }) =>
    sendEmailNotification('payment_failed', { ...data, variables: { ...data.variables, ...data } }),

  subscriptionPaymentReceived: (data: EmailNotificationData & { amount: string; plan: string; subscriptionId?: string }) =>
    sendEmailNotification('payment_received', {
      ...data,
      subject: data.subject || `Payment Received - ${data.variables?.plan || 'Subscription'}`,
      variables: { ...data.variables, ...data }
    }),

  sendAutomatedEmail: (data: { to: string; templateId: string; variables: Record<string, any> }) => {
    if (data.templateId === 'store_visit') {
      return sendEmailNotification('store_visit', data);
    }
    if (data.templateId === 'new_order_alert') {
      return sendEmailNotification('new_store_order', data);
    }
    if (data.templateId === 'order_confirmed') {
      return sendEmailNotification('order_confirmed', data);
    }
    return sendEmailNotification('order_created', { ...data, customHtml: undefined });
  },
};

