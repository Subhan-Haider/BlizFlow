/**
 * Subscription Receipt PDF Generator
 * Generates PDF receipts for subscription payments
 */

interface SubscriptionReceiptData {
  receiptId: string;
  subscriptionId: string;
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  plan: string;
  billing: 'monthly' | 'yearly';
  amount: number;
  paymentDate: string;
  paymentMethod?: string;
  transactionId?: string;
  status: 'paid' | 'pending' | 'failed';
  // Company information
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  companyTaxId?: string;
  // Additional details
  description?: string;
  notes?: string;
}

export async function generateSubscriptionReceiptHTML(receipt: SubscriptionReceiptData): Promise<string> {
  const escapeHtml = (text: string | undefined | null): string => {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const billingPeriod = receipt.billing === 'monthly' ? 'Monthly' : 'Yearly';
  const paymentDate = new Date(receipt.paymentDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const nextBillingDate = new Date(receipt.paymentDate);
  if (receipt.billing === 'monthly') {
    nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
  } else {
    nextBillingDate.setFullYear(nextBillingDate.getFullYear() + 1);
  }
  const nextBillingDateFormatted = nextBillingDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const companyName = receipt.companyName || 'BlizFlow';
  const companyEmail = receipt.companyEmail || 'support@blizflow.online';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Receipt ${receipt.receiptId}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1a1a1a;
      background: #f5f5f5;
      padding: 0;
    }
    .receipt-container {
      max-width: 700px;
      margin: 0 auto;
      background: #ffffff;
    }
    .logo-section {
      text-align: center;
      padding: 40px 20px 20px 20px;
    }
    .logo {
      font-size: 24px;
      font-weight: 700;
      color: #1a1a1a;
      letter-spacing: -0.5px;
    }
    .greeting {
      text-align: center;
      padding: 20px 40px;
    }
    .greeting h1 {
      font-size: 32px;
      font-weight: 600;
      color: #1a1a1a;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }
    .greeting .name {
      font-size: 16px;
      color: #666;
      margin-bottom: 8px;
    }
    .greeting .subtitle {
      font-size: 16px;
      color: #666;
    }
    .invoice-id {
      text-align: center;
      padding: 0 40px 30px 40px;
    }
    .invoice-id-label {
      font-size: 14px;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 8px;
      font-weight: 600;
    }
    .invoice-id-value {
      font-size: 28px;
      font-weight: 700;
      color: #1a1a1a;
      letter-spacing: -0.5px;
    }
    .order-section {
      padding: 0 40px 30px 40px;
    }
    .order-section-title {
      font-size: 14px;
      font-weight: 700;
      color: #1a1a1a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 16px;
    }
    .order-info {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 20px;
    }
    .order-info-item {
      font-size: 14px;
      color: #1a1a1a;
    }
    .order-info-label {
      font-weight: 600;
      color: #666;
      margin-bottom: 4px;
      display: block;
    }
    .order-info-value {
      color: #1a1a1a;
    }
    .items-section {
      padding: 0 40px 30px 40px;
    }
    .items-section-title {
      font-size: 14px;
      font-weight: 700;
      color: #1a1a1a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 16px;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .items-table thead th {
      background: #f8f9fa;
      padding: 12px 0;
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid #e0e0e0;
    }
    .items-table thead th:first-child {
      padding-left: 0;
    }
    .items-table thead th:last-child {
      text-align: right;
      padding-right: 0;
    }
    .items-table tbody td {
      padding: 16px 0;
      border-bottom: 1px solid #f0f0f0;
      font-size: 14px;
      color: #1a1a1a;
    }
    .items-table tbody td:first-child {
      padding-left: 0;
      font-weight: 500;
    }
    .items-table tbody td:nth-child(2) {
      color: #666;
    }
    .items-table tbody td:last-child {
      text-align: right;
      padding-right: 0;
      font-weight: 600;
    }
    .discounts-section {
      padding: 0 40px 20px 40px;
    }
    .discount-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      font-size: 14px;
      color: #666;
    }
    .discount-label {
      font-weight: 500;
    }
    .discount-amount {
      font-weight: 600;
      color: #27ae60;
    }
    .total-section {
      padding: 20px 40px 30px 40px;
      border-top: 2px solid #1a1a1a;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .total-label {
      font-size: 18px;
      font-weight: 700;
      color: #1a1a1a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .total-amount {
      font-size: 28px;
      font-weight: 700;
      color: #1a1a1a;
      letter-spacing: -0.5px;
    }
    .footer {
      padding: 30px 40px 40px 40px;
      border-top: 1px solid #e0e0e0;
      background: #fafafa;
    }
    .footer-text {
      font-size: 12px;
      color: #666;
      line-height: 1.8;
      margin-bottom: 20px;
    }
    .footer-links {
      margin-bottom: 20px;
    }
    .footer-link {
      color: #1a1a1a;
      text-decoration: none;
      font-size: 12px;
      font-weight: 500;
      margin-right: 20px;
    }
    .footer-link:hover {
      text-decoration: underline;
    }
    .footer-policy {
      font-size: 12px;
      color: #666;
      line-height: 1.6;
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
    }
    @media print {
      body {
        background: white;
      }
      .receipt-container {
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="logo-section">
      <div class="logo">${escapeHtml(companyName)}</div>
    </div>

    <div class="greeting">
      <h1>Thank You.</h1>
      <div class="name">Hi ${escapeHtml(receipt.customerName.split(' ')[0])}!</div>
      <div class="subtitle">Thank you for your purchase!</div>
    </div>

    <div class="invoice-id">
      <div class="invoice-id-label">Invoice ID</div>
      <div class="invoice-id-value">${escapeHtml(receipt.invoiceNumber)}</div>
    </div>

    <div class="order-section">
      <div class="order-section-title">Your Order Information</div>
      <div class="order-info">
        <div class="order-info-item">
          <span class="order-info-label">Order ID</span>
          <div class="order-info-value">${escapeHtml(receipt.receiptId)}</div>
        </div>
        <div class="order-info-item">
          <span class="order-info-label">Order Date</span>
          <div class="order-info-value">${paymentDate}</div>
        </div>
        <div class="order-info-item">
          <span class="order-info-label">Bill To</span>
          <div class="order-info-value">${escapeHtml(receipt.customerEmail)}</div>
        </div>
        <div class="order-info-item">
          <span class="order-info-label">Source</span>
          <div class="order-info-value">${escapeHtml(companyName)} Store</div>
        </div>
      </div>
    </div>

    <div class="items-section">
      <div class="items-section-title">Here's What You Ordered</div>
      <table class="items-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Billing Period</th>
            <th>Price</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${escapeHtml(receipt.plan.charAt(0).toUpperCase() + receipt.plan.slice(1))} Plan</td>
            <td>${billingPeriod}</td>
            <td>$${receipt.amount.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="total-section">
      <div class="total-row">
        <span class="total-label">Total</span>
        <span class="total-amount">$${receipt.amount.toFixed(2)}</span>
      </div>
    </div>

    <div class="footer">
      <div class="footer-text">
        Please keep a copy of this receipt for your records.
      </div>
      <div class="footer-links">
        <a href="${appUrl}/subscription" class="footer-link">View your subscription</a>
        <a href="${appUrl}/billing/invoices" class="footer-link">View your purchase history</a>
      </div>
      <div class="footer-policy">
        Subscriptions purchased on ${escapeHtml(companyName)} are eligible for cancellation at any time. Refunds are available within 14 days of purchase for monthly subscriptions and within 30 days for yearly subscriptions. For more information, please contact us at <a href="mailto:${escapeHtml(companyEmail)}" style="color: #1a1a1a;">${escapeHtml(companyEmail)}</a>.
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Generate subscription receipt PDF buffer (server-side)
 */
export async function generateSubscriptionReceiptPDF(receipt: SubscriptionReceiptData): Promise<Buffer | null> {
  try {
    const html = await generateSubscriptionReceiptHTML(receipt);

    // PDF generation typically requires a server-side browser-based tool
    // which is often unavailable in serverless environments like Vercel.
    // For now, we return null to avoid build errors.
    console.warn('Server-side PDF generation is currently disabled to ensure build stability.');
    return null;
  } catch (error) {
    console.error('Error generating subscription receipt PDF:', error);
    return null;
  }
}

