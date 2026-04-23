import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  try {
    const { invoiceId } = await params;

    // Get invoice from Firestore
    const invoiceDoc = await getDoc(doc(db, 'invoices', invoiceId));

    if (!invoiceDoc.exists()) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    const invoice = invoiceDoc.data();

    // Generate PDF HTML
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>Invoice ${invoice.invoiceNumber}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              margin: 40px;
              color: #333;
            }
            .header {
              border-bottom: 2px solid #000;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .invoice-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
            }
            .info-section {
              flex: 1;
            }
            .info-section h3 {
              margin-top: 0;
              color: #666;
              font-size: 14px;
              text-transform: uppercase;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
            }
            th {
              background-color: #f5f5f5;
              padding: 10px;
              text-align: left;
              border-bottom: 2px solid #ddd;
            }
            td {
              padding: 10px;
              border-bottom: 1px solid #eee;
            }
            .total-section {
              text-align: right;
              margin-top: 20px;
            }
            .total-row {
              display: flex;
              justify-content: flex-end;
              margin-bottom: 10px;
            }
            .total-label {
              width: 150px;
              text-align: right;
              padding-right: 20px;
            }
            .total-value {
              width: 100px;
              text-align: right;
              font-weight: bold;
            }
            .grand-total {
              font-size: 18px;
              font-weight: bold;
              border-top: 2px solid #000;
              padding-top: 10px;
            }
            .footer {
              margin-top: 50px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              text-align: center;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>INVOICE</h1>
            <p style="font-size: 24px; font-weight: bold; margin: 0;">${invoice.invoiceNumber}</p>
          </div>
          
          <div class="invoice-info">
            <div class="info-section">
              <h3>Bill To:</h3>
              <p><strong>${invoice.customerName || 'N/A'}</strong></p>
              ${invoice.userEmail ? `<p>${invoice.userEmail}</p>` : ''}
            </div>
            <div class="info-section">
              <h3>Invoice Details:</h3>
              <p><strong>Date:</strong> ${invoice.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</p>
              ${invoice.dueDate ? `<p><strong>Due Date:</strong> ${invoice.dueDate.toDate?.()?.toLocaleDateString() || 'N/A'}</p>` : ''}
              <p><strong>Status:</strong> ${invoice.status}</p>
            </div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${(invoice.items || []).map((item: any) => `
                <tr>
                  <td>${item.description || 'N/A'}</td>
                  <td>${item.quantity || 0}</td>
                  <td>$${(item.price || 0).toFixed(2)}</td>
                  <td>$${(item.total || 0).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="total-section">
            <div class="total-row">
              <div class="total-label">Subtotal:</div>
              <div class="total-value">$${(invoice.subtotal || 0).toFixed(2)}</div>
            </div>
            <div class="total-row">
              <div class="total-label">Tax:</div>
              <div class="total-value">$${(invoice.tax || 0).toFixed(2)}</div>
            </div>
            <div class="total-row grand-total">
              <div class="total-label">Total:</div>
              <div class="total-value">$${(invoice.total || 0).toFixed(2)}</div>
            </div>
          </div>
          
          <div class="footer">
            <p>Thank you for your business!</p>
          </div>
        </body>
      </html>
    `;

    // In a production environment, you would use a server-side PDF library
    // For now, we'll return the HTML and let the client handle PDF generation
    // Or use a service like @react-pdf/renderer or jsPDF

    // For this example, we'll use a simple approach with window.print()
    // In production, use a proper PDF generation library

    return NextResponse.json({
      html,
      invoice: invoice,
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Alternative: Use a PDF generation service
    // const pdfResponse = await fetch('https://api.pdfgenerator.com/v1/documents', {
    //   method: 'POST',
    //   headers: { 'Authorization': `Bearer ${process.env.PDF_API_KEY}` },
    //   body: JSON.stringify({ html }),
    // });
    // return new NextResponse(pdfResponse.body, {
    //   headers: { 'Content-Type': 'application/pdf' },
    // });
  } catch (error: any) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF', details: error.message },
      { status: 500 }
    );
  }
}

