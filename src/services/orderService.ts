import { collection, addDoc, query, where, getDocs, doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import roleService from './roleService';

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Order {
  id?: string;
  orderNumber: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  ownerId: string; // The owner who manages this order
  items: OrderItem[];
  subtotal: number;
  tax?: number;
  total: number;
  status: OrderStatus;
  paymentMethod?: string; // Payment method type (cash, card, etc.)
  paymentMethodId?: string; // ID of the payment method used
  paymentStatus?: 'pending' | 'paid' | 'failed' | 'refunded';
  shippingAddress?: string;
  notes?: string;
  createdAt: any;
  updatedAt: any;
}

class OrderService {
  /**
   * Create order (customer places order)
   */
  async createOrder(
    customerId: string,
    ownerId: string,
    items: OrderItem[],
    shippingAddress?: string,
    notes?: string,
    paymentMethod?: string,
    paymentMethodId?: string
  ): Promise<{ success: boolean; orderId?: string; error?: string }> {
    try {
      // Get customer info
      const customerDoc = await getDoc(doc(db, 'users', customerId));
      if (!customerDoc.exists()) {
        return { success: false, error: 'Customer not found' };
      }
      const customerData = customerDoc.data();

      // Calculate totals
      const subtotal = items.reduce((sum, item) => sum + item.total, 0);
      const tax = subtotal * 0.1; // 10% tax (adjust as needed)
      const total = subtotal + tax;

      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      const order: Order = {
        orderNumber,
        customerId,
        customerEmail: customerData.email || '',
        customerName: customerData.name || customerData.email || 'Customer',
        ownerId,
        items,
        subtotal,
        tax,
        total,
        status: 'pending',
        paymentMethod: paymentMethod || 'cash',
        paymentMethodId: paymentMethodId || undefined,
        paymentStatus: 'pending',
        shippingAddress,
        notes,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, 'orders'), order);

      // Send email notification to customer
      if (order.customerEmail) {
        try {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');
          await emailNotifications.orderCreated({
            to: order.customerEmail,
            orderNumber: order.orderNumber,
            amount: order.total.toFixed(2),
            variables: {
              name: order.customerName || 'Customer',
            },
          });
        } catch (emailError) {
          console.error('Failed to send order confirmation email:', emailError);
          // Don't fail if email fails
        }
      }

      // Send in-app notification to owner about new order
      try {
        const pushNotificationService = (await import('./pushNotificationService')).default;
        await pushNotificationService.sendNotification({
          userId: ownerId,
          title: '🛒 New Order Received',
          body: `New order ${order.orderNumber} from ${order.customerName} for $${order.total.toFixed(2)}`,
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

      return { success: true, orderId: docRef.id };
    } catch (error: any) {
      console.error('Error creating order:', error);
      return { success: false, error: error.message || 'Failed to create order' };
    }
  }

  /**
   * Get orders for owner/staff
   */
  async getOrders(ownerId: string): Promise<Order[]> {
    try {
      const q = query(collection(db, 'orders'), where('ownerId', '==', ownerId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
    } catch (error) {
      console.error('Error getting orders:', error);
      return [];
    }
  }

  /**
   * Get orders for customer
   */
  async getCustomerOrders(customerId: string): Promise<Order[]> {
    try {
      const q = query(collection(db, 'orders'), where('customerId', '==', customerId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
    } catch (error) {
      console.error('Error getting customer orders:', error);
      return [];
    }
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean> {
    try {
      const orderDoc = await getDoc(doc(db, 'orders', orderId));
      if (!orderDoc.exists()) {
        return false;
      }

      const orderData = orderDoc.data() as Order;
      const previousStatus = orderData.status;

      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: Timestamp.now(),
      });

      // If order is cancelled, restore inventory
      if (status === 'cancelled' && previousStatus !== 'cancelled') {
        const { increment } = await import('firebase/firestore');
        const ownerIdForLookup = (orderData as any).ownerId || (orderData as any).userId;
        let restoredCount = 0;
        let failedCount = 0;

        for (const item of orderData.items) {
          try {
            const isPos = (item as any).source?.startsWith('pos_');
            
            // Resolve productId and variantId robustly
            let productId: string;
            let variantId: string | null;

            if ((item as any).variantId) {
              // Modern format: explicit variantId field on item
              productId = (item as any).originalProductId || item.productId;
              variantId = (item as any).variantId;
            } else if ((item as any).originalProductId) {
              // Legacy format: originalProductId + combined id like "productId-variantId"
              productId = (item as any).originalProductId;
              const combinedId = item.productId;
              variantId = combinedId.startsWith(productId + '-')
                ? combinedId.slice(productId.length + 1)
                : null;
            } else {
              // Fallback
              productId = item.productId;
              variantId = null;
            }

            if (!ownerIdForLookup && !isPos) {
              console.error(`Order ${orderId} missing ownerId — cannot restore stock for ${productId}`);
              failedCount++;
              continue;
            }

            if (isPos) {
              const productRef = doc(db, 'posProducts', productId);
              await updateDoc(productRef, { stock: increment(item.quantity) });
              restoredCount++;
            } else {
              const productRef = doc(db, 'users', ownerIdForLookup, 'inventory', productId);
              
              if (variantId) {
                const productSnap = await getDoc(productRef);
                if (productSnap.exists()) {
                  const productDataInfo = productSnap.data();
                  const variants = productDataInfo.variants || [];
                  const updatedVariants = variants.map((v: any) => {
                    if (v.id === variantId) {
                      return { ...v, quantity: (v.quantity || 0) + item.quantity };
                    }
                    return v;
                  });
                  // Recalculate total quantity from all variants
                  const totalQty = updatedVariants.reduce((sum: number, v: any) => sum + (v.quantity || 0), 0);
                  await updateDoc(productRef, {
                    variants: updatedVariants,
                    quantity: totalQty
                  });
                  restoredCount++;
                }
              } else {
                await updateDoc(productRef, { quantity: increment(item.quantity) });
                restoredCount++;
              }
            }
          } catch (error) {
            console.error(`Failed to restore inventory for product ${item.productId}:`, error);
            failedCount++;
          }
        }

        console.log(`[Cancel Order] Stock restored: ${restoredCount} items. Failed: ${failedCount} items.`);
      }

      // Send email notification based on status
      if (orderData.customerEmail) {
        try {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');

          if (status === 'shipped') {
            await emailNotifications.orderShipped({
              to: orderData.customerEmail,
              orderNumber: orderData.orderNumber,
              variables: {
                name: orderData.customerName || 'Customer',
              },
            });
          } else if (status === 'delivered') {
            await emailNotifications.orderDelivered({
              to: orderData.customerEmail,
              orderNumber: orderData.orderNumber,
              variables: {
                name: orderData.customerName || 'Customer',
              },
            });
          } else if (status === 'confirmed') {
            await emailNotifications.sendAutomatedEmail({
              to: orderData.customerEmail,
              templateId: 'order_confirmed',
              variables: {
                name: orderData.customerName || 'Customer',
                orderNumber: orderData.orderNumber,
                amount: orderData.total?.toFixed(2) || '0.00'
              }
            });
          }
        } catch (emailError) {
          console.error('Failed to send order status email:', emailError);
          // Don't fail if email fails
        }
      }

      // Send in-app notification to customer about status update
      if (orderData.customerId) {
        try {
          const pushNotificationService = (await import('./pushNotificationService')).default;
          const statusMessages: Record<OrderStatus, { title: string; body: string }> = {
            pending: { title: '📦 Order Pending', body: 'Your order is pending confirmation' },
            confirmed: { title: '✅ Order Confirmed', body: 'Your order has been confirmed' },
            processing: { title: '⚙️ Order Processing', body: 'Your order is being processed' },
            shipped: { title: '🚚 Order Shipped', body: 'Your order has been shipped' },
            delivered: { title: '🎉 Order Delivered', body: 'Your order has been delivered' },
            cancelled: { title: '❌ Order Cancelled', body: 'Your order has been cancelled' },
          };

          const message = statusMessages[status];
          await pushNotificationService.sendNotification({
            userId: orderData.customerId,
            title: `${message.title} - ${orderData.orderNumber}`,
            body: message.body,
            icon: '/icons/icon-192x192.png',
            url: `/store/${orderData.ownerId}/order/${orderId}`,
            tag: 'order_update',
            type: 'order',
            requireInteraction: false,
          });
        } catch (notificationError) {
          console.error('Failed to send status update notification:', notificationError);
          // Don't fail if notification fails
        }
      }

      // Send in-app notification to owner about status update (for important statuses)
      if (status === 'delivered' || status === 'cancelled') {
        try {
          const pushNotificationService = (await import('./pushNotificationService')).default;
          const ownerMessage = status === 'delivered' 
            ? `Order ${orderData.orderNumber} has been delivered to ${orderData.customerName}`
            : `Order ${orderData.orderNumber} has been cancelled`;

          await pushNotificationService.sendNotification({
            userId: orderData.ownerId,
            title: status === 'delivered' ? '🎉 Order Delivered' : '❌ Order Cancelled',
            body: ownerMessage,
            icon: '/icons/icon-192x192.png',
            url: `/business?tab=orders`,
            tag: 'order_status_update',
            type: 'order',
            requireInteraction: false,
          });
        } catch (notificationError) {
          console.error('Failed to send owner status notification:', notificationError);
        }
      }

      return true;
    } catch (error) {
      console.error('Error updating order status:', error);
      return false;
    }
  }

  /**
   * Update order fields (generic)
   */
  async updateOrder(orderId: string, updates: Partial<Order>): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        ...updates,
        updatedAt: Timestamp.now(),
      });
      return { success: true };
    } catch (error: any) {
      console.error('Error updating order:', error);
      return { success: false, error: error.message || 'Failed to update order' };
    }
  }

  /**
   * Get order by ID
   */
  async getOrder(orderId: string): Promise<Order | null> {
    try {
      const orderDoc = await getDoc(doc(db, 'orders', orderId));
      if (orderDoc.exists()) {
        return { id: orderDoc.id, ...orderDoc.data() } as Order;
      }
      return null;
    } catch (error) {
      console.error('Error getting order:', error);
      return null;
    }
  }

  /**
   * Delete order
   */
  async deleteOrder(orderId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'orders', orderId));
      return { success: true };
    } catch (error: any) {
      console.error('Error deleting order:', error);
      return { success: false, error: error.message || 'Failed to delete order' };
    }
  }
}

export default new OrderService();

