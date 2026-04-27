import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

/**
 * Server-side API to retrieve invoice details for a public order tracking page.
 * Bypasses client-side permission restrictions for the 'invoices' subcollection.
 */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const orderId = searchParams.get('orderId');
        const ownerId = searchParams.get('ownerId');

        if (!orderId || !ownerId) {
            return NextResponse.json({ success: false, error: 'Missing orderId or ownerId' }, { status: 400 });
        }

        if (!adminDb) {
            return NextResponse.json({ success: false, error: 'Firebase Admin not configured' }, { status: 500 });
        }

        // Query the owner's invoices for this orderId
        let actualOwnerId = ownerId;
        
        // Resolve slug if needed
        if (actualOwnerId.length < 20) {
            const slugDoc = await adminDb.collection('slugs').doc(actualOwnerId.toLowerCase()).get();
            if (slugDoc.exists) {
                actualOwnerId = slugDoc.data()?.userId;
            }
        }

        if (!actualOwnerId) {
            return NextResponse.json({ success: false, error: 'Could not resolve ownerId' }, { status: 400 });
        }

        const invoicesRef = adminDb.collection('users').doc(actualOwnerId).collection('invoices');
        const snapshot = await invoicesRef.where('orderId', '==', orderId).limit(1).get();

        if (snapshot.empty) {
            return NextResponse.json({ success: false, error: 'Invoice not found' }, { status: 404 });
        }

        const invoiceDoc = snapshot.docs[0];
        const invoiceData = invoiceDoc.data();

        return NextResponse.json({
            success: true,
            invoice: {
                id: invoiceDoc.id,
                ...invoiceData
            }
        });
    } catch (error: any) {
        console.error('Error fetching invoice via API:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
