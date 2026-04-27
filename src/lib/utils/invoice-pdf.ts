/**
 * Invoice PDF Download Utility
 * Generates and downloads invoice as PDF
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
  customerEmail?: string;
  showBranding?: boolean;
}

export async function downloadInvoiceAsPDF(invoice: InvoiceData) {
  try {
    // Create HTML content for invoice with theme
    const htmlContent = await generateInvoiceHTML(invoice);
    
    // Create a hidden iframe to render the HTML
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    
    document.body.appendChild(iframe);
    
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      // Fallback to print window if iframe fails
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to download invoice');
        return;
      }
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
        }, 250);
      };
      return;
    }
    
    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();
    
    // Wait for content to load, then trigger print
    iframe.onload = () => {
      setTimeout(() => {
        if (iframe.contentWindow) {
          iframe.contentWindow.print();
        }
        // Clean up after a delay
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }, 250);
    };
  } catch (error) {
    console.error('Error generating PDF:', error);
    // Fallback: open in new window for printing
    try {
      const htmlContent = await generateInvoiceHTML(invoice);
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
          }, 250);
        };
      } else {
        alert('Please allow popups to download invoice');
      }
    } catch (fallbackError) {
      console.error('Fallback PDF generation failed:', fallbackError);
      alert('Failed to generate invoice PDF');
    }
  }
}

export async function downloadInvoiceAsHTML(invoice: InvoiceData) {
  try {
    const htmlContent = await generateInvoiceHTML(invoice);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice-${invoice.invoiceNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating HTML:', error);
    alert('Failed to generate invoice HTML');
  }
}

export async function generateInvoiceHTML(invoice: InvoiceData, themeId?: string, userId?: string): Promise<string> {
  // Escape HTML to prevent XSS
  const escapeHtml = (text: string | undefined | null): string => {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // ── Convert logo URL → base64 so it renders inside sandbox/CORS-restricted iframe ──
  const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  };

  // Pre-fetch logo as data URL (returns null if unavailable)
  const logoDataUrl = invoice.logoUrl ? await fetchImageAsBase64(invoice.logoUrl) : null;

  const lineItemsHTML = (invoice.lineItems || []).map((item, index) => `
    <tr style="background: ${index % 2 === 0 ? '#ffffff' : '#f9f9f9'};">
      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; color: #374151;">${escapeHtml(item.description)}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #374151;">${item.quantity || 0}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #374151;">$${Number(item.unitPrice || 0).toFixed(2)}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600; color: #374151;">$${Number(item.total || 0).toFixed(2)}</td>
    </tr>
  `).join('');


  // Helper to format dates robustly
  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    try {
      // Handle Firestore Timestamps
      if (date && typeof date.toDate === 'function') {
        return date.toDate().toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
      }
      // Handle seconds/nanoseconds object
      if (date && date.seconds !== undefined) {
        return new Date(date.seconds * 1000).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
      }
      // Handle string or Date object
      const d = new Date(date);
      if (isNaN(d.getTime())) return 'Invalid Date';
      return d.toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
    } catch (e) {
      return 'Invalid Date';
    }
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Invoice ${invoice.invoiceNumber}</title>
  <style>
    @media print {
      @page { margin: 0; }
      body { margin: 0; padding: 20mm 15mm; }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 13px;
      color: #1f2937;
      background: #ffffff;
      max-width: 820px;
      margin: 0 auto;
      padding: 40px 40px 30px;
    }
    /* ── Header ── */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 36px;
    }
    .brand {
      font-size: 22px;
      font-weight: 700;
      color: #6b7280;
      letter-spacing: -0.5px;
    }
    .brand-sub {
      font-size: 11px;
      color: #9ca3af;
      margin-top: 3px;
    }
    .invoice-title-block {
      text-align: right;
    }
    .invoice-title-block h1 {
      font-size: 30px;
      font-weight: 700;
      color: #374151;
      letter-spacing: 2px;
    }
    .invoice-number {
      font-size: 13px;
      color: #6b7280;
      margin-top: 4px;
    }
    /* ── Bill To ── */
    .bill-section {
      margin-bottom: 28px;
    }
    .bill-section h3 {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #6b7280;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
    }
    .bill-section p {
      font-size: 13px;
      color: #374151;
      line-height: 1.6;
    }
    /* ── Dates ── */
    .dates {
      display: flex;
      gap: 40px;
      margin-bottom: 28px;
      padding: 14px 0;
      border-top: 1px solid #e5e7eb;
      border-bottom: 1px solid #e5e7eb;
    }
    .date-item strong {
      display: block;
      font-size: 12px;
      font-weight: 700;
      color: #374151;
      margin-bottom: 3px;
    }
    .date-item span {
      color: #2563eb;
      font-size: 13px;
    }
    /* ── Table ── */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    thead tr {
      border-bottom: 2px solid #e5e7eb;
    }
    th {
      padding: 10px 12px;
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      background: #ffffff;
    }
    th:nth-child(2) { text-align: center; }
    th:nth-child(3), th:nth-child(4) { text-align: right; }
    /* ── Totals ── */
    .totals {
      display: flex;
      justify-content: flex-end;
      margin-top: 8px;
    }
    .totals-table {
      width: 260px;
    }
    .totals-table tr td {
      padding: 7px 0;
      border-bottom: 1px solid #e5e7eb;
      font-size: 13px;
      color: #374151;
    }
    .totals-table tr td:first-child {
      font-weight: 600;
      color: #6b7280;
    }
    .totals-table tr td:last-child {
      text-align: right;
      font-weight: 600;
    }
    .totals-table tr.grand-total td {
      font-size: 15px;
      font-weight: 700;
      color: #111827;
      border-bottom: none;
      padding-top: 10px;
    }
    /* ── Status ── */
    .status-wrap { margin-top: 24px; }
    .status {
      display: inline-block;
      padding: 4px 14px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .status.paid   { background: #d1fae5; color: #065f46; }
    .status.sent   { background: #dbeafe; color: #1e40af; }
    .status.overdue { background: #fee2e2; color: #991b1b; }
    .status.draft  { background: #f3f4f6; color: #374151; }
    /* ── Notes ── */
    .notes {
      margin-top: 24px;
      padding: 12px 14px;
      background: #f9fafb;
      border-left: 3px solid #2563eb;
      border-radius: 4px;
      font-size: 12px;
      color: #374151;
    }
    .notes strong { display: block; margin-bottom: 4px; color: #1f2937; }
    /* ── Footer ── */
    .footer {
      margin-top: 48px;
      padding-top: 16px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      font-size: 11px;
      color: #9ca3af;
    }
    .footer p + p { margin-top: 4px; }
  </style>
</head>
<body>

  <!-- Header -->
  <div class="header">
    <div>
      <div class="brand">
        ${logoDataUrl
          ? `<img src="${logoDataUrl}" alt="Logo" style="max-height:55px; max-width:160px; display:block;">`
          : invoice.logoUrl
          ? `<img src="${invoice.logoUrl}" alt="Logo" style="max-height:55px; max-width:160px; display:block;">`
          : escapeHtml(invoice.companyName || 'BlizFlow')}
      </div>
      ${invoice.companyAddress ? `<div class="brand-sub">${escapeHtml(invoice.companyAddress)}</div>` : ''}
      ${invoice.companyPhone  ? `<div class="brand-sub">Tel: ${escapeHtml(invoice.companyPhone)}</div>` : ''}
      ${invoice.companyEmail  ? `<div class="brand-sub">${escapeHtml(invoice.companyEmail)}</div>` : ''}
      ${invoice.companyWebsite ? `<div class="brand-sub">${escapeHtml(invoice.companyWebsite)}</div>` : ''}
    </div>
    <div class="invoice-title-block">
      <h1>${invoice.isTaxFree ? 'TAX-FREE INVOICE' : 'INVOICE'}</h1>
      <div class="invoice-number">#${escapeHtml(invoice.invoiceNumber || 'N/A')}</div>
    </div>
  </div>

  <!-- Bill To -->
  <div class="bill-section">
    <h3>Bill To:</h3>
    ${invoice.customerName || invoice.clientName
      ? `<p><strong>${escapeHtml(invoice.customerName || invoice.clientName)}</strong></p>` : ''}
    ${invoice.customerCompany ? `<p>${escapeHtml(invoice.customerCompany)}</p>` : ''}
    ${invoice.customerAddress ? `<p>${escapeHtml(invoice.customerAddress)}</p>` : ''}
    ${invoice.customerPhone   ? `<p>Tel: ${escapeHtml(invoice.customerPhone)}</p>` : ''}
    ${(invoice.customerEmail || invoice.clientEmail)
      ? `<p>Email: ${escapeHtml(invoice.customerEmail || invoice.clientEmail || '')}</p>` : ''}
  </div>

  <!-- Dates -->
  ${(invoice.issueDate || (invoice as any).createdAt || invoice.dueDate) ? `
  <div class="dates">
    ${(invoice.issueDate || (invoice as any).createdAt) ? `
    <div class="date-item">
      <strong>Issue Date:</strong>
      <span>${formatDate(invoice.issueDate || (invoice as any).createdAt)}</span>
    </div>` : ''}
    ${invoice.dueDate ? `
    <div class="date-item">
      <strong>Due Date:</strong>
      <span>${formatDate(invoice.dueDate)}</span>
    </div>` : ''}
  </div>` : ''}

  <!-- Line Items -->
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th>Quantity</th>
        <th>Unit Price</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      ${lineItemsHTML}
    </tbody>
  </table>

  <!-- Totals -->
  <div class="totals">
    <table class="totals-table">
      <tr>
        <td>Subtotal:</td>
        <td>$${Number(invoice.subtotal || 0).toFixed(2)}</td>
      </tr>
      ${invoice.discountAmount && invoice.discountAmount > 0 ? `
      <tr style="color: #065f46;">
        <td>Discount ${invoice.discountType === 'percent' ? `(${invoice.discountValue}%)` : ''}:</td>
        <td>-$${Number(invoice.discountAmount || 0).toFixed(2)}</td>
      </tr>
      <tr>
        <td>After Discount:</td>
        <td>$${Number(invoice.subtotalAfterDiscount || invoice.subtotal || 0).toFixed(2)}</td>
      </tr>
      ` : ''}
      ${invoice.isTaxFree ? `
      <tr><td>Tax:</td><td style="color:#2563eb;">Tax-Free</td></tr>
      ` : `
      <tr>
        <td>Tax${invoice.taxRate ? ` (${invoice.taxRate}%)` : ''}:</td>
        <td>$${Number(invoice.tax || 0).toFixed(2)}</td>
      </tr>
      `}
      <tr class="grand-total">
        <td>Total:</td>
        <td>$${Number(invoice.total || 0).toFixed(2)}</td>
      </tr>
    </table>
  </div>

  <!-- Status -->
  <div class="status-wrap">
    <span class="status ${invoice.status || 'sent'}">${(invoice.status || 'sent').toUpperCase()}</span>
  </div>

  ${invoice.notes ? `
  <div class="notes">
    <strong>Notes:</strong>
    ${escapeHtml(invoice.notes)}
  </div>
  ` : ''}

  <!-- Footer -->
  <div class="footer">
    <p>Thank you for your business!</p>
    ${invoice.showBranding !== false ? '<p>Generated by BlizFlow - Business Management System</p>' : ''}
  </div>

</body>
</html>
  `;
}