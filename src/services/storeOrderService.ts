import { collection, doc, getDoc, Timestamp, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '@/firebase';

class StoreOrderService {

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
    async getInvoiceByOrderId(orderId: string, ownerId?: string) {
        try {
            let resolvedOwnerId = ownerId;
            
            // If ownerId not provided, fetch the order first
            if (!resolvedOwnerId) {
                const orderDoc = await getDoc(doc(db, 'orders', orderId));
                if (!orderDoc.exists()) return null;
                resolvedOwnerId = orderDoc.data().ownerId;
            }

            if (!resolvedOwnerId) return null;

            const response = await fetch(`/api/store/get-invoice?orderId=${orderId}&ownerId=${resolvedOwnerId}`);
            if (!response.ok) return null;

            const result = await response.json();
            if (result.success) {
                return result.invoice;
            }
            return null;
        } catch (error) {
            console.error('Error getting invoice by order ID via API:', error);
            return null;
        }
    }
}

const storeOrderService = new StoreOrderService();
export default storeOrderService;
