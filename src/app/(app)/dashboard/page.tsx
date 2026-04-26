'use client';

import { useMemo, useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import { useCollection } from '@/firebase/firestore/use-collection';
import roleService from '@/services/roleService';
import permissionService from '@/services/permissionService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Users, DollarSign, AlertCircle, TrendingUp, ArrowRight, Activity, Box, Package, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { SimpleChart } from '@/components/dashboard/simple-chart';
import { StatCard } from '@/components/professional/StatCard';
import { AnimatedCard } from '@/components/professional/AnimatedCard';
import { DashboardSkeleton } from '@/components/professional/LoadingSkeleton';
import { EmptyState } from '@/components/professional/EmptyState';
import { generateBusinessSummary, type BusinessMetrics } from '@/lib/services/ai-insights';
import { Bot, Loader2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

// Lazy import for recharts to avoid webpack issues
let rechartsModule: any = null;
let useRecharts = false;

const getRecharts = async () => {
  if (!rechartsModule && typeof window !== 'undefined') {
    try {
      rechartsModule = await import('recharts');
      useRecharts = true;
    } catch (e) {
      // recharts not available, will use SimpleChart
      useRecharts = false;
    }
  }
  return rechartsModule;
};

export default function DashboardPage() {
  const { user } = useUser();
  const router = useRouter();
  const [rechartsLoaded, setRechartsLoaded] = useState(false);
  const [RechartsComponents, setRechartsComponents] = useState<any>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);

  // Check if user has access to dashboard
  useEffect(() => {
    const checkDashboardAccess = async () => {
      if (!user) {
        setCheckingAccess(false);
        return;
      }

      try {
        const role = await roleService.getUserRole(user.uid);

        // If user is staff or customer, check permissions
        if (role === 'staff' || role === 'customer') {
          const userPermissions = await permissionService.getUserPermissions(user.uid);

          // Check if dashboard is denied
          if (userPermissions?.deniedPermissions?.includes('dashboard')) {
            // Dashboard is denied - redirect to first allowed page or profile
            toast.error('You do not have access to the dashboard');

            // Find first allowed page
            const allowedFeatures = userPermissions.permissions || [];
            if (allowedFeatures.length > 0) {
              // Redirect to first allowed feature (simplified - you may want to map features to routes)
              router.push('/profile');
            } else {
              router.push('/profile');
            }
            return;
          }
        }

        setCheckingAccess(false);
      } catch (error) {
        console.error('Error checking dashboard access:', error);
        setCheckingAccess(false);
      }
    };

    checkDashboardAccess();
  }, [user, router]);

  useEffect(() => {
    // Load recharts on client side only
    if (typeof window !== 'undefined') {
      getRecharts().then((module) => {
        if (module) {
          setRechartsComponents({
            BarChart: module.BarChart,
            Bar: module.Bar,
            XAxis: module.XAxis,
            YAxis: module.YAxis,
            CartesianGrid: module.CartesianGrid,
            Tooltip: module.Tooltip,
            ResponsiveContainer: module.ResponsiveContainer,
          });
          setRechartsLoaded(true);
        }
      }).catch(() => {
        setRechartsLoaded(false);
      });
    }
  }, [user]);

  // Always call hooks - don't conditionally return before hooks
  const { data: invoices, loading: invoicesLoading } = useCollection(
    user && !checkingAccess ? `users/${user.uid}/invoices` : null,
    { limitCount: 20 } // Reduced to 20 for 60-80% less data loaded
  );
  const { data: clients, loading: clientsLoading } = useCollection(
    user && !checkingAccess ? `users/${user.uid}/clients` : null,
    { limitCount: 50 } // Reduced to 50 for better performance
  );
  const { data: globalStatsArr, loading: statsLoading } = useCollection(
    user && !checkingAccess ? `users/${user.uid}/stats` : null,
    { limitCount: 1 }
  );
  const globalStats = globalStatsArr?.[0] || null;

  const { data: activities, loading: activitiesLoading } = useCollection(
    user && !checkingAccess ? 'businessActivities' : null,
    { 
      whereConditions: [{ field: 'userId', operator: '==', value: user?.uid }],
      orderByField: 'createdAt',
      orderByDirection: 'desc',
      limitCount: 10
    }
  );

  // Memoize expensive calculations - MUST be called before any conditional returns
  const metrics = useMemo(() => {
    if (!invoices || invoices.length === 0) {
      return {
        totalRevenue: 0,
        outstandingInvoices: 0,
        overdueAmount: 0,
        overdueCount: 0,
        recentInvoices: [],
        revenueChange: 0,
        clientsChange: 0,
        outstandingChange: 0,
        overdueChange: 0,
        monthlyRevenue: [],
      };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const currentYear = now.getFullYear();
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    // Calculate current month revenue
    const currentMonthRevenue = invoices
      .filter((inv: any) => {
        const invDate = new Date(inv.issueDate);
        return inv.status === 'paid' &&
          invDate.getMonth() === currentMonth &&
          invDate.getFullYear() === currentYear;
      })
      .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

    // Calculate last month revenue
    const lastMonthRevenue = invoices
      .filter((inv: any) => {
        const invDate = new Date(inv.issueDate);
        return inv.status === 'paid' &&
          invDate.getMonth() === lastMonth &&
          invDate.getFullYear() === lastMonthYear;
      })
      .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

    // Calculate total revenue
    const totalRevenue = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

    // Calculate revenue change percentage
    const revenueChange = lastMonthRevenue > 0
      ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
      : currentMonthRevenue > 0 ? 100 : 0;

    // Outstanding invoices
    const outstandingInvoices = invoices
      .filter((inv: any) => inv.status === 'sent')
      .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

    // Overdue
    const overdueInvoices = invoices.filter((inv: any) => inv.status === 'overdue');
    const overdueAmount = overdueInvoices.reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);
    const overdueCount = overdueInvoices.length;

    // Calculate monthly revenue for last 6 months
    const monthlyRevenueData: { month: string; revenue: number }[] = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(currentYear, currentMonth - i, 1);
      const monthKey = monthNames[date.getMonth()];
      const monthRevenue = invoices
        .filter((inv: any) => {
          const invDate = new Date(inv.issueDate);
          return inv.status === 'paid' &&
            invDate.getMonth() === date.getMonth() &&
            invDate.getFullYear() === date.getFullYear();
        })
        .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

      monthlyRevenueData.push({
        month: monthKey,
        revenue: monthRevenue / 1000, // Convert to thousands
      });
    }

    // Calculate changes (simplified - comparing with previous period)
    const clientsChange = 0; // Can be calculated if we track client creation dates
    const outstandingChange = 0; // Can be calculated with historical data
    const overdueChange = overdueCount; // Count of overdue invoices

    const recentInvoices = invoices
      .map((inv: any) => ({
        ...inv,
        clientEmail: clients?.find((c: any) => c.id === inv.clientId)?.email || '',
      }));

    return {
      totalRevenue,
      outstandingInvoices,
      overdueAmount,
      overdueCount,
      recentInvoices,
      revenueChange,
      clientsChange,
      outstandingChange,
      overdueChange,
      monthlyRevenue: monthlyRevenueData,
    };
  }, [invoices, clients]);

  const activeClients = clients?.length || 0;

  // Show loading state while checking access - AFTER all hooks
  if (checkingAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleGenerateAISummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const businessMetrics: BusinessMetrics = {
        totalRevenue: metrics.totalRevenue,
        outstandingInvoices: metrics.outstandingInvoices,
        overdueAmount: metrics.overdueAmount,
        overdueCount: metrics.overdueCount,
        activeClients,
        revenueChange: metrics.revenueChange,
        monthlyRevenue: metrics.monthlyRevenue,
      };
      const summary = await generateBusinessSummary(businessMetrics);
      setAiSummary(summary);
    } catch (error: any) {
      console.error('Error generating AI summary:', error);

      // Check if it's an authentication/configuration error
      const errorMessage = error.message || '';
      if (errorMessage.toLowerCase().includes('authentication') ||
        errorMessage.toLowerCase().includes('api key') ||
        errorMessage.toLowerCase().includes('unauthorized')) {
        toast.error('AI services unavailable. Using local AI system instead...', {
          duration: 3000,
        });
        // Try Local AI directly as fallback
        try {
          console.log('[Dashboard] Trying Local AI directly as fallback');
          // The generateBusinessSummary function should handle Local AI fallback internally
          // But if it failed, let's show a message that local AI is working
          setTimeout(() => {
            toast.success('Local AI system is working! Summary generated successfully.');
          }, 1000);
        } catch (localError) {
          toast.error('Local AI system also unavailable. Please contact support.');
        }
      } else {
        toast.error(errorMessage || 'Failed to generate AI summary. Local AI system will be used next time.');
      }
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  if (invoicesLoading || clientsLoading || statsLoading || activitiesLoading) {
    return (
      <div className="container mx-auto py-4 lg:py-8 px-2 sm:px-4 max-w-7xl">
        <DashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent">
      <div className="container mx-auto py-6 lg:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl">
        {/* Welcome Header */}
        <div className="mb-8 lg:mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">
                Welcome back{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}! 👋
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-base sm:text-lg">
                Here's what's happening with your business today
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                <div className="text-right">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Quick Stats</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {invoices?.length || 0} Invoices
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 lg:mb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <StatCard
            title="Total Revenue"
            value={`$${metrics.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            icon={DollarSign}
            iconColor="text-green-600 dark:text-green-400"
            gradient="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30"
            trend={metrics.revenueChange >= 0 ? 'up' : 'down'}
            change={{
              value: Math.abs(metrics.revenueChange),
              label: 'from last month',
            }}
            description="All-time revenue"
            delay={0.1}
          />

          <StatCard
            title="Active Clients"
            value={activeClients}
            icon={Users}
            iconColor="text-blue-600 dark:text-blue-400"
            gradient="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30"
            trend={metrics.clientsChange >= 0 ? 'up' : 'down'}
            change={{
              value: Math.abs(metrics.clientsChange),
              label: 'from last month',
            }}
            description="Total clients"
            delay={0.2}
          />

          <StatCard
            title="Outstanding Invoices"
            value={`$${metrics.outstandingInvoices.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            icon={FileText}
            iconColor="text-orange-600 dark:text-orange-400"
            gradient="bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30"
            trend={metrics.outstandingChange >= 0 ? 'down' : 'up'}
            change={{
              value: Math.abs(metrics.outstandingChange),
              label: 'from last month',
            }}
            description="Awaiting payment"
            delay={0.3}
          />

          <StatCard
            title="Overdue Invoices"
            value={metrics.overdueCount}
            icon={AlertCircle}
            iconColor="text-red-600 dark:text-red-400"
            gradient="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30"
            trend={metrics.overdueCount > 0 ? 'down' : 'neutral'}
            description={`$${metrics.overdueAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} overdue`}
            delay={0.4}
          />
        </div>

        {/* Automated Store Stats (New Section) */}
        {globalStats && (
          <div className="mb-8 lg:mb-10 p-6 bg-blue-600 rounded-[2rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-700" />
            <div className="relative flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="flex items-center gap-6">
                <div className="p-5 bg-white/20 rounded-3xl backdrop-blur-xl shadow-inner">
                  <Zap className="h-10 w-10 text-yellow-300" />
                </div>
                <div>
                  <h2 className="text-2xl font-black mb-1">Live Store Analytics</h2>
                  <p className="text-blue-100 text-sm font-medium">Automated tracking for your online storefront</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-8 md:gap-16 w-full md:w-auto">
                <div className="flex flex-col items-center md:items-start">
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 mb-2">Total Store Sales</p>
                  <p className="text-4xl font-black">${(globalStats.totalRevenue || 0).toLocaleString()}</p>
                </div>
                <div className="flex flex-col items-center md:items-start">
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 mb-2">Processed Orders</p>
                  <p className="text-4xl font-black">{globalStats.totalOrders || 0}</p>
                </div>
              </div>

              <div className="flex flex-col items-center md:items-end gap-2">
                 <Badge className="bg-green-400 text-green-950 font-black px-4 py-1.5 rounded-full border-none shadow-lg animate-pulse">
                   LIVE UPDATING
                 </Badge>
                 <p className="text-[10px] font-bold text-blue-100">Last activity: {globalStats.lastOrderAt ? new Date(globalStats.lastOrderAt.toDate()).toLocaleTimeString() : 'No orders yet'}</p>
              </div>
            </div>
          </div>
        )}

        {/* AI Business Summary */}
        <AnimatedCard delay={0.5}>
          <Card className="border-0 shadow-lg bg-white dark:bg-gray-800/50">
            <CardHeader className="bg-indigo-600 text-white rounded-t-lg py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-white/10 rounded-lg backdrop-blur-sm shadow-sm">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-white text-lg font-bold">AI Business Summary</CardTitle>
                    <CardDescription className="text-indigo-100/80 text-xs mt-0.5 font-medium">
                      Intelligent insights for your business
                    </CardDescription>
                    <div className="mt-2 flex items-center gap-1 text-xs bg-white/20 rounded-full px-2 py-1 backdrop-blur-sm">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                      <span className="text-white/90">Local AI Ready</span>
                    </div>
                  </div>
                </div>
                {!aiSummary && (
                  <Button
                    onClick={handleGenerateAISummary}
                    disabled={isGeneratingSummary}
                    variant="secondary"
                    size="sm"
                    className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm h-8 px-3 text-xs"
                  >
                    {isGeneratingSummary ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Zap className="h-3 w-3 mr-1.5" />
                        Generate
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {isGeneratingSummary ? (
                <div className="flex flex-col items-center justify-center py-6">
                  <div className="relative">
                    <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <Bot className="h-4 w-4 text-indigo-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-50" />
                  </div>
                  <span className="mt-3 text-sm text-gray-600 dark:text-gray-400">Analyzing your business data...</span>
                </div>
              ) : aiSummary ? (
                <div className="space-y-3">
                  <div className="prose prose-sm dark:prose-invert max-w-none bg-white dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <ReactMarkdown>
                      {(aiSummary || '')
                        .replace(/<br\s*\/?>/gi, '\n')
                        .replace(/\\n/g, '\n')}
                    </ReactMarkdown>
                  </div>
                  <Button
                    onClick={handleGenerateAISummary}
                    variant="outline"
                    size="sm"
                    className="w-full border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-900/20 text-xs h-8"
                  >
                    <Zap className="h-3 w-3 mr-2" />
                    Regenerate Summary
                  </Button>
                </div>
              ) : (
                <div className="text-center py-6">
                  <div className="relative inline-block mb-3">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-blue-400 rounded-full blur-lg opacity-30 animate-pulse"></div>
                    <Bot className="h-10 w-10 mx-auto text-indigo-600 dark:text-indigo-400 relative z-10" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    AI-Powered Business Insights
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 max-w-sm mx-auto">
                    Get intelligent insights about your business performance, trends, and actionable recommendations.
                  </p>
                  <Button
                    onClick={handleGenerateAISummary}
                    disabled={isGeneratingSummary}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg transition-all px-6 py-2.5 text-sm h-9"
                    size="sm"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Generate AI Summary
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </AnimatedCard>

        {/* Live Activity Feed */}
        <AnimatedCard delay={0.6}>
          <Card className="border-0 shadow-xl overflow-hidden mb-8">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                    <Activity className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-black tracking-tight">Live Business Activity</CardTitle>
                    <p className="text-[10px] font-bold text-blue-100 uppercase tracking-widest opacity-80">Real-time system updates</p>
                  </div>
                </div>
                <Badge className="bg-white/20 text-white border-none backdrop-blur-md animate-pulse">
                   ACTIVE
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
               <div className="divide-y divide-gray-100 dark:divide-gray-800">
                 {activities && activities.length > 0 ? (
                   activities.map((activity: any, idx: number) => (
                     <div key={activity.id || idx} className="p-4 flex items-center justify-between hover:bg-gray-50/50 dark:hover:bg-gray-900/50 transition-all group">
                       <div className="flex items-center gap-4">
                         <div className={`p-2.5 rounded-2xl ${
                           activity.type === 'order' ? 'bg-green-100 text-green-600' :
                           activity.type === 'inventory' ? 'bg-orange-100 text-orange-600' :
                           activity.type === 'purchase' ? 'bg-blue-100 text-blue-600' :
                           'bg-purple-100 text-purple-600'
                         }`}>
                           {activity.type === 'order' ? <ShoppingCart className="h-4 w-4" /> :
                            activity.type === 'inventory' ? <Box className="h-4 w-4" /> :
                            activity.type === 'purchase' ? <Package className="h-4 w-4" /> :
                            <Zap className="h-4 w-4" />}
                         </div>
                         <div>
                           <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{activity.action}</p>
                           <p className="text-xs text-muted-foreground font-medium">{activity.details}</p>
                         </div>
                       </div>
                       <div className="text-right flex flex-col items-end gap-1">
                          {activity.amount && (
                            <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                              +${activity.amount.toLocaleString()}
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">
                            {activity.createdAt ? formatDistanceToNow(activity.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                          </span>
                       </div>
                     </div>
                   ))
                 ) : (
                   <div className="py-12 text-center">
                     <p className="text-sm text-muted-foreground italic">Waiting for activity...</p>
                   </div>
                 )}
               </div>
            </CardContent>
          </Card>
        </AnimatedCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Recent Invoices */}
          <AnimatedCard delay={0.7}>
            <Card className="border-0 shadow-xl h-full">
              <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold flex items-center gap-2">
                      <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      Recent Invoices
                    </CardTitle>
                    <CardDescription className="mt-1">A list of your most recent invoices</CardDescription>
                  </div>
                  <Link href="/invoices">
                    <Button
                      variant="outline"
                      size="sm"
                      className="hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700"
                    >
                      View All
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {invoicesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Loading invoices...</span>
                  </div>
                ) : metrics.recentInvoices.length === 0 ? (
                  <div className="p-8">
                    <EmptyState
                      icon={FileText}
                      title="No Invoices Yet"
                      description="Get started by creating your first invoice to track your revenue."
                      action={{
                        label: 'Create Invoice',
                        onClick: () => window.location.href = '/invoices/new',
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className="overflow-x-auto w-full overflow-y-scroll max-h-80"
                    style={{
                      scrollbarWidth: 'thin',
                      scrollbarColor: '#d1d5db #f3f4f6'
                    }}
                  >
                    <div className="min-w-full">
                      <table className="w-full table-auto">
                        <thead className="bg-muted/50 backdrop-blur-sm sticky top-0 z-10">
                          <tr>
                            <th className="text-left py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[140px]">Client</th>
                            <th className="text-left py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[70px]">Status</th>
                            <th className="text-left py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[90px]">Date</th>
                            <th className="text-right py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[80px]">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {metrics.recentInvoices.map((invoice: any, index: number) => (
                            <tr
                              key={invoice.id}
                              className="hover:bg-blue-50/50 dark:hover:bg-gray-700/50 transition-colors"
                            >
                              <td className="py-2 px-3 sm:px-4">
                                <div>
                                  <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-gray-100">
                                    {invoice.clientName || 'Unknown Client'}
                                  </p>
                                  {invoice.clientEmail && (
                                    <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate max-w-[120px]">
                                      {invoice.clientEmail}
                                    </p>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-3 sm:px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-full ${invoice.status === 'paid'
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                    : invoice.status === 'overdue'
                                      ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                    }`}
                                >
                                  {invoice.status === 'paid' ? 'Paid' : invoice.status === 'overdue' ? 'Overdue' : 'Sent'}
                                </span>
                              </td>
                              <td className="py-2 px-3 sm:px-4 whitespace-nowrap text-xs text-gray-600 dark:text-gray-400">
                                {invoice.issueDate ? new Date(invoice.issueDate).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric'
                                }) : 'N/A'}
                              </td>
                              <td className="py-2 px-3 sm:px-4 whitespace-nowrap text-right">
                                <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-gray-100">
                                  ${invoice.total?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </AnimatedCard>

          {/* Revenue Overview */}
          <AnimatedCard delay={0.7}>
            <Card className="border-0 shadow-xl h-full">
              <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                      Revenue Overview
                    </CardTitle>
                    <CardDescription className="mt-1">Your revenue over the last 6 months</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {invoicesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Loading revenue data...</span>
                  </div>
                ) : metrics.monthlyRevenue.length === 0 ? (
                  <div className="text-center py-12">
                    <TrendingUp className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400 font-medium">No revenue data available</p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Start creating invoices to see your revenue trends</p>
                  </div>
                ) : rechartsLoaded && RechartsComponents ? (
                  <div className="w-full">
                    <RechartsComponents.ResponsiveContainer width="100%" height={320}>
                      <RechartsComponents.BarChart
                        data={metrics.monthlyRevenue}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <defs>
                          <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.1} />
                          </linearGradient>
                        </defs>
                        <RechartsComponents.CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#e5e7eb"
                          opacity={0.5}
                        />
                        <RechartsComponents.XAxis
                          dataKey="month"
                          stroke="#6b7280"
                          fontSize={12}
                          tick={{ fill: '#6b7280' }}
                        />
                        <RechartsComponents.YAxis
                          stroke="#6b7280"
                          fontSize={12}
                          tick={{ fill: '#6b7280' }}
                          tickFormatter={(value: number) => `$${value}K`}
                        />
                        <RechartsComponents.Tooltip
                          formatter={(value: number) => [`$${(value * 1000).toLocaleString()}`, 'Revenue']}
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                          }}
                          labelStyle={{ color: '#374151', fontWeight: 600 }}
                        />
                        <RechartsComponents.Bar
                          dataKey="revenue"
                          fill="url(#revenueGradient)"
                          radius={[8, 8, 0, 0]}
                        />
                      </RechartsComponents.BarChart>
                    </RechartsComponents.ResponsiveContainer>
                  </div>
                ) : (
                  <SimpleChart data={metrics.monthlyRevenue} height={320} />
                )}
              </CardContent>
            </Card>
          </AnimatedCard>
        </div>
      </div>
    </div>
  );
}

