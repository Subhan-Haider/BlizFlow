'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import transactionHistoryService, { Transaction, TransactionType, TransactionStatus } from '@/services/transactionHistoryService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Download, Filter, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';

export default function TransactionsPage() {
  const { user } = useUser();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalRefunds: 0,
    totalFees: 0,
    netRevenue: 0,
    transactionCount: 0,
  });
  const [filters, setFilters] = useState<{
    type?: TransactionType;
    status?: TransactionStatus;
  }>({});

  useEffect(() => {
    if (user) {
      loadTransactions();
      loadSummary();
    }
  }, [user, filters]);

  const loadTransactions = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const txs = await transactionHistoryService.getTransactionHistory(user.uid, {
        limit: 100,
        ...filters,
      });
      setTransactions(txs);
    } catch (error) {
      console.error('Error loading transactions:', error);
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    if (!user) return;
    try {
      const summaryData = await transactionHistoryService.getTransactionSummary(user.uid);
      setSummary(summaryData);
    } catch (error) {
      console.error('Error loading summary:', error);
    }
  };

  const exportTransactions = () => {
    const csv = [
      ['Date', 'Type', 'Status', 'Amount', 'Currency', 'Description', 'Transaction ID'].join(','),
      ...transactions.map(tx => [
        tx.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A',
        tx.type,
        tx.status,
        tx.amount,
        tx.currency,
        tx.description,
        tx.transactionId || 'N/A',
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('Transactions exported');
  };

  const getStatusColor = (status: TransactionStatus) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      case 'refunded':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getTypeIcon = (type: TransactionType) => {
    switch (type) {
      case 'payment':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'refund':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Transaction History</h1>
            <p className="text-gray-600 mt-1">View all your payment transactions</p>
          </div>
          <Button onClick={exportTransactions} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">${summary.totalRevenue.toFixed(2)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Refunds</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">${summary.totalRefunds.toFixed(2)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Fees</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">${summary.totalFees.toFixed(2)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Net Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summary.netRevenue.toFixed(2)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div>
                <label className="text-sm font-medium">Type</label>
                <select
                  value={filters.type || ''}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value as TransactionType || undefined })}
                  className="w-full px-3 py-2 border rounded-lg mt-1"
                >
                  <option value="">All Types</option>
                  <option value="payment">Payment</option>
                  <option value="refund">Refund</option>
                  <option value="credit">Credit</option>
                  <option value="chargeback">Chargeback</option>
                  <option value="fee">Fee</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Status</label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as TransactionStatus || undefined })}
                  className="w-full px-3 py-2 border rounded-lg mt-1"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              {(filters.type || filters.status) && (
                <div className="flex items-end">
                  <Button variant="outline" onClick={() => setFilters({})}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Transactions List */}
        <Card>
          <CardHeader>
            <CardTitle>All Transactions ({transactions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {transactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    {getTypeIcon(tx.type)}
                    <div>
                      <p className="font-semibold capitalize">{tx.type}</p>
                      <p className="text-sm text-gray-500">{tx.description}</p>
                      <p className="text-xs text-gray-400">
                        {tx.createdAt?.toDate?.()?.toLocaleString() || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${
                      tx.type === 'payment' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {tx.type === 'payment' ? '+' : '-'}${tx.amount.toFixed(2)} {tx.currency}
                    </p>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(tx.status)}`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))}
              {transactions.length === 0 && !loading && (
                <p className="text-center text-gray-500 py-8">No transactions found</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

