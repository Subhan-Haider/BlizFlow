'use client';

import { useMemo, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BarChart3, DollarSign, TrendingUp, FileText, Bot, Loader2, Zap, RefreshCw } from 'lucide-react';
import { FeatureLock } from '@/components/FeatureLock';
import { generateReportSummary, type ReportData } from '@/lib/services/ai-insights';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

export default function ReportsPage() {
  return (
    <FeatureLock feature="reports" featureName="Reports & Analytics">
      <ReportsContent />
    </FeatureLock>
  );
}

function ReportsContent() {
  const { user } = useUser();
  const { data: invoices, loading: invoicesLoading } = useCollection(
    user ? `users/${user.uid}/invoices` : null,
    { limitCount: 50 } // Reduced for 60-80% less data
  );
  const { data: expenses, loading: expensesLoading } = useCollection(
    user ? `users/${user.uid}/expenses` : null,
    { limitCount: 50 } // Reduced for 60-80% less data
  );
  const { data: clients } = useCollection(
    user ? `users/${user.uid}/clients` : null,
    { limitCount: 50 } // Reduced for better performance
  );

  const [aiReportSummary, setAiReportSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Memoize expensive calculations
  const reportData = useMemo(() => {
    if (!invoices || !expenses) {
      return {
        revenueByMonth: {},
        expensesByCategory: {},
        totalRevenue: 0,
        totalExpenses: 0,
        profit: 0,
        topClientsList: [],
      };
    }

    const revenueByMonth = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((acc: any, inv: any) => {
        const month = new Date(inv.issueDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        acc[month] = (acc[month] || 0) + (inv.total || 0);
        return acc;
      }, {});

    const expensesByCategory = expenses.reduce((acc: any, exp: any) => {
      acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
      return acc;
    }, {});

    const totalRevenue = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

    const totalExpenses = expenses.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0);
    const profit = totalRevenue - totalExpenses;

    const topClients = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((acc: any, inv: any) => {
        const clientName = inv.clientName || 'Unknown';
        acc[clientName] = (acc[clientName] || 0) + (inv.total || 0);
        return acc;
      }, {});

    const topClientsList = Object.entries(topClients)
      .map(([name, revenue]) => ({ name, revenue: revenue as number }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      revenueByMonth,
      expensesByCategory,
      totalRevenue,
      totalExpenses,
      profit,
      topClientsList,
    };
  }, [invoices, expenses]);

  const handleGenerateReportSummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const summary = await generateReportSummary(
        reportData,
        invoices?.length || 0,
        clients?.length || 0
      );
      setAiReportSummary(summary);
    } catch (error: any) {
      console.error('Error generating report summary:', error);
      toast.error(error.message || 'Failed to generate report summary. Please check your AI API configuration.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20">
      <div className="container mx-auto py-6 lg:py-8 px-4 sm:px-6 max-w-7xl">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Reports & Analytics
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">View detailed reports and analytics</p>
            </div>
            {!aiReportSummary && (
              <Button
                onClick={handleGenerateReportSummary}
                disabled={isGeneratingSummary}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all"
              >
                {isGeneratingSummary ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    AI Summary
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

      {/* AI Report Summary */}
      {aiReportSummary && (
        <Card className="mb-6 border-purple-200 dark:border-purple-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <CardTitle>AI Report Summary</CardTitle>
              </div>
              <Button
                onClick={handleGenerateReportSummary}
                disabled={isGeneratingSummary}
                variant="outline"
                size="sm"
              >
                {isGeneratingSummary ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Regenerating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Regenerate
                  </>
                )}
              </Button>
            </div>
            <CardDescription>
              AI-powered analysis of your financial reports and key takeaways
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isGeneratingSummary ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                <span className="ml-2 text-muted-foreground">Analyzing your reports...</span>
              </div>
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>
                  {(aiReportSummary || '')
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/\\n/g, '\n')}
                </ReactMarkdown>
              </div>
            )}
          </CardContent>
        </Card>
      )}

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all border-l-4 border-l-green-500 dark:border-l-green-400">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Revenue</CardTitle>
              <div className="p-2 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-900/20 rounded-lg">
                <DollarSign className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">${reportData.totalRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">All time</p>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all border-l-4 border-l-red-500 dark:border-l-red-400">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Expenses</CardTitle>
              <div className="p-2 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-900/20 rounded-lg">
                <TrendingUp className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">${reportData.totalExpenses.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">All time</p>
            </CardContent>
          </Card>
          <Card className={`bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all border-l-4 ${
            reportData.profit >= 0 
              ? 'border-l-green-500 dark:border-l-green-400' 
              : 'border-l-red-500 dark:border-l-red-400'
          }`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Net Profit</CardTitle>
              <div className={`p-2 rounded-lg ${
                reportData.profit >= 0
                  ? 'bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-900/20'
                  : 'bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-900/20'
              }`}>
                <BarChart3 className={`h-4 w-4 ${
                  reportData.profit >= 0
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl sm:text-3xl font-bold ${
                reportData.profit >= 0
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent'
                  : 'bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent'
              }`}>
                ${reportData.profit.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Revenue - Expenses</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Revenue by Month */}
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                <div className="p-2 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-900/20 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                Revenue by Month
              </CardTitle>
              <CardDescription>Monthly revenue breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {Object.keys(reportData.revenueByMonth).length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No revenue data available</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(reportData.revenueByMonth)
                    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
                    .map(([month, revenue]) => (
                      <div key={month}>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{month}</span>
                          <span className="text-sm font-semibold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">${(revenue as number).toFixed(2)}</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-600 to-purple-600 h-2.5 rounded-full transition-all duration-500"
                            style={{
                              width: `${reportData.totalRevenue > 0 ? ((revenue as number) / reportData.totalRevenue) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Expenses by Category */}
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                <div className="p-2 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/30 dark:to-orange-900/20 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
                Expenses by Category
              </CardTitle>
              <CardDescription>Category-wise expense breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {Object.keys(reportData.expensesByCategory).length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No expense data available</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(reportData.expensesByCategory)
                    .sort(([, a], [, b]) => (b as number) - (a as number))
                    .map(([category, amount]) => (
                      <div key={category}>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{category}</span>
                          <span className="text-sm font-semibold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">${(amount as number).toFixed(2)}</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-orange-600 to-red-600 h-2.5 rounded-full transition-all duration-500"
                            style={{
                              width: `${reportData.totalExpenses > 0 ? ((amount as number) / reportData.totalExpenses) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Clients */}
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                <div className="p-2 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-900/20 rounded-lg">
                  <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                Top Clients
              </CardTitle>
              <CardDescription>Clients by revenue</CardDescription>
            </CardHeader>
            <CardContent>
              {reportData.topClientsList.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No client data available</p>
              ) : (
                <div className="space-y-3">
                  {reportData.topClientsList.map((client, index) => (
                    <div key={client.name} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">#{index + 1}</span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{client.name}</span>
                      </div>
                      <span className="font-semibold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">${client.revenue.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary Stats */}
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all">
            <CardHeader>
              <CardTitle className="text-gray-900 dark:text-gray-100">Summary Statistics</CardTitle>
              <CardDescription>Key business metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <span className="text-sm text-muted-foreground">Total Invoices</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{invoices?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <span className="text-sm text-muted-foreground">Paid Invoices</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">
                    {invoices?.filter((inv: any) => inv.status === 'paid').length || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <span className="text-sm text-muted-foreground">Total Clients</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{clients?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <span className="text-sm text-muted-foreground">Total Expenses</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{expenses?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <span className="text-sm text-muted-foreground">Profit Margin</span>
                  <span className={`font-semibold ${
                    reportData.totalRevenue > 0 
                      ? ((reportData.profit / reportData.totalRevenue) * 100) >= 0 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}>
                    {reportData.totalRevenue > 0 
                      ? `${((reportData.profit / reportData.totalRevenue) * 100).toFixed(1)}%`
                      : '0%'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
