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
import { Activity, Search, Filter, Download, RefreshCw, User, Clock, MapPin, Monitor } from 'lucide-react';
import { collection, query, getDocs, orderBy, limit, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

interface UserActivity {
  id: string;
  userId: string;
  userEmail?: string;
  action: string;
  type: 'login' | 'logout' | 'create' | 'update' | 'delete' | 'view' | 'payment' | 'subscription';
  resource?: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  location?: string;
  device?: string;
  timestamp: any;
  metadata?: any;
}

export default function UserActivityPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<UserActivity[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterUser, setFilterUser] = useState('');

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    filterActivities();
  }, [activities, searchTerm, filterType, filterUser]);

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
      loadActivities();
    }
  };

  const loadActivities = async () => {
    try {
      // In a real app, you'd have an 'activities' or 'auditLogs' collection
      // For now, we'll create a placeholder structure
      const activitiesRef = collection(db, 'userActivities');
      const q = query(activitiesRef, orderBy('timestamp', 'desc'), limit(1000));
      
      try {
        const snapshot = await getDocs(q);
        const activitiesList: UserActivity[] = [];
        
        snapshot.forEach((doc) => {
          activitiesList.push({
            id: doc.id,
            ...doc.data(),
          } as UserActivity);
        });
        
        setActivities(activitiesList);
      } catch (error) {
        // Collection might not exist yet
        console.log('Activities collection not found, using empty list');
        setActivities([]);
      }
    } catch (error: any) {
      console.error('Error loading activities:', error);
      toast.error('Failed to load user activities');
    }
  };

  const filterActivities = () => {
    let filtered = [...activities];

    if (searchTerm) {
      filtered = filtered.filter(activity =>
        activity.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.resource?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterType !== 'all') {
      filtered = filtered.filter(activity => activity.type === filterType);
    }

    if (filterUser) {
      filtered = filtered.filter(activity =>
        activity.userEmail?.toLowerCase().includes(filterUser.toLowerCase()) ||
        activity.userId === filterUser
      );
    }

    setFilteredActivities(filtered);
  };

  const exportActivities = () => {
    const csv = [
      ['Timestamp', 'User', 'Action', 'Type', 'Resource', 'IP Address', 'Device', 'Location'].join(','),
      ...filteredActivities.map(activity => {
        const timestamp = activity.timestamp?.toDate?.() || new Date(activity.timestamp);
        return [
          timestamp.toISOString(),
          activity.userEmail || activity.userId,
          activity.action || '',
          activity.type || '',
          activity.resource || '',
          activity.ipAddress || '',
          activity.device || '',
          activity.location || '',
        ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(',');
      }),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-activities-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Activities exported successfully');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            ← Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2">User Activity Monitoring</h1>
        <p className="text-gray-600">Monitor and track all user activities across the platform</p>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10" />
                <Input
                  placeholder="Search activities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11"
                />
              </div>
            </div>
            <div>
              <Label>Activity Type</Label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="all">All Types</option>
                <option value="login">Login</option>
                <option value="logout">Logout</option>
                <option value="create">Create</option>
                <option value="update">Update</option>
                <option value="delete">Delete</option>
                <option value="view">View</option>
                <option value="payment">Payment</option>
                <option value="subscription">Subscription</option>
              </select>
            </div>
            <div>
              <Label>User</Label>
              <Input
                placeholder="Filter by user..."
                value={filterUser}
                onChange={(e) => setFilterUser(e.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={loadActivities} variant="outline" className="w-full">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={exportActivities} variant="outline" className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activities List */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Log ({filteredActivities.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredActivities.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No activities found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredActivities.map((activity) => {
                const timestamp = activity.timestamp?.toDate?.() || new Date(activity.timestamp);
                return (
                  <div
                    key={activity.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="h-4 w-4 text-gray-500" />
                          <span className="font-semibold">
                            {activity.userEmail || activity.userId}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs ${
                            activity.type === 'login' ? 'bg-green-100 text-green-800' :
                            activity.type === 'delete' ? 'bg-red-100 text-red-800' :
                            activity.type === 'payment' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {activity.type}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mb-2">{activity.action}</p>
                        {activity.resource && (
                          <p className="text-xs text-gray-500">
                            Resource: {activity.resource} {activity.resourceId && `(${activity.resourceId})`}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {timestamp.toLocaleString()}
                          </div>
                          {activity.ipAddress && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {activity.ipAddress}
                            </div>
                          )}
                          {activity.device && (
                            <div className="flex items-center gap-1">
                              <Monitor className="h-3 w-3" />
                              {activity.device}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

