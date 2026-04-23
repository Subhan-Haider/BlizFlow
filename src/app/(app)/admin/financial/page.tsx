'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { DollarSign, TrendingUp, TrendingDown, Wallet, CreditCard, Receipt, Download } from 'lucide-react';

export default function FinancialPage() {
  const { user } = useUser();
  const [financials, setFinancials] = useState({
    totalRevenue: 0,
    totalExpenses: 0,
    profit: 0,
    pendingPayments: 0,
    overdueInvoices: 0,
  });
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  useEffect(() => {
    loadFinancials();
  }, [dateRange]);

  const loadFinancials = async () => {
    setLoading(true);
    try {
      // Calculate financial metrics
      // This is simplified - in production, use aggregation queries
      const totalRevenue = 0;
      const totalExpenses = 0;
      
      setFinancials({
        totalRevenue,
        totalExpenses,
        profit: totalRevenue - totalExpenses,
        pendingPayments: 0,
        overdueInvoices: 0,
      });
    } catch (error: any) {
      console.error('Error loading financials:', error);
      toast.error('Failed to load financial data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <DollarSign className="h-10 w-10 text-green-600" />
            Financial Management
          </h1>
          <p className="text-gray-600 mt-2">Track revenue, expenses, and profits</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                ${financials.totalRevenue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                ${financials.totalExpenses.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Profit</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${financials.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${financials.profit.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Pending Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">
                ${financials.pendingPayments.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Overdue Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                ${financials.overdueInvoices.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-gray-400">
                Chart would go here
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Expense Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-gray-400">
                Chart would go here
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

