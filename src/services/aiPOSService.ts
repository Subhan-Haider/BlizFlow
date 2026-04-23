// AI Service for POS - Product recommendations, sales insights, customer suggestions

import { collection, query, where, getDocs, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';


export interface ProductSuggestion {
  productId: string;
  productName: string;
  reason: string;
  confidence: number;
  price?: number;
}

export interface SalesInsight {
  type: 'trend' | 'prediction' | 'recommendation' | 'alert';
  title: string;
  message: string;
  confidence: number;
  action?: string;
}

export interface CustomerRecommendation {
  customerName?: string;
  customerEmail?: string;
  recommendedProducts: ProductSuggestion[];
  discountSuggestion?: number;
  reason: string;
}

class AIPOSService {
  /**
   * Get product recommendations based on current cart or customer
   */
  async getProductRecommendations(
    userId: string,
    currentCart?: Array<{ id: string; name: string; category?: string }>,
    customerEmail?: string
  ): Promise<ProductSuggestion[]> {
    try {
      const suggestions: ProductSuggestion[] = [];

      // Get historical transaction data
      const transactionsRef = collection(db, 'posTransactions');
      const transactionsQuery = query(
        transactionsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const transactionsSnap = await getDocs(transactionsQuery);
      
      const transactions = transactionsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      }));

      // Get products
      const productsRef = collection(db, 'posProducts');
      const productsQuery = query(
        productsRef,
        where('userId', '==', userId)
      );
      const productsSnap = await getDocs(productsQuery);
      const allProducts = productsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Analyze frequently bought together
      if (currentCart && currentCart.length > 0) {
        const cartCategories = currentCart
          .map(item => item.category)
          .filter(Boolean) as string[];
        
        const cartProductIds = currentCart.map(item => item.id);

        // Find products frequently bought with current cart items
        const frequentlyBoughtTogether: Record<string, number> = {};
        
        transactions.forEach((transaction: any) => {
          const transactionItems = transaction.items || [];
          const transactionProductIds = transactionItems.map((item: any) => item.id);
          
          // Check if transaction contains any cart items
          const hasCartItem = cartProductIds.some(id => transactionProductIds.includes(id));
          
          if (hasCartItem) {
            transactionItems.forEach((item: any) => {
              if (!cartProductIds.includes(item.id)) {
                frequentlyBoughtTogether[item.id] = (frequentlyBoughtTogether[item.id] || 0) + 1;
              }
            });
          }
        });

        // Convert to suggestions
        Object.entries(frequentlyBoughtTogether)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 5)
          .forEach(([productId, count]) => {
            const product = allProducts.find((p: any) => p.id === productId) as any;
            if (product) {
              suggestions.push({
                productId: product.id,
                productName: product.name,
                reason: `Frequently bought together (${count} times)`,
                confidence: Math.min(0.9, count / 10),
                price: product.price,
              });
            }
          });
      }

      // Get popular products
      const productSales: Record<string, number> = {};
      transactions.forEach((transaction: any) => {
        (transaction.items || []).forEach((item: any) => {
          productSales[item.id] = (productSales[item.id] || 0) + (item.quantity || 1);
        });
      });

      // Add top-selling products
      Object.entries(productSales)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .forEach(([productId, sales]) => {
          if (!suggestions.find(s => s.productId === productId)) {
            const product = allProducts.find((p: any) => p.id === productId) as any;
            if (product) {
              suggestions.push({
                productId: product.id,
                productName: product.name,
                reason: `Top seller (${sales} units sold)`,
                confidence: Math.min(0.85, sales / 20),
                price: product.price,
              });
            }
          }
        });

      // Local AI recommendations removed to focus on OpenRouter
      return suggestions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
    } catch (error) {
      console.error('Error getting product recommendations:', error);
      return [];
    }
  }

  /**
   * Get sales insights and predictions
   */
  async getSalesInsights(userId: string): Promise<SalesInsight[]> {
    try {
      const insights: SalesInsight[] = [];

      // Get recent transactions
      const transactionsRef = collection(db, 'posTransactions');
      const transactionsQuery = query(
        transactionsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const transactionsSnap = await getDocs(transactionsQuery);
      
      const transactions = transactionsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      }));

      if (transactions.length === 0) {
        return insights;
      }

      // Calculate daily sales
      const dailySales: Record<string, number> = {};
      transactions.forEach((transaction: any) => {
        const date = new Date(transaction.createdAt).toDateString();
        dailySales[date] = (dailySales[date] || 0) + (transaction.total || 0);
      });

      const salesValues = Object.values(dailySales);
      const avgDailySales = salesValues.reduce((a, b) => a + b, 0) / salesValues.length;
      const todaySales = dailySales[new Date().toDateString()] || 0;

      // Sales trend insight
      if (todaySales > avgDailySales * 1.2) {
        insights.push({
          type: 'trend',
          title: 'Strong Sales Today',
          message: `Today's sales ($${todaySales.toFixed(2)}) are ${((todaySales / avgDailySales - 1) * 100).toFixed(0)}% above average`,
          confidence: 0.9,
        });
      } else if (todaySales < avgDailySales * 0.8) {
        insights.push({
          type: 'alert',
          title: 'Below Average Sales',
          message: `Today's sales ($${todaySales.toFixed(2)}) are ${((1 - todaySales / avgDailySales) * 100).toFixed(0)}% below average. Consider promotions.`,
          confidence: 0.85,
          action: 'View Promotions',
        });
      }

      // Peak hours analysis
      const hourSales: Record<number, number> = {};
      transactions.forEach((transaction: any) => {
        const hour = new Date(transaction.createdAt).getHours();
        hourSales[hour] = (hourSales[hour] || 0) + (transaction.total || 0);
      });

      const peakHour = Object.entries(hourSales)
        .sort(([, a], [, b]) => b - a)[0];

      if (peakHour) {
        insights.push({
          type: 'recommendation',
          title: 'Peak Sales Hour',
          message: `Peak sales occur at ${peakHour[0]}:00 with average sales of $${(peakHour[1] / (transactions.length / 24)).toFixed(2)}`,
          confidence: 0.8,
        });
      }

      // Low stock alerts
      const productsRef = collection(db, 'posProducts');
      const productsQuery = query(
        productsRef,
        where('userId', '==', userId)
      );
      const productsSnap = await getDocs(productsQuery);
      
      const lowStockProducts = productsSnap.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter((p: any) => p.stock !== undefined && p.stock < 10);

      if (lowStockProducts.length > 0) {
        insights.push({
          type: 'alert',
          title: 'Low Stock Alert',
          message: `${lowStockProducts.length} product(s) are running low on stock`,
          confidence: 0.95,
          action: 'View Products',
        });
      }

      return insights;
    } catch (error) {
      console.error('Error getting sales insights:', error);
      return [];
    }
  }

  /**
   * Get customer-specific recommendations
   */
  async getCustomerRecommendations(
    userId: string,
    customerEmail?: string,
    customerName?: string
  ): Promise<CustomerRecommendation | null> {
    try {
      if (!customerEmail && !customerName) {
        return null;
      }

      // Find customer's previous transactions
      const transactionsRef = collection(db, 'posTransactions');
      let transactionsQuery = query(
        transactionsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(20)
      );

      const transactionsSnap = await getDocs(transactionsQuery);
      const allTransactions = transactionsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      }));

      const customerTransactions = allTransactions.filter((t: any) => 
        (customerEmail && t.customerEmail === customerEmail) ||
        (customerName && t.customerName === customerName)
      );

      if (customerTransactions.length === 0) {
        return null;
      }

      // Analyze customer's purchase history
      const purchasedProducts: Record<string, number> = {};
      customerTransactions.forEach((transaction: any) => {
        (transaction.items || []).forEach((item: any) => {
          purchasedProducts[item.id] = (purchasedProducts[item.id] || 0) + (item.quantity || 1);
        });
      });

      // Get all products
      const productsRef = collection(db, 'posProducts');
      const productsQuery = query(
        productsRef,
        where('userId', '==', userId)
      );
      const productsSnap = await getDocs(productsQuery);
      const allProducts = productsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Find similar customers and their purchases
      const similarCustomers: Record<string, number> = {};
      allTransactions.forEach((transaction: any) => {
        if (transaction.customerEmail !== customerEmail && transaction.customerName !== customerName) {
          const transactionItems = (transaction.items || []).map((item: any) => item.id);
          const customerItems = Object.keys(purchasedProducts);
          
          // Calculate similarity (products in common)
          const commonProducts = transactionItems.filter((id: string) => customerItems.includes(id));
          if (commonProducts.length > 0) {
            const customerId = transaction.customerEmail || transaction.customerName;
            if (customerId) {
              similarCustomers[customerId] = (similarCustomers[customerId] || 0) + commonProducts.length;
            }
          }
        }
      });

      // Get recommended products from similar customers
      const recommendedProducts: ProductSuggestion[] = [];

      // Suggest products customer hasn't bought but similar customers have
      allTransactions.forEach((transaction: any) => {
        const transactionCustomerId = transaction.customerEmail || transaction.customerName;
        if (similarCustomers[transactionCustomerId || ''] > 0) {
          (transaction.items || []).forEach((item: any) => {
            if (!purchasedProducts[item.id]) {
              const product = allProducts.find((p: any) => p.id === item.id) as any;
              if (product) {
                const existing = recommendedProducts.find(r => r.productId === item.id);
                if (existing) {
                  existing.confidence += 0.1;
                } else {
                  recommendedProducts.push({
                    productId: product.id,
                    productName: product.name,
                    reason: 'Customers like you also bought this',
                    confidence: Math.min(0.8, similarCustomers[transactionCustomerId || ''] / 5),
                    price: product.price,
                  });
                }
              }
            }
          });
        }
      });

      // Suggest discount if customer is valuable
      let discountSuggestion: number | undefined;
      const avgTransactionValue = customerTransactions.reduce((sum: number, t: any) => sum + (t.total || 0), 0) / customerTransactions.length;
      if (customerTransactions.length >= 5 && avgTransactionValue > 50) {
        discountSuggestion = 10; // 10% discount for loyal customers
      }

      return {
        customerName: customerName || customerEmail,
        customerEmail,
        recommendedProducts: recommendedProducts
          .sort((a, b) => b.confidence - a.confidence)
          .slice(0, 5),
        discountSuggestion,
        reason: `Based on ${customerTransactions.length} previous purchase(s)`,
      };
    } catch (error) {
      console.error('Error getting customer recommendations:', error);
      return null;
    }
  }

  /**
   * Predict optimal pricing for a product
   */
  async predictOptimalPrice(
    userId: string,
    productId: string,
    currentPrice: number
  ): Promise<{ suggestedPrice: number; reason: string; confidence: number } | null> {
    try {
      // Get product sales history
      const transactionsRef = collection(db, 'posTransactions');
      const transactionsQuery = query(
        transactionsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const transactionsSnap = await getDocs(transactionsQuery);
      
      const transactions = transactionsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      }));

      const productTransactions = transactions.filter((t: any) =>
        (t.items || []).some((item: any) => item.id === productId)
      );

      if (productTransactions.length < 5) {
        return null; // Not enough data
      }

      // Analyze price elasticity
      const salesAtCurrentPrice = productTransactions.filter((t: any) => {
        const item = (t.items || []).find((item: any) => item.id === productId);
        return item && Math.abs(item.price - currentPrice) < 0.01;
      }).length;

      // Simple price optimization (can be enhanced with ML)
      const avgQuantity = productTransactions.reduce((sum: number, t: any) => {
        const item = (t.items || []).find((item: any) => item.id === productId);
        return sum + (item?.quantity || 0);
      }, 0) / productTransactions.length;

      // If sales are low, suggest a small discount
      if (salesAtCurrentPrice < productTransactions.length * 0.3) {
        const suggestedPrice = currentPrice * 0.95; // 5% discount
        return {
          suggestedPrice,
          reason: `Low sales at current price. A 5% discount may increase sales by ~15%`,
          confidence: 0.7,
        };
      }

      return null;
    } catch (error) {
      console.error('Error predicting optimal price:', error);
      return null;
    }
  }
}

export default new AIPOSService();

