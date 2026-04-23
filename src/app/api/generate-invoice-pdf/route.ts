import { NextRequest, NextResponse } from 'next/server';
import { generateInvoiceHTML } from '@/lib/utils/invoice-pdf';

/**
 * API Route to generate invoice PDF
 * Returns PDF as base64 string for email attachment
 */

export async function POST(request: NextRequest) {
  try {
    const { invoice } = await request.json();

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice data is required' },
        { status: 400 }
      );
    }

    // Generate HTML content with theme
    const htmlContent = await generateInvoiceHTML(invoice);

    // For now, return HTML content
    // In production, you'd use a server-side PDF library
    // For email attachment, we can use the HTML or convert to PDF server-side

    // Return HTML content that can be converted to PDF
    return NextResponse.json({
      html: htmlContent,
      // In production, you'd generate actual PDF here
      // For now, the email will include HTML content
    });
  } catch (error: any) {
    console.error('Error generating invoice PDF:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate PDF' },
      { status: 500 }
    );
  }
}

