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
        const orderId = orderRef.id;
        const invoiceRef = adminDb.collection('users').doc(ownerId).collection('invoices').doc();
        const invoiceId = invoiceRef.id;

        // Add invoice link to order
        (orderData as any).invoiceId = invoiceId;

        batch.set(orderRef, orderData);

        // 2. Fetch merchant company settings for proper invoice branding
        const companySettingsSnap = await adminDb.collection('users').doc(ownerId).collection('settings').doc('company').get();
        const companyData = companySettingsSnap.exists ? companySettingsSnap.data() : {};
        
        // 3. Create invoice in user's subcollection
        const invoiceData = {
            invoiceNumber: `INV-${Date.now()}`,
            userId: ownerId,
            ownerId: ownerId,
            clientName: receiverName,
            clientEmail: email,
            clientPhone: phone,
            clientAddress: orderData.shippingAddress,
            // Header information from Merchant settings
            companyName: companyData?.companyName || 'BlizFlow',
            companyAddress: companyData?.companyAddress || '',
            companyPhone: companyData?.companyPhone || '',
            companyEmail: companyData?.companyEmail || '',
            logoUrl: companyData?.logoUrl || null,
            // Customer company (saved for reference but not used in header)
            customerCompany: companyName || '', 
            items: items.map((item: any) => ({
                description: item.productName,
                quantity: item.quantity,
                price: item.price,
                total: item.total
            })),
            subtotal,
            total,
            status: (paymentStatus === 'paid' || paymentMethod === 'pay_now') ? 'paid' : 'unpaid',
            // Use ISO strings for PDF generator compatibility
            issueDate: new Date().toISOString(),
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            orderId: orderId,
            notes: `Auto-generated from store order ${orderNumber}`
        };

        batch.set(invoiceRef, invoiceData);

        // Update order data company name to use merchant name for emails
        (orderData as any).companyName = invoiceData.companyName;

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

        // 7. Send confirmation email to customer
        try {
            const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online';
            const trackingLink = `${appUrl}/store/${ownerId}/order/${orderId}`;
            const invoiceLink = `${appUrl}/store/${ownerId}/invoice/${invoiceRef.id}`;
            
            const emailHtml = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #3B82F6;">Order Confirmed!</h1>
                        <p style="color: #666;">Thank you for your purchase from ${orderData.companyName || 'our store'}.</p>
                    </div>
                    
                    <div style="background-color: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
                        <p style="margin: 0; color: #9ca3af; text-transform: uppercase; font-size: 12px; font-weight: bold;">Order Number</p>
                        <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: bold;">#${orderNumber}</p>
                    </div>
                    
                    <div style="margin-bottom: 25px;">
                        <h3 style="border-bottom: 1px solid #eee; padding-bottom: 10px;">Order Summary</h3>
                        ${items.map((item: any) => `
                            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                                <span>${item.productName} x ${item.quantity}</span>
                                <span style="font-weight: bold;">$${item.total.toFixed(2)}</span>
                            </div>
                        `).join('')}
                        <div style="border-top: 2px solid #eee; padding-top: 10px; margin-top: 10px; display: flex; justify-content: space-between; font-weight: bold; font-size: 18px;">
                            <span>Total</span>
                            <span style="color: #3B82F6;">$${total.toFixed(2)}</span>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 30px; line-height: 1.6;">
                        <p><strong>Shipping to:</strong><br>${orderData.shippingAddress}</p>
                        <p><strong>Payment Method:</strong><br>${paymentMethod.replace(/_/g, ' ')}</p>
                    </div>
                    
                    <div style="text-align: center;">
                        <a href="${trackingLink}" style="display: inline-block; background-color: #3B82F6; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 10px; margin-right: 10px;">Track Order Status</a>
                        <a href="${invoiceLink}" style="display: inline-block; background-color: #10B981; color: white; padding: 12px 25px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-bottom: 10px;">View Digital Invoice</a>
                    </div>
                    
                    <div style="margin-top: 40px; text-align: center; font-size: 12px; color: #9ca3af;">
                        <p>If you have any questions, please reply to this email.</p>
                        <p>&copy; ${new Date().getFullYear()} BlizFlow. All rights reserved.</p>
                    </div>
                </div>
            `;

            const emailRoutingService = (await import('@/services/emailRoutingService')).default;
            await emailRoutingService.sendEmail('notifications', {
                to: email,
                from: 'noreply@blizflow.online',
                subject: `Order Confirmation - #${orderNumber}`,
                html: emailHtml
            });
        } catch (emailError) {
            console.error('Failed to send customer confirmation email:', emailError);
        }

        // 8. Notify owner via email
        try {
            const emailRoutingService = (await import('@/services/emailRoutingService')).default;
            const ownerDoc = await adminDb.collection('users').doc(ownerId).get();
            const ownerEmail = ownerDoc.data()?.email;
            
            if (ownerEmail) {
                await emailRoutingService.sendEmail('notifications', {
                    to: ownerEmail,
                    from: 'noreply@blizflow.online',
                    subject: `New Store Order! - #${orderNumber}`,
                    html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px;">
                            <h2>You have a new order!</h2>
                            <p>Order <strong>#${orderNumber}</strong> was just placed on your store.</p>
                            <p><strong>Customer:</strong> ${receiverName} (${email})</p>
                            <p><strong>Total:</strong> $${total.toFixed(2)}</p>
                            <p><strong>Method:</strong> ${paymentMethod}</p>
                            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online'}/business?tab=orders" style="display: inline-block; background: #3B82F6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 15px;">Manage Order</a>
                        </div>
                    `
                });
            }
        } catch (err) {
            console.error('Failed to notify owner via email:', err);
        }

        return NextResponse.json({ success: true, orderId });
    } catch (error: any) {
        console.error('Error placing order:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
