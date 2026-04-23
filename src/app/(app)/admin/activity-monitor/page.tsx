'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Activity, Eye, Filter, Download, RefreshCw, Search, Calendar, User, Clock, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { collection, getDocs, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';

interface ActivityLog {
  id: string;
  userId: string;
  userEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
  timestamp: any;
  status: 'success' | 'error' | 'warning';
}

export default function ActivityMonitorPage() {
  const { user } = useUser();
  const router = useRouter();
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    action: '',
    resource: '',
    status: '',
    userId: '',
    dateRange: '7d' as '1d' | '7d' | '30d' | 'all',
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadActivities();
  }, [filter]);

  const loadActivities = async () => {
    setLoading(true);
    try {
      // Fetch all activities and filter in memory
      const activitiesRef = collection(db, 'activityLogs');
      const snapshot = await getDocs(activitiesRef);
      
      let allActivities = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as ActivityLog[];

      // Apply filters
      if (filter.action) {
        allActivities = allActivities.filter(a => a.action.toLowerCase().includes(filter.action.toLowerCase()));
      }
      if (filter.resource) {
        allActivities = allActivities.filter(a => a.resource.toLowerCase().includes(filter.resource.toLowerCase()));
      }
      if (filter.status) {
        allActivities = allActivities.filter(a => a.status === filter.status);
      }
      if (filter.userId) {
        allActivities = allActivities.filter(a => a.userId === filter.userId);
      }
      if (filter.dateRange !== 'all') {
        const days = filter.dateRange === '1d' ? 1 : filter.dateRange === '7d' ? 7 : 30;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        allActivities = allActivities.filter(a => {
          const timestamp = a.timestamp?.toDate?.() || a.timestamp;
          return timestamp >= cutoffDate;
        });
      }

      // Sort by timestamp descending
      allActivities.sort((a, b) => {
        const aTime = a.timestamp?.toDate?.()?.getTime() || a.timestamp?.seconds * 1000 || 0;
        const bTime = b.timestamp?.toDate?.()?.getTime() || b.timestamp?.seconds * 1000 || 0;
        return bTime - aTime;
      });

      setActivities(allActivities.slice(0, 500)); // Limit to 500 most recent
    } catch (error) {
      console.error('Error loading activities:', error);
      toast.error('Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const exportActivities = () => {
    const csv = [
      ['Timestamp', 'User', 'Action', 'Resource', 'Status', 'Details'].join(','),
      ...activities.map(a => [
        a.timestamp?.toDate?.()?.toISOString() || '',
        a.userEmail || a.userId,
        a.action,
        a.resource,
        a.status,
        JSON.stringify(a.details || {}),
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Activities exported');
  };

  const filteredActivities = activities.filter(a => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      a.action.toLowerCase().includes(search) ||
      a.resource.toLowerCase().includes(search) ||
      a.userEmail?.toLowerCase().includes(search) ||
      a.userId.toLowerCase().includes(search)
    );
  });

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Admin Panel
      </Button>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 sm:h-8 sm:w-8" />
            Activity Monitor
          </h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            Monitor all system activities and user actions
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadActivities}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportActivities}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-4 sm:mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Search</label>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
                <Input
                  placeholder="Search activities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Action</label>
              <Input
                placeholder="Filter by action"
                value={filter.action}
                onChange={(e) => setFilter({ ...filter, action: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Resource</label>
              <Input
                placeholder="Filter by resource"
                value={filter.resource}
                onChange={(e) => setFilter({ ...filter, resource: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="status-filter" className="text-sm font-medium mb-1 block">Status</label>
              <select
                id="status-filter"
                value={filter.status}
                onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                className="w-full px-3 py-2 border rounded-md"
                aria-label="Filter by status"
              >
                <option value="">All</option>
                <option value="success">Success</option>
                <option value="error">Error</option>
                <option value="warning">Warning</option>
              </select>
            </div>
            <div>
              <label htmlFor="date-range-filter" className="text-sm font-medium mb-1 block">Date Range</label>
              <select
                id="date-range-filter"
                value={filter.dateRange}
                onChange={(e) => setFilter({ ...filter, dateRange: e.target.value as any })}
                className="w-full px-3 py-2 border rounded-md"
                aria-label="Filter by date range"
              >
                <option value="1d">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="all">All time</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredActivities.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Success</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {filteredActivities.filter(a => a.status === 'success').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {filteredActivities.filter(a => a.status === 'error').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {filteredActivities.filter(a => a.status === 'warning').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activities List */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Logs</CardTitle>
          <CardDescription>
            Showing {filteredActivities.length} of {activities.length} activities
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading activities...</div>
          ) : filteredActivities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No activities found</div>
          ) : (
            <div className="space-y-3">
              {filteredActivities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge
                        variant={
                          activity.status === 'success' ? 'default' :
                          activity.status === 'error' ? 'destructive' :
                          'secondary'
                        }
                      >
                        {activity.status}
                      </Badge>
                      <span className="font-semibold">{activity.action}</span>
                      <span className="text-muted-foreground">on</span>
                      <span className="font-medium">{activity.resource}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {activity.userEmail || activity.userId}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {activity.timestamp?.toDate?.()?.toLocaleString() || 'Unknown time'}
                      </div>
                      {activity.ipAddress && (
                        <div className="flex items-center gap-1">
                          <span>IP: {activity.ipAddress}</span>
                        </div>
                      )}
                    </div>
                    {activity.details && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                          View Details
                        </summary>
                        <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
                          {JSON.stringify(activity.details, null, 2)}
                        </pre>
                      </details>
                    )}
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

