/**
 * Pay Slip PDF Generation Utilities
 * Uses html2canvas and jsPDF to generate PDF from HTML
 */

export interface PDFOptions {
  filename?: string;
  format?: 'A4' | 'Letter' | 'Legal';
  orientation?: 'portrait' | 'landscape';
  margin?: number;
}

/**
 * Generate PDF from HTML element
 */
export async function generatePDFFromHTML(
  htmlElement: HTMLElement | string,
  options: PDFOptions = {}
): Promise<Blob> {
  try {
    // Dynamic import to avoid build errors if libraries are not installed
    let html2canvas: any;
    let jsPDF: any;

    try {
      html2canvas = (await import('html2canvas')).default;
      jsPDF = (await import('jspdf')).default;
    } catch (importError) {
      // Libraries not installed - fallback to print dialog
      throw new Error('PDF libraries not installed. Please install html2canvas and jspdf.');
    }

    let element: HTMLElement;

    if (typeof htmlElement === 'string') {
      // Create temporary element from HTML string
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlElement;
      document.body.appendChild(tempDiv);
      element = tempDiv;
    } else {
      element = htmlElement;
    }

    // Generate canvas from HTML
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');

    // Calculate dimensions
    const format = options.format || 'A4';
    const orientation = options.orientation || 'portrait';
    const margin = options.margin || 20;

    let width: number, height: number;
    if (format === 'A4') {
      width = orientation === 'portrait' ? 210 : 297;
      height = orientation === 'portrait' ? 297 : 210;
    } else if (format === 'Letter') {
      width = orientation === 'portrait' ? 216 : 279;
      height = orientation === 'portrait' ? 279 : 216;
    } else {
      width = orientation === 'portrait' ? 216 : 356;
      height = orientation === 'portrait' ? 356 : 216;
    }

    // Create PDF
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: [width, height],
    });

    const imgWidth = width - (margin * 2);
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Add image to PDF
    pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, imgHeight);

    // Clean up temporary element if created
    if (typeof htmlElement === 'string' && element.parentNode) {
      element.parentNode.removeChild(element);
    }

    // Return as Blob
    return pdf.output('blob');
  } catch (error: any) {
    console.error('Error generating PDF:', error);
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
}

/**
 * Generate PDF from HTML string (server-side compatible)
 */
export async function generatePDFFromHTMLString(
  htmlString: string,
  options: PDFOptions = {}
): Promise<Buffer> {
  try {
    // For server-side, we can use a server-side PDF library
    // For now, return a placeholder
    // In production, implement with a server-side library
    throw new Error('Server-side PDF generation not yet implemented. Use client-side method.');
  } catch (error: any) {
    console.error('Error generating PDF from string:', error);
    throw error;
  }
}

/**
 * Download PDF
 */
export async function downloadPDF(
  htmlElement: HTMLElement | string,
  filename: string = 'payslip.pdf',
  options: PDFOptions = {}
): Promise<void> {
  try {
    const blob = await generatePDFFromHTML(htmlElement, options);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error: any) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
}

