import { collection, addDoc, Timestamp, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { db } from '@/firebase';

export interface ActivityEvent {
  id?: string;
  userId: string;
  type: 'order' | 'inventory' | 'purchase' | 'supplier' | 'crm';
  action: string;
  details: string;
  amount?: number;
  link?: string;
  createdAt: any;
}

class ActivityService {
  private collectionName = 'businessActivities';

  async logActivity(event: Omit<ActivityEvent, 'createdAt'>) {
    try {
      await addDoc(collection(db, this.collectionName), {
        ...event,
        createdAt: Timestamp.now()
      });
      return true;
    } catch (error) {
      console.error('Error logging activity:', error);
      return false;
    }
  }

  // Helper for common activities
  async logOrder(userId: string, orderId: string, amount: number, customerName: string) {
    return this.logActivity({
      userId,
      type: 'order',
      action: 'New Order Received',
      details: `Order #${orderId.slice(-6)} from ${customerName}`,
      amount,
      link: `/business?tab=orders`
    });
  }

  async logInventoryUpdate(userId: string, productName: string, change: string) {
    return this.logActivity({
      userId,
      type: 'inventory',
      action: 'Inventory Updated',
      details: `${productName}: ${change}`,
      link: `/inventory`
    });
  }

  async logPurchase(userId: string, productName: string, supplierName: string, amount: number) {
    return this.logActivity({
      userId,
      type: 'purchase',
      action: 'Purchase Order Received',
      details: `Restocked ${productName} from ${supplierName}`,
      amount,
      link: `/business?tab=purchases`
    });
  }
}

export const activityService = new ActivityService();
export default activityService;
