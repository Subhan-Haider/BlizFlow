import { collection, doc, getDoc, Timestamp, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '@/firebase';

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
    paymentIntentId?: string;
    paymentStatus?: string;
    status?: string;
}

class StoreOrderService {
    /**
     * Submit a new store order via server-side API
     */
    async submitOrder(data: CheckoutData) {
        try {
            const response = await fetch('/api/store/place-order', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            });

            const result = await response.json();

            if (!result.success) {
                return { success: false, error: result.error };
            }

            const orderId = result.orderId;

            // Send non-blocking notification to owner
            try {
                import('./pushNotificationService').then(m => {
                    const pushNotificationService = m.default;
                    pushNotificationService.sendNotification({
                        userId: data.ownerId,
                        title: '🛒 New Order Received',
                        body: `New order from ${data.receiverName} for $${data.total.toFixed(2)}`,
                        icon: '/icons/icon-192x192.png',
                        url: `/business?tab=orders`,
                        tag: 'new_order',
                        type: 'order',
                        requireInteraction: false,
                    }).catch(err => console.warn('Push notification failed:', err));
                });
            } catch (e) {
                console.warn('Notification service failed:', e);
            }

            return { success: true, orderId };
        } catch (error: any) {
            console.error('Error submitting order via API:', error);
            return { success: false, error: error.message || 'An unexpected error occurred' };
        }
    }

    /**
     * Get order status and details (publicly accessible)
     */
    async getOrderTracking(orderId: string) {
        try {
            const orderDoc = await getDoc(doc(db, 'orders', orderId));
            if (orderDoc.exists()) {
                return { id: orderDoc.id, ...orderDoc.data() };
            }
            return null;
        } catch (error) {
            console.error('Error getting order tracking:', error);
            return null;
        }
    }

    /**
     * Get orders for a specific owner/user
     */
    async getOwnerOrders(ownerId: string) {
        try {
            const q = query(
                collection(db, 'orders'),
                where('ownerId', '==', ownerId)
            );
            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting owner orders:', error);
            throw error;
        }
    }

    /**
     * Update order status
     */
    async updateOrderStatus(orderId: string, status: string) {
        try {
            const { updateDoc } = await import('firebase/firestore');
            const orderRef = doc(db, 'orders', orderId);
            await updateDoc(orderRef, {
                status,
                updatedAt: Timestamp.now()
            });
            return { success: true };
        } catch (error: any) {
            console.error('Error updating order status:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get invoice associated with an order
     */
    async getInvoiceByOrderId(orderId: string) {
        try {
            // First get the order to find the ownerId
            const orderDoc = await getDoc(doc(db, 'orders', orderId));
            if (!orderDoc.exists()) return null;
            
            const orderData = orderDoc.data();
            const ownerId = orderData.ownerId;
            
            // Query the owner's invoices for this orderId
            // Note: This may require specific Firestore rules to allow public read by orderId
            const q = query(
                collection(db, 'users', ownerId, 'invoices'),
                where('orderId', '==', orderId),
                limit(1)
            );
            
            const snapshot = await getDocs(q);
            if (!snapshot.empty) {
                return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
            }
            return null;
        } catch (error) {
            console.error('Error getting invoice by order ID:', error);
            return null;
        }
    }
}

const storeOrderService = new StoreOrderService();
export default storeOrderService;
