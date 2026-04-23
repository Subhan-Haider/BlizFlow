'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { BarChart3, ArrowLeft, Users, DollarSign, TrendingUp, FileText, Calendar } from 'lucide-react';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

export default function AdminAnalyticsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    totalUsers: 0,
    totalInvoices: 0,
    totalRevenue: 0,
    activeSubscriptions: 0,
    newUsersThisMonth: 0,
    revenueThisMonth: 0,
    usersByRole: {
      admin: 0,
      staff: 0,
      customer: 0,
    },
    monthlySignups: [] as { month: string; count: number }[],
    monthlyRevenue: [] as { month: string; revenue: number }[],
  });
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadAnalytics();
    }
  }, [isSuperAdmin, timeRange]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    setIsSuperAdmin(isSuper);

    if (!isSuper) {
      router.push('/dashboard');
    } else {
      setLoading(false);
    }
  };

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      // Get all users
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      const allUsers = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Calculate date range
      const now = new Date();
      let startDate: Date;
      switch (timeRange) {
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case '90d':
          startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(0);
      }

      // Count users by role
      const usersByRole = {
        admin: 0,
        staff: 0,
        customer: 0,
      };

      allUsers.forEach((user: any) => {
        if (user.isSuperAdmin || user.role === 'super_admin' || user.role === 'admin') {
          usersByRole.admin++;
        } else if (user.role === 'staff') {
          usersByRole.staff++;
        } else {
          usersByRole.customer++;
        }
      });

      // Count new users this month
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const newUsersThisMonth = allUsers.filter((user: any) => {
        if (!user.createdAt) return false;
        const createdAt = user.createdAt.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
        return createdAt >= thisMonthStart;
      }).length;

      // Get all invoices and calculate revenue
      let totalInvoices = 0;
      let totalRevenue = 0;
      let revenueThisMonth = 0;

      // Get invoices from all users
      for (const userDoc of usersSnapshot.docs) {
        try {
          const invoicesRef = collection(db, 'users', userDoc.id, 'invoices');
          const invoicesSnapshot = await getDocs(invoicesRef);
          
          invoicesSnapshot.forEach((invoiceDoc) => {
            const invoice = invoiceDoc.data();
            totalInvoices++;
            
            if (invoice.status === 'paid' && invoice.total) {
              totalRevenue += invoice.total || 0;
              
              // Check if invoice is from this month
              if (invoice.issueDate) {
                const issueDate = invoice.issueDate.toDate ? invoice.issueDate.toDate() : new Date(invoice.issueDate);
                if (issueDate >= thisMonthStart) {
                  revenueThisMonth += invoice.total || 0;
                }
              }
            }
          });
        } catch (error) {
          // User might not have invoices collection
          console.log(`No invoices for user ${userDoc.id}`);
        }
      }

      // Get active subscriptions
      let activeSubscriptions = 0;
      for (const userDoc of usersSnapshot.docs) {
        try {
          const subscriptionsRef = collection(db, 'users', userDoc.id, 'subscriptions');
          const subscriptionsQuery = query(subscriptionsRef, where('status', 'in', ['active', 'trial']));
          const subscriptionsSnapshot = await getDocs(subscriptionsQuery);
          activeSubscriptions += subscriptionsSnapshot.size;
        } catch (error) {
          // User might not have subscriptions collection
        }
      }

      // Calculate monthly signups (last 6 months)
      const monthlySignups: { month: string; count: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const monthName = monthDate.toLocaleString('default', { month: 'short', year: 'numeric' });
        
        const count = allUsers.filter((user: any) => {
          if (!user.createdAt) return false;
          const createdAt = user.createdAt.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
          return createdAt >= monthDate && createdAt <= monthEnd;
        }).length;

        monthlySignups.push({ month: monthName, count });
      }

      // Calculate monthly revenue (last 6 months)
      const monthlyRevenue: { month: string; revenue: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const monthName = monthDate.toLocaleString('default', { month: 'short', year: 'numeric' });
        
        let monthRevenue = 0;
        for (const userDoc of usersSnapshot.docs) {
          try {
            const invoicesRef = collection(db, 'users', userDoc.id, 'invoices');
            const invoicesSnapshot = await getDocs(invoicesRef);
            
            invoicesSnapshot.forEach((invoiceDoc) => {
              const invoice = invoiceDoc.data();
              if (invoice.status === 'paid' && invoice.total && invoice.issueDate) {
                const issueDate = invoice.issueDate.toDate ? invoice.issueDate.toDate() : new Date(invoice.issueDate);
                if (issueDate >= monthDate && issueDate <= monthEnd) {
                  monthRevenue += invoice.total || 0;
                }
              }
            });
          } catch (error) {
            // Skip if error
          }
        }

        monthlyRevenue.push({ month: monthName, revenue: monthRevenue });
      }

      setAnalytics({
        totalUsers: allUsers.length,
        totalInvoices,
        totalRevenue,
        activeSubscriptions,
        newUsersThisMonth,
        revenueThisMonth,
        usersByRole,
        monthlySignups,
        monthlyRevenue,
      });
    } catch (error: any) {
      console.error('Error loading analytics:', error);
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading Analytics...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  const maxSignups = Math.max(...analytics.monthlySignups.map(m => m.count), 1);
  const maxRevenue = Math.max(...analytics.monthlyRevenue.map(m => m.revenue), 1);

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <BarChart3 className="h-8 w-8" />
                System Analytics
              </h1>
              <p className="text-gray-600 mt-2">View comprehensive system statistics and trends</p>
            </div>
            <div className="flex gap-2">
              {(['7d', '30d', '90d', 'all'] as const).map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                >
                  {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : range === '90d' ? '90 Days' : 'All Time'}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.totalUsers}</div>
              <p className="text-sm text-gray-500 mt-1">
                +{analytics.newUsersThisMonth} this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Total Invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.totalInvoices}</div>
              <p className="text-sm text-gray-500 mt-1">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Total Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">${analytics.totalRevenue.toFixed(2)}</div>
              <p className="text-sm text-gray-500 mt-1">
                ${analytics.revenueThisMonth.toFixed(2)} this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Active Subscriptions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.activeSubscriptions}</div>
              <p className="text-sm text-gray-500 mt-1">Active & trial</p>
            </CardContent>
          </Card>
        </div>

        {/* Users by Role */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Users by Role</CardTitle>
            <CardDescription>Distribution of users across different roles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{analytics.usersByRole.admin}</div>
                <div className="text-sm text-gray-600 mt-1">Admins</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{analytics.usersByRole.staff}</div>
                <div className="text-sm text-gray-600 mt-1">Staff</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-600">{analytics.usersByRole.customer}</div>
                <div className="text-sm text-gray-600 mt-1">Customers</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Signups Chart */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Monthly User Signups
            </CardTitle>
            <CardDescription>New user registrations over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.monthlySignups.map((item, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="w-24 text-sm text-gray-600">{item.month}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-8 bg-blue-600 rounded flex items-center justify-end pr-2"
                        style={{ width: `${(item.count / maxSignups) * 100}%`, minWidth: item.count > 0 ? '40px' : '0' }}
                      >
                        {item.count > 0 && (
                          <span className="text-white text-xs font-semibold">{item.count}</span>
                        )}
                      </div>
                      <span className="text-sm font-semibold">{item.count}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Monthly Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Monthly Revenue
            </CardTitle>
            <CardDescription>Revenue from paid invoices over the last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.monthlyRevenue.map((item, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="w-24 text-sm text-gray-600">{item.month}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-8 bg-green-600 rounded flex items-center justify-end pr-2"
                        style={{ width: `${(item.revenue / maxRevenue) * 100}%`, minWidth: item.revenue > 0 ? '60px' : '0' }}
                      >
                        {item.revenue > 0 && (
                          <span className="text-white text-xs font-semibold">
                            ${item.revenue.toFixed(0)}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-semibold">${item.revenue.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

