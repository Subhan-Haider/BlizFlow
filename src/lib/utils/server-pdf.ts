import { jsPDF } from 'jspdf';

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
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
}

/**
 * Generates a PDF buffer for an invoice using jsPDF
 * Server-side compatible (no DOM required)
 */
export async function generateInvoicePDFBuffer(invoice: InvoiceData): Promise<Buffer> {
  // Create a new PDF document (A4 size)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const margin = 20;
  const pageWidth = 210;
  let currentY = 20;

  // Helper to format dates robustly
  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    try {
      // Handle Firestore Timestamps (Admin SDK and Client SDK)
      if (date && typeof date.toDate === 'function') {
        return date.toDate().toLocaleDateString();
      }
      if (date && date._seconds !== undefined) {
        return new Date(date._seconds * 1000).toLocaleDateString();
      }
      // Handle string or Date object
      const d = new Date(date);
      if (isNaN(d.getTime())) return 'Invalid Date';
      return d.toLocaleDateString();
    } catch (e) {
      return 'Invalid Date';
    }
  };

  // Header
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.companyName || 'BlizFlow', margin, currentY);
  
  doc.setFontSize(26);
  doc.setTextColor(100, 100, 100);
  doc.text('INVOICE', pageWidth - margin, currentY, { align: 'right' });
  
  currentY += 10;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 120, 120);
  doc.text(`#${invoice.invoiceNumber}`, pageWidth - margin, currentY, { align: 'right' });

  // Company Details
  currentY += 5;
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  if (invoice.companyAddress) {
    doc.text(invoice.companyAddress, margin, currentY);
    currentY += 5;
  }
  if (invoice.companyPhone) {
    doc.text(`Tel: ${invoice.companyPhone}`, margin, currentY);
    currentY += 5;
  }
  if (invoice.companyEmail) {
    doc.text(invoice.companyEmail, margin, currentY);
    currentY += 5;
  }

  currentY += 10;
  
  // Bill To & Dates
  const col2 = 130;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);
  doc.text('BILL TO:', margin, currentY);
  doc.text('INVOICE DETAILS:', col2, currentY);
  
  currentY += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(invoice.clientName, margin, currentY);
  
  doc.text(`Issue Date: ${formatDate(invoice.issueDate || (invoice as any).createdAt)}`, col2, currentY);
  currentY += 5;
  
  if (invoice.clientEmail) {
    doc.text(invoice.clientEmail, margin, currentY);
  }
  doc.text(`Due Date: ${formatDate(invoice.dueDate)}`, col2, currentY);
  currentY += 5;
  
  doc.text(`Status: ${invoice.status.toUpperCase()}`, col2, currentY);
  currentY += 15;

  // Items Table Header
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, currentY, pageWidth - (margin * 2), 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Description', margin + 2, currentY + 5.5);
  doc.text('Qty', 130, currentY + 5.5, { align: 'center' });
  doc.text('Unit Price', 160, currentY + 5.5, { align: 'right' });
  doc.text('Total', pageWidth - margin - 2, currentY + 5.5, { align: 'right' });
  
  currentY += 12;

  // Items List
  doc.setFont('helvetica', 'normal');
  for (const item of invoice.lineItems) {
    // Check if we need a new page
    if (currentY > 260) {
      doc.addPage();
      currentY = 20;
    }
    
    doc.text(item.description, margin + 2, currentY);
    doc.text(item.quantity.toString(), 130, currentY, { align: 'center' });
    doc.text(`$${Number(item.unitPrice || 0).toFixed(2)}`, 160, currentY, { align: 'right' });
    doc.text(`$${Number(item.total || 0).toFixed(2)}`, pageWidth - margin - 2, currentY, { align: 'right' });
    
    currentY += 7;
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, currentY - 4, pageWidth - margin, currentY - 4);
  }

  currentY += 10;

  // Totals
  const totalsX = pageWidth - margin;
  doc.setFontSize(10);
  
  doc.text('Subtotal:', totalsX - 40, currentY, { align: 'left' });
  doc.text(`$${Number(invoice.subtotal || 0).toFixed(2)}`, totalsX, currentY, { align: 'right' });
  currentY += 6;

  if (invoice.discountAmount && invoice.discountAmount > 0) {
    doc.text(`Discount ${invoice.discountType === 'percent' ? `(${invoice.discountValue}%)` : ''}:`, totalsX - 40, currentY, { align: 'left' });
    doc.text(`-$${Number(invoice.discountAmount || 0).toFixed(2)}`, totalsX, currentY, { align: 'right' });
    currentY += 6;
  }

  doc.text('Tax:', totalsX - 40, currentY, { align: 'left' });
  doc.text(`$${Number(invoice.tax || 0).toFixed(2)}`, totalsX, currentY, { align: 'right' });
  currentY += 8;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Total:', totalsX - 40, currentY, { align: 'left' });
  doc.text(`$${Number(invoice.total || 0).toFixed(2)}`, totalsX, currentY, { align: 'right' });

  // Notes
  if (invoice.notes) {
    currentY += 20;
    if (currentY > 260) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Notes:', margin, currentY);
    currentY += 6;
    doc.setFont('helvetica', 'normal');
    const splitNotes = doc.splitTextToSize(invoice.notes, pageWidth - (margin * 2));
    doc.text(splitNotes, margin, currentY);
  }

  // Footer
  const footerText = 'Thank you for your business!';
  doc.setFontSize(9);
  doc.setTextColor(150, 150, 150);
  doc.text(footerText, pageWidth / 2, 280, { align: 'center' });
  doc.text('Generated by BlizFlow', pageWidth / 2, 285, { align: 'center' });

  // Output as Buffer
  const pdfOutput = doc.output('arraybuffer');
  return Buffer.from(pdfOutput);
}
