import { collection, addDoc, doc, getDoc, updateDoc, Timestamp, query, where, getDocs, increment, limit, setDoc, collectionGroup } from 'firebase/firestore';
import { db } from '@/firebase';
import { emailNotifications } from '@/lib/utils/emailNotifications';

export interface CheckoutData {
    ownerId: string;
    pageId?: string;
    email: string;
    phone: string;
    address: {
        street: string;
        city: string;
        country: string;
        zipCode: string;
    };
    companyName?: string;
    receiverName: string;
    paymentMethod: 'cash_on_delivery' | 'pay_now';
    items: any[];
    subtotal: number;
    discount?: number;
    taxes?: number;
    total: number;
    coupon?: any;
    customerId?: string;
}

class StoreOrderService {
    /**
     * Submit a new store order
     */
    async submitOrder(data: CheckoutData) {
        try {
            // 1. Create the order
            const orderData = {
                orderNumber: `STORE-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
                userId: data.ownerId, // For rule compatibility
                ownerId: data.ownerId, // For alternative rules
                customerEmail: data.email,
                customerPhone: data.phone,
                customerName: data.receiverName,
                companyName: data.companyName || '',
                shippingAddress: `${data.address.street}, ${data.address.city}, ${data.address.zipCode}, ${data.address.country}`,
                items: data.items,
                subtotal: data.subtotal,
                discount: data.discount || 0,
                total: data.total,
                coupon: data.coupon || null,
                status: 'pending',
                paymentMethod: data.paymentMethod,
                paymentStatus: data.paymentMethod === 'pay_now' ? 'paid' : 'pending',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
                source: 'online_store',
                customerId: data.customerId || null
            };

            const orderRef = await addDoc(collection(db, 'orders'), orderData);
            const orderId = orderRef.id;

            // 2. Automatically generate an invoice for the owner
            const invoiceData = {
                invoiceNumber: `INV-${Date.now()}`,
                userId: data.ownerId, // The owner who "receives" the revenue
                ownerId: data.ownerId, // Match legacy rules
                clientName: data.receiverName,
                clientEmail: data.email,
                clientPhone: data.phone,
                clientAddress: orderData.shippingAddress,
                companyName: data.companyName || '',
                items: data.items.map(item => ({
                    description: item.productName,
                    quantity: item.quantity,
                    price: item.price,
                    total: item.total
                })),
                subtotal: data.subtotal,
                total: data.total,
                status: data.paymentMethod === 'pay_now' ? 'paid' : 'unpaid',
                dueDate: Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)), // 7 days from now
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now(),
                orderId: orderId,
                notes: `Auto-generated from store order ${orderData.orderNumber}`
            };

            const invoiceRef = await addDoc(collection(db, 'users', data.ownerId, 'invoices'), invoiceData);
            const invoiceId = invoiceRef.id;

            // 2.5. Send in-app notification to owner about invoice creation (Non-blocking)
            import('./pushNotificationService').then(m => {
                const pushNotificationService = m.default;
                pushNotificationService.sendNotification({
                    userId: data.ownerId,
                    title: '📄 New Invoice Created',
                    body: `Invoice ${invoiceData.invoiceNumber} for ${data.receiverName} - $${data.total.toFixed(2)}`,
                    icon: '/icons/icon-192x192.png',
                    url: `/invoices/${invoiceId}`,
                    tag: 'new_invoice',
                    type: 'invoice',
                    requireInteraction: false,
                }).catch(err => console.error('Failed to send invoice notification:', err));
            }).catch(err => console.error('Failed to load notification service:', err));

            // 3. Update inventory for each item
            for (const item of data.items) {
                try {
                    const isPos = item.source?.startsWith('pos_');
                    const productId = item.originalProductId || item.productId;
                    const variantId = item.productId.includes('-') ? item.productId.split('-')[1] : null;

                    if (isPos) {
                        const productRef = doc(db, 'posProducts', productId);
                        await updateDoc(productRef, {
                            stock: increment(-item.quantity)
                        });
                    } else {
                        const productRef = doc(db, 'users', data.ownerId, 'inventory', productId);
                        
                        if (variantId) {
                            // If it's a variant, we need to update the variant inside the array
                            const productSnap = await getDoc(productRef);
                            if (productSnap.exists()) {
                                const productData = productSnap.data();
                                const variants = productData.variants || [];
                                const updatedVariants = variants.map((v: any) => {
                                    if (v.id === variantId) {
                                        return { ...v, quantity: (v.quantity || 0) - item.quantity };
                                    }
                                    return v;
                                });
                                
                                await updateDoc(productRef, {
                                    variants: updatedVariants,
                                    quantity: increment(-item.quantity)
                                });
                            }
                        } else {
                            // Regular inventory product
                            await updateDoc(productRef, {
                                quantity: increment(-item.quantity)
                            });
                        }
                    }
                } catch (error) {
                    console.error(`Failed to update inventory for product ${item.productId}:`, error);
                    // Continue with other items
                }
            }

            // 4. Send Email Notifications
            // 4. Send Email Notifications (Non-blocking)
            (async () => {
                try {
                    // Confirmation email to customer
                    emailNotifications.orderCreated({
                        to: data.email,
                        orderNumber: orderData.orderNumber,
                        amount: data.total.toLocaleString(),
                        variables: {
                            name: data.receiverName,
                            trackingLink: `${window.location.origin}/store/${data.ownerId}/order/${orderId}`
                        }
                    }).catch(err => console.error('Failed to send order email:', err));

                    // Send invoice email to customer
                    emailNotifications.invoiceCreated({
                        to: data.email,
                        invoiceNumber: invoiceData.invoiceNumber,
                        amount: data.total.toLocaleString(),
                        dueDate: invoiceData.dueDate.toDate().toLocaleDateString(),
                        variables: {
                            name: data.receiverName,
                            invoiceId: invoiceId,
                            userId: data.ownerId
                        }
                    }).catch(err => console.error('Failed to send invoice email:', err));

                    // Notify owner if they have an email set
                    const ownerDoc = await getDoc(doc(db, 'users', data.ownerId));
                    const ownerData = ownerDoc.data();
                    
                    // Get page config to check notification settings
                    let notifyOwner = true;
                    if (data.pageId) {
                        try {
                            const pageDoc = await getDoc(doc(db, 'users', data.ownerId, 'productPages', data.pageId));
                            if (pageDoc.exists()) {
                                const pageConfig = pageDoc.data();
                                if (pageConfig.notifyOnOrder === false) {
                                    notifyOwner = false;
                                }
                            }
                        } catch (e) {
                            console.warn('Failed to fetch page config for notification check', e);
                        }
                    }

                    if (notifyOwner && ownerData?.email) {
                        emailNotifications.sendAutomatedEmail({
                            to: ownerData.email,
                            templateId: 'new_order_alert',
                            variables: {
                                orderNumber: orderData.orderNumber,
                                customerName: data.receiverName,
                                totalAmount: data.total.toLocaleString()
                            }
                        }).catch(err => console.error('Failed to send owner notification email:', err));
                    }
                } catch (error) {
                    console.error('Background email notification error:', error);
                }
            })();

            // 5. Apply coupon if one was used
            if (data.coupon && data.coupon.coupon?.id) {
                try {
                    const couponServiceModule = await import('./couponService');
                    const couponService = couponServiceModule.default;
                    await couponService.applyCoupon(data.ownerId, data.coupon.coupon.id);
                } catch (couponError) {
                    console.error('Failed to apply coupon:', couponError);
                    // Don't fail the order for coupon application errors
                }
            }

            // 6. Automatically update/create CRM Contact
            try {
                const contactsRef = collection(db, 'users', data.ownerId, 'contacts');
                const contactQuery = query(contactsRef, where('email', '==', data.email), limit(1));
                const contactSnap = await getDocs(contactQuery);

                if (!contactSnap.empty) {
                    // Update existing contact
                    const contactDoc = contactSnap.docs[0];
                    await updateDoc(doc(db, 'users', data.ownerId, 'contacts', contactDoc.id), {
                        lastPurchaseDate: Timestamp.now(),
                        totalOrders: increment(1),
                        totalSpent: increment(data.total),
                        phone: data.phone || contactDoc.data().phone,
                        name: data.receiverName || contactDoc.data().name,
                        updatedAt: Timestamp.now()
                    });
                } else {
                    // Create new contact
                    await addDoc(contactsRef, {
                        name: data.receiverName,
                        email: data.email,
                        phone: data.phone || null,
                        company: data.companyName || null,
                        totalOrders: 1,
                        totalSpent: data.total,
                        firstPurchaseDate: Timestamp.now(),
                        lastPurchaseDate: Timestamp.now(),
                        createdAt: Timestamp.now(),
                        updatedAt: Timestamp.now(),
                        source: 'online_store'
                    });
                }
            } catch (crmError) {
                console.error('Failed to update CRM contact:', crmError);
            }

            // 7. Update Owner Revenue Stats
            try {
                const statsRef = doc(db, 'users', data.ownerId, 'stats', 'global');
                await setDoc(statsRef, {
                    totalRevenue: increment(data.total),
                    totalOrders: increment(1),
                    lastOrderAt: Timestamp.now()
                }, { merge: true });
            } catch (statsError) {
                console.error('Failed to update owner stats:', statsError);
            }

            // 8. Low Stock Automated Alerts
            for (const item of data.items) {
                try {
                    const productRef = doc(db, 'users', data.ownerId, 'inventory', item.productId);
                    const productSnap = await getDoc(productRef);
                    if (productSnap.exists()) {
                        const productData = productSnap.data();
                        const newQty = (productData.quantity || 0); // Already decremented in step 3
                        const threshold = productData.lowStockThreshold || 5;
                        
                        if (newQty <= threshold) {
                            const pushNotificationService = (await import('./pushNotificationService')).default;
                            await pushNotificationService.sendNotification({
                                userId: data.ownerId,
                                title: '⚠️ Low Stock Alert',
                                body: `Product "${productData.name}" is low on stock (${newQty} left).`,
                                icon: '/icons/icon-192x192.png',
                                url: `/inventory`,
                                tag: `low_stock_${item.productId}`,
                                type: 'system',
                                requireInteraction: true,
                            });
                        }
                    }
                } catch (stockAlertError) {
                    console.error('Failed to send stock alert:', stockAlertError);
                }
            }

            // 9. Send in-app notification to owner about new order
            try {
                const pushNotificationService = (await import('./pushNotificationService')).default;
                await pushNotificationService.sendNotification({
                    userId: data.ownerId,
                    title: '🛒 New Order Received',
                    body: `New order ${orderData.orderNumber} from ${data.receiverName} for $${data.total.toFixed(2)}`,
                    icon: '/icons/icon-192x192.png',
                    url: `/business?tab=orders`,
                    tag: 'new_order',
                    type: 'order',
                    requireInteraction: false,
                });
            } catch (notificationError) {
                console.error('Failed to send in-app notification:', notificationError);
                // Don't fail the order if notification fails
            }

            // 10. Log business activity for live dashboard
            try {
                const activityService = (await import('./activityService')).default;
                await activityService.logOrder(data.ownerId, orderId, data.total, data.receiverName);
            } catch (activityError) {
                console.error('Failed to log business activity:', activityError);
            }

            return { success: true, orderId, orderNumber: orderData.orderNumber };
        } catch (error: any) {
            console.error('Error submitting order:', error);
            return { success: false, error: error.message || 'Failed to process order' };
        }
    }

    /**
     * Get order status and details (publicly accessible)
     */
    async getOrderTracking(orderId: string) {
        try {
            const orderDoc = await getDoc(doc(db, 'orders', orderId));
            if (!orderDoc.exists()) return null;
            return { id: orderDoc.id, ...orderDoc.data() };
        } catch (error) {
            console.error('Error getting order tracking:', error);
            return null;
        }
    }

    /**
     * Get invoice by order ID
     */
    async getInvoiceByOrderId(orderId: string) {
        try {
            const invoicesRef = collectionGroup(db, 'invoices');
            const q = query(invoicesRef, where('orderId', '==', orderId), limit(1));
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                return null;
            }

            const invoiceDoc = snapshot.docs[0];
            return {
                id: invoiceDoc.id,
                ...invoiceDoc.data()
            };
        } catch (error) {
            console.error('Error fetching invoice:', error);
            return null;
        }
    }
}

const storeOrderService = new StoreOrderService();
export default storeOrderService;
