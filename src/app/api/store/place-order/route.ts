import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
    try {
        const data = await req.json();
        const { 
            ownerId, email, phone, address, 
            receiverName, companyName, paymentMethod, 
            items, subtotal, discount, taxes, total, 
            coupon, customerId, pageId, paymentIntentId,
            paymentStatus, status
        } = data;

        if (!adminDb) {
            return NextResponse.json({ success: false, error: 'Firebase Admin not configured' }, { status: 500 });
        }

        const batch = adminDb.batch();

        // 1. Create the order in root collection
        const orderNumber = `STORE-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        const orderData = {
            orderNumber,
            userId: ownerId,
            ownerId: ownerId,
            customerEmail: email,
            customerPhone: phone,
            customerName: receiverName,
            companyName: companyName || '',
            shippingAddress: `${address.street}, ${address.city}, ${address.zipCode}, ${address.country}`,
            items,
            subtotal,
            discount: discount || 0,
            taxes: taxes || 0,
            total,
            coupon: coupon || null,
            status: status || 'pending',
            paymentMethod,
            paymentStatus: paymentStatus || (paymentMethod === 'pay_now' ? 'paid' : 'pending'),
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            source: 'online_store',
            customerId: customerId || null,
            pageId: pageId || null,
            paymentIntentId: paymentIntentId || null
        };

        const orderRef = adminDb.collection('orders').doc();
        batch.set(orderRef, orderData);
        const orderId = orderRef.id;

        // 2. Create invoice in user's subcollection
        const invoiceData = {
            invoiceNumber: `INV-${Date.now()}`,
            userId: ownerId,
            ownerId: ownerId,
            clientName: receiverName,
            clientEmail: email,
            clientPhone: phone,
            clientAddress: orderData.shippingAddress,
            companyName: companyName || '',
            items: items.map((item: any) => ({
                description: item.productName,
                quantity: item.quantity,
                price: item.price,
                total: item.total
            })),
            subtotal,
            total,
            status: (paymentStatus === 'paid' || paymentMethod === 'pay_now') ? 'paid' : 'unpaid',
            dueDate: Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            orderId: orderId,
            notes: `Auto-generated from store order ${orderNumber}`
        };

        const invoiceRef = adminDb.collection('users').doc(ownerId).collection('invoices').doc();
        batch.set(invoiceRef, invoiceData);

        // 3. Update stock levels
        for (const item of items) {
            if (item.originalProductId) {
                const isPos = item.source?.startsWith('pos_');
                const productId = item.originalProductId;
                const productRef = isPos 
                    ? adminDb.collection('posProducts').doc(productId)
                    : adminDb.collection('users').doc(ownerId).collection('inventory').doc(productId);
                
                // For variants, we also need to update the variant quantity
                if (item.productId.includes('-')) {
                    const variantId = item.productId.split('-').pop();
                    const productDoc = await productRef.get();
                    if (productDoc.exists) {
                        const pData = productDoc.data();
                        const variants = pData?.variants || [];
                        const updatedVariants = variants.map((v: any) => {
                            if (v.id === variantId) {
                                return { ...v, quantity: Math.max(0, (v.quantity || 0) - item.quantity) };
                            }
                            return v;
                        });
                        batch.update(productRef, { 
                            variants: updatedVariants,
                            quantity: FieldValue.increment(-item.quantity),
                            updatedAt: Timestamp.now()
                        });
                    }
                } else {
                    batch.update(productRef, { 
                        [isPos ? 'stock' : 'quantity']: FieldValue.increment(-item.quantity),
                        updatedAt: Timestamp.now()
                    });
                }
            }
        }

        // 4. Update CRM Contact
        const contactsRef = adminDb.collection('users').doc(ownerId).collection('contacts');
        const contactSnap = await contactsRef.where('email', '==', email).limit(1).get();

        if (!contactSnap.empty) {
            const contactDoc = contactSnap.docs[0];
            batch.update(contactDoc.ref, {
                lastPurchaseDate: Timestamp.now(),
                totalOrders: FieldValue.increment(1),
                totalSpent: FieldValue.increment(total),
                phone: phone || contactDoc.data().phone,
                name: receiverName || contactDoc.data().name,
                updatedAt: Timestamp.now()
            });
        } else {
            const newContactRef = contactsRef.doc();
            batch.set(newContactRef, {
                name: receiverName,
                email: email,
                phone: phone || null,
                company: companyName || null,
                totalOrders: 1,
                totalSpent: total,
                firstPurchaseDate: Timestamp.now(),
                lastPurchaseDate: Timestamp.now(),
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
                source: 'online_store'
            });
        }

        // 5. Update Owner Revenue Stats
        const statsRef = adminDb.collection('users').doc(ownerId).collection('stats').doc('global');
        batch.set(statsRef, {
            totalRevenue: FieldValue.increment(total),
            totalOrders: FieldValue.increment(1),
            lastOrderAt: Timestamp.now()
        }, { merge: true });

        // 6. Apply Coupon if used
        if (coupon && coupon.coupon?.id) {
            const couponRef = adminDb.collection('users').doc(ownerId).collection('coupons').doc(coupon.coupon.id);
            batch.update(couponRef, {
                usedCount: FieldValue.increment(1),
                updatedAt: Timestamp.now()
            });
        }

        await batch.commit();

        return NextResponse.json({ success: true, orderId });
    } catch (error: any) {
        console.error('Error placing order:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
