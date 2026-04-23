'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, TrendingUp, Clock, DollarSign, FileText, Package, Calendar, BarChart3, ArrowLeft } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';

interface UserInsight {
  userId: string;
  email: string;
  name?: string;
  role: string;
  createdAt: any;
  lastActive: any;
  totalInvoices: number;
  totalRevenue: number;
  totalClients: number;
  totalOrders: number;
  subscriptionPlan?: string;
  activityScore: number;
}

export default function UserInsightsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [insights, setInsights] = useState<UserInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'activity' | 'revenue' | 'invoices'>('activity');

  useEffect(() => {
    loadUserInsights();
  }, [sortBy]);

  const loadUserInsights = async () => {
    setLoading(true);
    try {
      // Fetch all users
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      
      const usersData = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Array<any>;

      // Fetch additional data for each user
      const insightsData: UserInsight[] = await Promise.all(
        usersData.map(async (userData: any) => {
          const userId = userData.id;
          
          // Fetch user's invoices
          const invoicesRef = collection(db, 'users', userId, 'invoices');
          const invoicesSnapshot = await getDocs(invoicesRef);
          const invoices = invoicesSnapshot.docs.map(d => d.data());
          
          // Fetch user's clients
          const clientsRef = collection(db, 'users', userId, 'clients');
          const clientsSnapshot = await getDocs(clientsRef);
          
          // Fetch user's orders (if owner)
          const ordersRef = collection(db, 'orders');
          const ordersSnapshot = await getDocs(ordersRef);
          const userOrders = ordersSnapshot.docs
            .map(d => d.data())
            .filter((o: any) => o.ownerId === userId);

          const totalRevenue = invoices
            .filter((inv: any) => inv.status === 'paid')
            .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

          const totalInvoices = invoices.length;
          const totalClients = clientsSnapshot.size;
          const totalOrders = userOrders.length;

          // Calculate activity score (0-100)
          const activityScore = Math.min(100, 
            (totalInvoices * 10) + 
            (totalClients * 5) + 
            (totalOrders * 8) +
            (totalRevenue > 0 ? 20 : 0)
          );

          return {
            userId,
            email: userData.email || 'No email',
            name: userData.name,
            role: userData.role || 'customer',
            createdAt: userData.createdAt,
            lastActive: userData.lastLoginAt || userData.createdAt,
            totalInvoices,
            totalRevenue,
            totalClients,
            totalOrders,
            subscriptionPlan: userData.subscriptionPlan || 'free',
            activityScore,
          };
        })
      );

      // Sort insights
      insightsData.sort((a, b) => {
        switch (sortBy) {
          case 'activity':
            return b.activityScore - a.activityScore;
          case 'revenue':
            return b.totalRevenue - a.totalRevenue;
          case 'invoices':
            return b.totalInvoices - a.totalInvoices;
          default:
            return 0;
        }
      });

      setInsights(insightsData);
    } catch (error) {
      console.error('Error loading user insights:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Admin Panel
      </Button>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8" />
            User Insights
          </h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            Comprehensive analytics and insights for all users
          </p>
        </div>
        <div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 border rounded-md"
          >
            <option value="activity">Sort by Activity</option>
            <option value="revenue">Sort by Revenue</option>
            <option value="invoices">Sort by Invoices</option>
          </select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${insights.reduce((sum, u) => sum + u.totalRevenue, 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Total Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {insights.reduce((sum, u) => sum + u.totalInvoices, 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Avg Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {insights.length > 0 
                ? Math.round(insights.reduce((sum, u) => sum + u.activityScore, 0) / insights.length)
                : 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User Insights List */}
      <Card>
        <CardHeader>
          <CardTitle>User Analytics</CardTitle>
          <CardDescription>
            Detailed insights for each user
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading insights...</div>
          ) : insights.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No user data available</div>
          ) : (
            <div className="space-y-3">
              {insights.map((insight) => (
                <div
                  key={insight.userId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{insight.name || insight.email}</div>
                        <div className="text-sm text-muted-foreground truncate">{insight.email}</div>
                      </div>
                      <Badge variant="outline">{insight.role}</Badge>
                      <Badge variant="secondary">{insight.subscriptionPlan}</Badge>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="text-sm font-medium">{insight.totalInvoices}</div>
                          <div className="text-xs text-muted-foreground">Invoices</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="text-sm font-medium">${insight.totalRevenue.toLocaleString()}</div>
                          <div className="text-xs text-muted-foreground">Revenue</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="text-sm font-medium">{insight.totalClients}</div>
                          <div className="text-xs text-muted-foreground">Clients</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="text-sm font-medium">{insight.activityScore}%</div>
                          <div className="text-xs text-muted-foreground">Activity</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

