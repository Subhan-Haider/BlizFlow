'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { FileText, ArrowLeft, Download, Search, Filter, RefreshCw } from 'lucide-react';
import { collection, query, getDocs, orderBy, limit, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

interface LogEntry {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
  userId?: string;
  userEmail?: string;
  action?: string;
  timestamp: any;
  metadata?: any;
}

export default function AdminLogsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState({
    type: 'all',
    search: '',
    dateFrom: '',
    dateTo: '',
  });

  useEffect(() => {
    checkSuperAdmin();
    loadLogs();
  }, [user]);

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

  const loadLogs = async () => {
    try {
      const logsRef = collection(db, 'systemLogs');
      let q = query(logsRef, orderBy('timestamp', 'desc'), limit(100));

      if (filter.type !== 'all') {
        q = query(logsRef, where('type', '==', filter.type), orderBy('timestamp', 'desc'), limit(100));
      }

      const snapshot = await getDocs(q);
      const logsData: LogEntry[] = [];

      snapshot.forEach((doc) => {
        logsData.push({
          id: doc.id,
          ...doc.data(),
        } as LogEntry);
      });

      // Apply search filter
      let filteredLogs = logsData;
      if (filter.search) {
        filteredLogs = logsData.filter(log =>
          log.message.toLowerCase().includes(filter.search.toLowerCase()) ||
          log.userEmail?.toLowerCase().includes(filter.search.toLowerCase()) ||
          log.action?.toLowerCase().includes(filter.search.toLowerCase())
        );
      }

      setLogs(filteredLogs);
    } catch (error) {
      console.error('Error loading logs:', error);
      toast.error('Failed to load logs');
    }
  };

  const getLogTypeColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'warning':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'success':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  const exportLogs = () => {
    const csv = [
      ['Type', 'Message', 'User', 'Action', 'Timestamp'].join(','),
      ...logs.map(log => [
        log.type,
        `"${log.message.replace(/"/g, '""')}"`,
        log.userEmail || 'System',
        log.action || 'N/A',
        log.timestamp?.toDate?.()?.toISOString() || 'N/A',
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `system-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <FileText className="h-8 w-8" />
          System Logs & Activity
        </h1>
        <p className="text-gray-600">View and monitor system activity and logs</p>
      </div>

      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <select
                  className="w-full px-3 py-2 border rounded-md"
                  value={filter.type}
                  onChange={(e) => setFilter(prev => ({ ...prev, type: e.target.value }))}
                >
                  <option value="all">All Types</option>
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="error">Error</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label>Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10" />
                  <Input
                    className="pl-11"
                    placeholder="Search logs..."
                    value={filter.search}
                    onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>From Date</Label>
                <Input
                  type="date"
                  value={filter.dateFrom}
                  onChange={(e) => setFilter(prev => ({ ...prev, dateFrom: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>To Date</Label>
                <Input
                  type="date"
                  value={filter.dateTo}
                  onChange={(e) => setFilter(prev => ({ ...prev, dateTo: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={loadLogs} variant="outline">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={exportLogs} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Logs List */}
        <Card>
          <CardHeader>
            <CardTitle>Activity Logs</CardTitle>
            <CardDescription>Recent system activity and logs ({logs.length} entries)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No logs found</p>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-4 border rounded-lg ${getLogTypeColor(log.type)}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold uppercase text-xs">{log.type}</span>
                          {log.action && (
                            <span className="text-xs bg-white px-2 py-1 rounded">{log.action}</span>
                          )}
                        </div>
                        <p className="text-sm font-medium">{log.message}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs">
                          {log.userEmail && (
                            <span>User: {log.userEmail}</span>
                          )}
                          <span>
                            {log.timestamp?.toDate?.()?.toLocaleString() || 'Unknown time'}
                          </span>
                        </div>
                        {log.metadata && (
                          <details className="mt-2">
                            <summary className="text-xs cursor-pointer">View Details</summary>
                            <pre className="mt-2 text-xs bg-white p-2 rounded overflow-auto">
                              {JSON.stringify(log.metadata, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

