'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { DollarSign, TrendingUp, Users, Calendar, Download, Filter } from 'lucide-react';

export default function AdminRevenuePage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState({
    total: 0,
    monthly: 0,
    yearly: 0,
    subscriptions: 0,
    invoices: 0,
  });
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y' | 'all'>('30d');
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [topCustomers, setTopCustomers] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadRevenueData();
    }
  }, [user, timeRange]);

  const loadRevenueData = async () => {
    setLoading(true);
    try {
      // Get all subscriptions
      const subscriptionsRef = collection(db, 'subscriptions');
      const subscriptionsSnapshot = await getDocs(subscriptionsRef);
      
      let totalRevenue = 0;
      let monthlyRevenue = 0;
      let yearlyRevenue = 0;
      const subscriptions: any[] = [];

      subscriptionsSnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.status === 'active' || data.status === 'trial') {
          const price = data.price || 0;
          totalRevenue += price;
          
          if (data.billing === 'monthly') {
            monthlyRevenue += price;
          } else {
            yearlyRevenue += price;
          }
          
          subscriptions.push({ id: doc.id, ...data });
        }
      });

      // Get invoices revenue
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      let invoiceRevenue = 0;
      let invoiceCount = 0;

      for (const userDoc of usersSnapshot.docs) {
        const invoicesRef = collection(db, 'users', userDoc.id, 'invoices');
        const invoicesSnapshot = await getDocs(invoicesRef);
        
        invoicesSnapshot.forEach((invoiceDoc) => {
          const invoice = invoiceDoc.data();
          if (invoice.total) {
            invoiceRevenue += invoice.total;
            invoiceCount++;
          }
        });
      }

      setRevenue({
        total: totalRevenue + invoiceRevenue,
        monthly: monthlyRevenue,
        yearly: yearlyRevenue,
        subscriptions: subscriptions.length,
        invoices: invoiceCount,
      });

      setRevenueData(subscriptions);
    } catch (error: any) {
      console.error('Error loading revenue data:', error);
      toast.error('Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  };

  const exportRevenue = () => {
    const csv = [
      ['Date', 'Type', 'Amount', 'Customer', 'Plan'].join(','),
      ...revenueData.map(item => [
        item.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A',
        'Subscription',
        item.price || 0,
        item.userId || 'N/A',
        item.plan || 'N/A',
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('Revenue data exported');
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Revenue Dashboard</h1>
            <p className="text-gray-600 mt-1">Track your business revenue and subscriptions</p>
          </div>
          <div className="flex gap-2">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
              <option value="all">All time</option>
            </select>
            <Button onClick={exportRevenue} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Revenue Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${revenue.total.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${revenue.monthly.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">From monthly plans</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{revenue.subscriptions}</div>
              <p className="text-xs text-muted-foreground">Active & trial</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{revenue.invoices}</div>
              <p className="text-xs text-muted-foreground">All invoices</p>
            </CardContent>
          </Card>
        </div>

        {/* Revenue Chart Placeholder */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Revenue over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center text-gray-400">
              Chart visualization coming soon
            </div>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Subscriptions</CardTitle>
            <CardDescription>Latest subscription payments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revenueData.slice(0, 10).map((item) => (
                <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-semibold">{item.plan || 'N/A'}</p>
                    <p className="text-sm text-gray-500">
                      {item.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">${item.price || 0}</p>
                    <p className="text-sm text-gray-500">{item.billing || 'N/A'}</p>
                  </div>
                </div>
              ))}
              {revenueData.length === 0 && (
                <p className="text-center text-gray-500 py-8">No revenue data found</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

