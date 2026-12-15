'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Search, 
  MapPin, 
  Phone, 
  Mail, 
  User, 
  ShoppingBag, 
  TrendingUp,
  Clock,
  ExternalLink,
  Loader2,
  ChevronRight,
  FileText
} from 'lucide-react';
import roleService from '@/services/roleService';
import { collection, query, where, getDocs } from 'firebase/firestore';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate?: string;
}

export default function CustomersTab() {
  const { user } = useUser();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      const userRole = await roleService.getUserRole(user.uid);
      const id = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
      setOwnerId(id);

      try {
        // We derive customers from orders for now to ensure data consistency
        const ordersRef = collection(db, 'orders');
        const q = query(ordersRef, where('ownerId', '==', id));
        const ordersSnap = await getDocs(q);
        
        const customerMap = new Map<string, Customer>();

        ordersSnap.forEach(doc => {
          const order = doc.data();
          const customerEmail = order.customerEmail || 'guest@example.com';
          
          if (!customerMap.has(customerEmail)) {
            customerMap.set(customerEmail, {
              id: customerEmail,
              name: order.customerName || 'Guest Customer',
              email: customerEmail,
              phone: order.customerPhone,
              address: typeof order.shippingAddress === 'string' ? order.shippingAddress : (order.shippingAddress?.address),
              orderCount: 0,
              totalSpent: 0,
              lastOrderDate: order.createdAt?.toDate?.()?.toISOString() || order.createdAt
            });
          }

          const c = customerMap.get(customerEmail)!;
          c.orderCount += 1;
          c.totalSpent += (order.total || 0);
          
          // Update last order date if newer
          const orderDate = order.createdAt?.toDate?.()?.toISOString() || order.createdAt;
          if (orderDate && (!c.lastOrderDate || orderDate > c.lastOrderDate)) {
            c.lastOrderDate = orderDate;
          }
        });

        setCustomers(Array.from(customerMap.values()));
      } catch (error) {
        console.error('Error loading customers:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600" />
            Customer Directory
          </h2>
          <p className="text-sm text-muted-foreground">Detailed overview of your client base and lifetime value</p>
        </div>
      </div>

      <Card className="border-0 shadow-lg">
        <CardHeader className="pb-3 border-b border-gray-50 dark:border-gray-800">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or email..." 
              className="pl-9" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-emerald-500" /></div>
          ) : filteredCustomers.length === 0 ? (
            <div className="text-center py-20">
              <User className="h-16 w-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No customers yet</h3>
              <p className="text-muted-foreground max-w-xs mx-auto">Customers will appear here automatically when they place orders in your store.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="mobile-records w-full text-left">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/40 text-[11px] uppercase tracking-wider font-bold text-muted-foreground border-b border-gray-100 dark:border-gray-800">
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">History</th>
                    <th className="px-6 py-4">Lifetime Value</th>
                    <th className="px-6 py-4">Last Active</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-900/20 transition-colors">
                      <td data-label="Customer" className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 font-bold">
                            {customer.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-sm">{customer.name}</p>
                            <p className="text-xs text-muted-foreground">{customer.email}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="History" className="px-6 py-4">
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          <ShoppingBag className="h-3 w-3 mr-1" />
                          {customer.orderCount} Orders
                        </Badge>
                      </td>
                      <td data-label="Lifetime value" className="px-6 py-4">
                        <p className="font-mono font-bold text-green-600">
                          ${customer.totalSpent.toFixed(2)}
                        </p>
                      </td>
                      <td data-label="Last active" className="px-6 py-4">
                        <div className="flex flex-col gap-0.5 text-xs">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {customer.lastOrderDate ? new Date(customer.lastOrderDate).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td data-label="Actions" className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                           <Button variant="outline" size="sm" className="h-8 gap-1.5 focus:ring-0 text-xs shadow-sm bg-white" asChild>
                             <a href={`/invoices/new?customer=${encodeURIComponent(customer.name)}&email=${encodeURIComponent(customer.email)}`}>
                               <FileText className="h-3 w-3 text-emerald-600" />
                               Invoice
                             </a>
                           </Button>
                           <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-gray-900 focus:ring-0" asChild>
                             <a href={`mailto:${customer.email}`}>
                               <Mail className="h-3.5 w-3.5" />
                               Email
                             </a>
                           </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
