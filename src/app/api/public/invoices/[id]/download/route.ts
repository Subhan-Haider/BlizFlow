import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { generateInvoicePDFBuffer } from '@/lib/utils/server-pdf';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: invoiceId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Authentication token required' }, { status: 401 });
    }

    // Decode token (userId:invoiceId)
    let userId: string;
    try {
      const decoded = Buffer.from(token, 'base64').toString();
      const [uId, invId] = decoded.split(':');
      
      if (invId !== invoiceId) {
        return NextResponse.json({ error: 'Invalid token for this invoice' }, { status: 403 });
      }
      userId = uId;
    } catch (e) {
      return NextResponse.json({ error: 'Invalid token format' }, { status: 400 });
    }

    if (!adminDb) {
      return NextResponse.json(
        { 
          error: 'Invoice system is not fully configured.',
          details: 'Firebase Admin SDK credentials are missing. Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in your .env.local file.'
        }, 
        { status: 500 }
      );
    }

    // Get invoice from Firestore using Admin SDK (bypasses rules)
    let invoiceDoc = await adminDb.collection('users').doc(userId).collection('invoices').doc(invoiceId).get();

    // Fallback for older invoices saved in the root collection
    if (!invoiceDoc.exists) {
      invoiceDoc = await adminDb.collection('invoices').doc(invoiceId).get();
    }

    if (!invoiceDoc.exists) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const invoice = invoiceDoc.data() as any;

    // --- ENFORCE VIEW LIMIT ---
    // Check if link is expired (limit reached via viewing)
    const settingsDoc = await adminDb.collection('users').doc(userId).collection('settings').doc('invoice').get();
    const settingsData = settingsDoc.exists ? settingsDoc.data() : {};
    const viewLimit = settingsData?.publicViewLimit || 0;
    const currentViewCount = invoice?.viewCount || 0;

    if (viewLimit > 0 && currentViewCount >= viewLimit) {
      return NextResponse.json(
        { error: 'Link expired', details: 'The maximum access limit for this invoice has been reached.' },
        { status: 403 }
      );
    }
    // --------------------------

    // Generate PDF buffer
    const pdfBuffer = await generateInvoicePDFBuffer({
      ...invoice,
      invoiceNumber: invoice.invoiceNumber || invoiceId,
      // Ensure numeric fields are numbers
      total: Number(invoice.total || 0),
      subtotal: Number(invoice.subtotal || 0),
      tax: Number(invoice.tax || 0),
      lineItems: (invoice.items || invoice.lineItems || []).map((item: any) => ({
        description: item.description || 'Item',
        quantity: Number(item.quantity || 0),
        unitPrice: Number(item.price || item.unitPrice || 0),
        total: Number(item.total || 0),
      })),
    });

    // Return PDF response
    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Invoice-${invoice.invoiceNumber || invoiceId}.pdf"`,
      },
    });
  } catch (error: any) {
    console.error('Public PDF download error:', error);
    return NextResponse.json(
      { error: 'Failed to download PDF', details: error.message },
      { status: 500 }
    );
  }
}
