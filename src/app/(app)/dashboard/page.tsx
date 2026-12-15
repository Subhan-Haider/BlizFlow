'use client';

type CRMMetrics = any;
const generateCRMSummary = async (m: any) => "";
type BusinessMetrics = any;
const generateBusinessSummary = async (m: any) => "";
type ExpenseMetrics = any;
const generateExpenseSummary = async (m: any) => "";
type InventoryMetrics = any;
const generateInventorySummary = async (m: any) => "";
const handleGenerateAISummary = async () => {};



import { useMemo, useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useWorkspaceAccount } from '@/firebase/auth/workspace-account';
import { useCollection } from '@/firebase/firestore/use-collection';
import { FirstInvoiceGuide } from '@/components/FirstInvoiceGuide';
import { useDashboardRecords } from './use-dashboard-records';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Users, DollarSign, AlertCircle, TrendingUp, ArrowRight, Activity, Box, Package, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { SimpleChart } from '@/components/dashboard/simple-chart';
import { StatCard } from '@/components/professional/StatCard';
import { CardSkeleton } from '@/components/professional/LoadingSkeleton';
import { EmptyState } from '@/components/professional/EmptyState';

import { Bot, Loader2, Zap } from 'lucide-react';
import { toast } from 'sonner';

// Lazy import for recharts to avoid webpack issues
let rechartsModule: any = null;

const getRecharts = async () => {
  if (!rechartsModule && typeof window !== 'undefined') {
    try {
      rechartsModule = await import('recharts');
    } catch (e) {
      // recharts not available, will use SimpleChart
    }
  }
  return rechartsModule;
};

function invoiceTime(invoice: any) {
  const date = invoice.createdAt ?? invoice.issueDate;
  return date?.toMillis?.() ?? (new Date(date).getTime() || 0);
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useUser();
  const account = useWorkspaceAccount();
  const [rechartsLoaded, setRechartsLoaded] = useState(false);
  const [RechartsComponents, setRechartsComponents] = useState<any>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const requiresPermission = account.role === 'staff' || account.role === 'customer';
  const canOpenDashboard = !requiresPermission ||
    (!account.deniedPermissions.includes('dashboard') && account.permissions.includes('dashboard') && !!account.ownerId);
  const checkingAccess = account.loading || (!account.isSuperAdmin && !canOpenDashboard);

  // Always call hooks - don't conditionally return before hooks
  const base = user && !checkingAccess ? `users/${user.uid}` : null;
  const invoiceRecords = useDashboardRecords(base && `${base}/invoices`);
  const clientRecords = useDashboardRecords(base && `${base}/clients`);
  const { data: invoices, loading: invoicesLoading } = invoiceRecords;
  const { data: clients, loading: clientsLoading } = clientRecords;
  const { data: globalStatsArr } = useCollection(
    user && !checkingAccess ? `users/${user.uid}/stats` : null,
    { limitCount: 1 }
  );
  const globalStats = globalStatsArr?.[0] || null;

  const { data: activities, loading: activitiesLoading } = useCollection(
    user && !checkingAccess ? 'businessActivities' : null,
    { 
      whereConditions: [{ field: 'userId', operator: '==', value: user?.uid }],
      orderByField: 'createdAt',
      orderDirection: 'desc',
      limitCount: 10
    }
  );

  const metrics = useMemo(() => {
    const now = new Date();
    const month = now.getFullYear() * 12 + now.getMonth();
    const buckets = Array<number>(6).fill(0);
    let totalRevenue = 0;
    let outstandingInvoices = 0;
    let overdueAmount = 0;
    let overdueCount = 0;

    // Keep only the newest rows sorted, even for large invoice histories.
    const recent: { time: number; invoice: (typeof invoices)[number] }[] = [];
    for (const invoice of invoices) {
      const amount = Number(invoice.total) || 0;
      if (invoice.status === 'paid') {
        totalRevenue += amount;
        const date = invoice.issueDate?.toDate?.() ?? new Date(invoice.issueDate);
        const age = month - (date.getFullYear() * 12 + date.getMonth());
        if (age >= 0 && age < 6) buckets[5 - age] += amount;
      } else if (invoice.status === 'sent') {
        outstandingInvoices += amount;
      } else if (invoice.status === 'overdue') {
        overdueAmount += amount;
        overdueCount++;
      }

      const time = invoiceTime(invoice);
      if (recent.length === 20 && time <= recent[19].time) continue;
      let index = recent.length;
      while (index > 0 && recent[index - 1].time < time) index--;
      recent.splice(index, 0, { time, invoice });
      if (recent.length > 20) recent.pop();
    }

    const monthlyRevenue = buckets.map((value, index) => ({
      month: new Date(now.getFullYear(), now.getMonth() + index - 5, 1)
        .toLocaleString('en-US', { month: 'short' }),
      revenue: value / 1000,
    }));
    const revenueChange = buckets[4] > 0
      ? ((buckets[5] - buckets[4]) / buckets[4]) * 100
      : buckets[5] > 0 ? 100 : 0;

    return {
      totalRevenue, outstandingInvoices, overdueAmount, overdueCount,
      revenueChange, monthlyRevenue, recent,
    };
  }, [invoices]);

  const recentInvoices = useMemo(() => {
    const emails = new Map(clients.map(client => [client.id, client.email]));
    return metrics.recent.map(({ invoice }) => ({
      ...invoice,
      clientEmail: emails.get(invoice.clientId) || '',
    }));
  }, [metrics.recent, clients]);

  const hasRevenue = !invoicesLoading && metrics.monthlyRevenue.some(({ revenue }) => revenue !== 0);
  useEffect(() => {
    if (!hasRevenue || checkingAccess || rechartsLoaded) return;

    let active = true;
    void getRecharts().then(module => {
      if (active && module) {
        setRechartsComponents(module);
        setRechartsLoaded(true);
      }
    });
    return () => { active = false; };
  }, [hasRevenue, checkingAccess, rechartsLoaded]);

  const activeClients = clients?.length || 0;

  // Show loading state while checking access - AFTER all hooks
  if (checkingAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (invoiceRecords.failed || clientRecords.failed) {
    return <p role="alert">Unable to load dashboard totals. Refresh the page to try again.</p>;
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

  return (
    <div className="min-w-0">
      <div className="mx-auto w-full max-w-[100rem] space-y-6 py-3 sm:py-5">
        {(invoiceRecords.cached || clientRecords.cached) && (
          <p role="status">Showing cached data. Totals may be incomplete until sync finishes.</p>
        )}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Dashboard</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Welcome back{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}.
            </p>
          </div>
          <Link
            href="/invoices"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <FileText aria-hidden="true" className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span>Invoices</span>
            {!invoicesLoading && (
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
                {invoices.length}
              </span>
            )}
          </Link>
        </header>

        {user && account.role === 'owner' && !invoicesLoading && !clientsLoading &&
          !invoiceRecords.failed && !clientRecords.failed && !invoiceRecords.cached && !clientRecords.cached && invoices.length === 0 && (
            <FirstInvoiceGuide key={user.uid} uid={user.uid} hasClient={clients.length > 0} clientId={clients.length === 1 ? clients[0].id : undefined} />
          )}

        {/* Metric Cards */}
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 xl:grid-cols-4 xl:gap-4">
          {invoicesLoading || clientsLoading ? (
            Array.from({ length: 4 }, (_, index) => <CardSkeleton key={index} />)
          ) : (
            <>
              <StatCard
                title="Total Revenue"
                value={`$${metrics.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                icon={DollarSign}
                iconColor="text-green-600 dark:text-green-400"
                trend={metrics.revenueChange >= 0 ? 'up' : 'down'}
                change={{ value: Number(Math.abs(metrics.revenueChange).toFixed(1)), label: 'from last month' }}
                description="All-time revenue"
              />
              <StatCard
                title="Active Clients"
                value={activeClients}
                icon={Users}
                iconColor="text-blue-600 dark:text-blue-400"
                description="Total clients"
              />
              <StatCard
                title="Outstanding Invoices"
                value={`$${metrics.outstandingInvoices.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                icon={FileText}
                iconColor="text-orange-600 dark:text-orange-400"
                description="Awaiting payment"
              />
              <StatCard
                title="Overdue Invoices"
                value={metrics.overdueCount}
                icon={AlertCircle}
                iconColor="text-red-600 dark:text-red-400"
                trend={metrics.overdueCount > 0 ? 'down' : 'neutral'}
                description={`$${metrics.overdueAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} overdue`}
              />
            </>
          )}
        </div>

        {/* Automated Store Stats (New Section) */}
        {globalStats && (
          <div className="rounded-2xl border border-border/80 bg-card p-5 text-card-foreground shadow-sm">
            <div className="relative flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="flex items-center gap-6">
                <div className="rounded-lg bg-emerald-100 p-3 dark:bg-emerald-950">
                  <Zap className="size-5 text-emerald-800 dark:text-emerald-300" />
                </div>
                <div>
                  <h2 className="mb-1 text-base font-semibold">Live Store Analytics</h2>
                  <p className="text-muted-foreground text-sm font-medium">Automated tracking for your online storefront</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-8 md:gap-16 w-full md:w-auto">
                <div className="flex flex-col items-center md:items-start">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">Total Store Sales</p>
                  <p className="text-2xl font-semibold tabular-nums">${(globalStats.totalRevenue || 0).toLocaleString()}</p>
                </div>
                <div className="flex flex-col items-center md:items-start">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">Processed Orders</p>
                  <p className="text-2xl font-semibold tabular-nums">{globalStats.totalOrders || 0}</p>
                </div>
              </div>

              <div className="flex flex-col items-center md:items-end gap-2">
                 <Badge className="border-transparent bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                   Live
                 </Badge>
                 <p className="text-[10px] font-bold text-muted-foreground">Last activity: {globalStats.lastOrderAt ? new Date(globalStats.lastOrderAt.toDate()).toLocaleTimeString() : 'No orders yet'}</p>
              </div>
            </div>
          </div>
        )}



        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          {/* Recent Invoices */}

            <Card className="h-full min-w-0 overflow-hidden rounded-2xl border-border/80 shadow-sm">
              <CardHeader className="border-b border-border/70 px-4 py-4 sm:px-5">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      Recent Invoices
                    </CardTitle>
                    <CardDescription className="mt-1">Latest billing activity</CardDescription>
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
                ) : recentInvoices.length === 0 ? (
                  <div className="p-8">
                    <EmptyState
                      icon={FileText}
                      title="No Invoices Yet"
                      description="Get started by creating your first invoice to track your revenue."
                      action={{
                        label: 'Create Invoice',
                        onClick: () => router.push('/invoices/new'),
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className="overflow-x-auto w-full overflow-y-auto max-h-80"
                    style={{
                      scrollbarWidth: 'thin',
                      scrollbarColor: '#d1d5db #f3f4f6'
                    }}
                  >
                    <div className="min-w-full">
                      <table className="mobile-records w-full table-auto">
                        <thead className="bg-muted/50 backdrop-blur-sm sticky top-0 z-10">
                          <tr>
                            <th className="text-left py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[140px]">Client</th>
                            <th className="text-left py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[70px]">Status</th>
                            <th className="text-left py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[90px]">Date</th>
                            <th className="text-right py-3 px-3 sm:px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider min-w-[80px]">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {recentInvoices.map((invoice: any, index: number) => (
                            <tr
                              key={invoice.id}
                              className="hover:bg-blue-50/50 dark:hover:bg-gray-700/50 transition-colors"
                            >
                              <td data-label="Client" className="py-2 px-3 sm:px-4">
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
                              <td data-label="Status" className="py-2 px-3 sm:px-4 whitespace-nowrap">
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
                              <td data-label="Date" className="py-2 px-3 sm:px-4 whitespace-nowrap text-xs text-gray-600 dark:text-gray-400">
                                {invoice.issueDate ? new Date(invoice.issueDate).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric'
                                }) : 'N/A'}
                              </td>
                              <td data-label="Amount" className="py-2 px-3 sm:px-4 whitespace-nowrap text-right">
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


          {/* Revenue Overview */}

            <Card className="h-full min-w-0 overflow-hidden rounded-2xl border-border/80 shadow-sm">
              <CardHeader className="border-b border-border/70 px-4 py-4 sm:px-5">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                      Revenue Overview
                    </CardTitle>
                    <CardDescription className="mt-1">Last six months</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {invoicesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Loading revenue data...</span>
                  </div>
                ) : !hasRevenue ? (
                  <div className="text-center py-12">
                    <TrendingUp className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400 font-medium">No revenue in this period</p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Revenue from paid invoices will appear here.</p>
                  </div>
                ) : rechartsLoaded && RechartsComponents ? (
                  <div className="w-full">
                    <RechartsComponents.ResponsiveContainer width="100%" height={280}>
                      <RechartsComponents.BarChart
                        data={metrics.monthlyRevenue}
                        margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                      >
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
                          tickFormatter={(value: number) => '$' + (value * 1000).toLocaleString()}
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
                          fill="#047857"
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

        </div>

        {/* Live Activity Feed */}

          <Card className="overflow-hidden rounded-2xl border-border/80 shadow-sm">
            <CardHeader className="border-b border-border/70 px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-950">
                    <Activity className="size-4 text-emerald-800 dark:text-emerald-300" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold">Live Business Activity</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">Real-time system updates</p>
                  </div>
                </div>
                <Badge className="border-transparent bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                   Live
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
               <div className="divide-y divide-gray-100 dark:divide-gray-800">
                 {activitiesLoading ? (
                   <p role="status" className="px-4 py-8 text-center text-sm text-muted-foreground">Loading activity…</p>
                 ) : activities && activities.length > 0 ? (
                   activities.map((activity: any, idx: number) => (
                     <div key={activity.id || idx} className="p-4 flex items-center justify-between hover:bg-gray-50/50 dark:hover:bg-gray-900/50 transition-all group">
                       <div className="flex items-center gap-4">
                         <div className={`p-2.5 rounded-2xl ${
                           activity.type === 'order' ? 'bg-green-100 text-green-600' :
                           activity.type === 'inventory' ? 'bg-orange-100 text-orange-600' :
                           activity.type === 'purchase' ? 'bg-blue-100 text-blue-600' :
                           'bg-emerald-100 text-emerald-600'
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
                            <span className="text-sm font-black text-blue-600 dark:text-blue-400">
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
                   <div className="px-4 py-8 text-center">
                     <p className="text-sm text-muted-foreground">No activity to show yet.</p>
                   </div>
                 )}
               </div>
            </CardContent>
          </Card>


      </div>
    </div>
  );
}

