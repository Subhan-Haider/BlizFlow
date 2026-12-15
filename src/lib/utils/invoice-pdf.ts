import { designStyles, InvoiceDesign, readDesign } from '../invoice-design';
/**
 * Invoice PDF Download Utility
 * Generates and downloads invoice as PDF
 */

interface InvoiceData {
  invoiceDesign?: InvoiceDesign;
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
  const design = readDesign(invoice.invoiceDesign, invoice.showBranding);
  const styles = designStyles(design);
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
      if (typeof window === 'undefined' && /^\/api\/storage\/invoice-logos\/[0-9a-f-]{36}$/.test(url)) {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
        if (!baseUrl) return null;
        const res = await fetch(new URL(url, baseUrl), { redirect: 'error' });
        if (!res.ok || res.headers.get('content-type') !== 'image/webp') return null;
        return 'data:image/webp;base64,' + Buffer.from(await res.arrayBuffer()).toString('base64');
      }
      if (typeof window === 'undefined') return null;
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

  const lineItemsHTML = (invoice.lineItems || []).map((item) => `
    <tr>
      <td>${escapeHtml(item.description)}</td>
      <td>${escapeHtml(String(item.quantity || 0))}</td>
      <td>$${Number(item.unitPrice || 0).toFixed(2)}</td>
      <td>$${Number(item.total || 0).toFixed(2)}</td>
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
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #fff;
      color: #17231e;
      font: 13px/1.55 ${styles.fontFamily};
      max-width: 820px;
      margin: 0 auto;
      padding: 40px 44px;
      overflow-wrap: anywhere;
    }
    .header {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, auto);
      gap: 24px;
      align-items: start;
      padding: 20px 0 24px;
      border-top: 4px solid ${design.accent};
      border-bottom: 1px solid #dce6df;
    }
    .brand { font-size: 21px; font-weight: 700; line-height: 1.2; }
    .brand img { display: block; max-width: 100%; width: auto; height: auto; max-height: 56px; object-fit: contain; }
    .brand-sub { margin-top: 3px; color: #45554c; font-size: 12px; white-space: pre-line; }
    .invoice-title-block { text-align: right; }
    h1 { font-size: clamp(23px, 5vw, 35px); line-height: 1.1; letter-spacing: -0.04em; }
    .invoice-number { margin-top: 5px; color: #45554c; font-variant-numeric: tabular-nums; }
    .status { display: inline-block; margin-top: 8px; padding: 2px 10px; border: 1px solid #dce6df; border-radius: 20px; color: #45554c; font-size: 11px; font-weight: 700; text-transform: capitalize; }
    .status.paid { background: #dcfce7; color: #065f46; border-color: #a7eac5; }
    .status.overdue { background: #fef2f2; color: #991b1b; border-color: #fecaca; }
    .status.sent { background: #eff6ff; color: #1e40af; border-color: #bfdbfe; }
    .invoice-details { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto); gap: 20px; margin: 22px 0; }
    .bill-section h3, .date-item strong { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #45554c; }
    .bill-section p { white-space: pre-line; }
    .bill-section h3, .date-item strong { margin-bottom: 4px; }
    .date-item { text-align: right; }
    .date-item strong { display: block; }
    .date-item + .date-item { margin-top: 9px; }
    table { width: 100%; border-collapse: collapse; }
    .items { table-layout: fixed; }
    .items th { background: ${styles.tint}; color: ${styles.ink}; font-size: 11px; text-align: left; }
    .items th:first-child { width: 46%; }
    .items th, .items td { padding: 9px 10px; border-bottom: 1px solid #e1e9e4; }
    .items th:nth-child(2), .items td:nth-child(2) { text-align: center; }
    .items th:nth-child(n+3), .items td:nth-child(n+3) { text-align: right; font-variant-numeric: tabular-nums; }
    .items td:last-child { font-weight: 700; }
    .totals { display: flex; justify-content: flex-end; margin-top: 18px; break-inside: avoid; }
    .totals-table { width: 280px; max-width: 100%; }
    .totals-table td { padding: 6px 10px; border-bottom: 1px solid #e1e9e4; }
    .totals-table td:last-child { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
    .grand-total td { background: ${styles.tint}; color: ${styles.ink}; font-size: 16px; font-weight: 700; }
    .notes { margin-top: 20px; padding: 10px 13px; border-left: 3px solid ${design.accent}; background: ${styles.tint}; white-space: pre-line; }
    .notes strong { display: block; margin-bottom: 3px; }
    .footer { margin-top: 26px; padding-top: 12px; border-top: 1px solid #dce6df; color: #45554c; font-size: 11px; }
    .footer p + p { margin-top: 2px; }
    @media screen and (max-width: 520px) {
      body { padding: 16px; }
      .header { gap: 12px; padding-top: 14px; }
      .invoice-details { gap: 12px; }
      .items th, .items td { padding: 7px 4px; font-size: 11px; }
    }
    @page { margin: 15mm; }
    @media print {
      body { max-width: none; padding: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      thead { display: table-header-group; }
      tr, .header, .invoice-details { break-inside: avoid; }
    }
  </style>
</head>
<body>

  <!-- Header -->
  <div class="header">
    <div>
      <div class="brand">
        ${logoDataUrl
          ? `<img src="${logoDataUrl}" alt="Logo" >`
          : invoice.logoUrl
          ? `<img src="${escapeHtml(invoice.logoUrl)}" alt="Logo">`
          : escapeHtml(invoice.companyName || 'BizFlow')}
      </div>
      ${invoice.companyAddress ? `<div class="brand-sub">${escapeHtml(invoice.companyAddress)}</div>` : ''}
      ${invoice.companyPhone  ? `<div class="brand-sub">Tel: ${escapeHtml(invoice.companyPhone)}</div>` : ''}
      ${invoice.companyEmail  ? `<div class="brand-sub">${escapeHtml(invoice.companyEmail)}</div>` : ''}
      ${invoice.companyWebsite ? `<div class="brand-sub">${escapeHtml(invoice.companyWebsite)}</div>` : ''}
    </div>
    <div class="invoice-title-block">
      <h1>${invoice.isTaxFree ? 'TAX-FREE INVOICE' : 'INVOICE'}</h1>
      <div class="invoice-number">${escapeHtml(invoice.invoiceNumber || 'N/A')}</div>
      <span class="status ${escapeHtml(invoice.status || 'sent')}">${escapeHtml(invoice.status || 'sent')}</span>
    </div>
  </div>

  <section class="invoice-details" aria-label="Billing details">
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

  </section>

  <table class="items" aria-label="Invoice items">
    <thead>
      <tr>
        <th>Description</th>
        <th>Qty</th>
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
      <tr><td>Tax:</td><td>Tax-Free</td></tr>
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

  ${invoice.notes ? `
  <div class="notes">
    <strong>Notes:</strong>
    ${escapeHtml(invoice.notes)}
  </div>
  ` : ''}

  <!-- Footer -->
  <div class="footer">
    ${design.footer ? '<p>' + escapeHtml(design.footer) + '</p>' : ''}
    ${design.showBranding ? '<p>Generated by BizFlow - Business Management System</p>' : ''}
  </div>

</body>
</html>
  `;
}
