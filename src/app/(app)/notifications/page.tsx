'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import {
  Bell,
  BellOff,
  Check,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  CheckSquare,
  Square,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Info,
  XCircle,
  DollarSign,
  Users,
  FileText,
  Calendar,
  Mail,
  CreditCard,
  Settings,
  Archive,
  ArchiveRestore,
  Download,
  X,
  Package,
  Receipt,
  Wallet,
  UserPlus,
  AlertTriangle
} from 'lucide-react';
import pushNotificationService, { PushNotification } from '@/services/pushNotificationService';
import { formatDistanceToNow, format } from 'date-fns';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

interface NotificationWithSelection extends PushNotification {
  selected?: boolean;
}

type NotificationType = 'all' | 'unread' | 'read' | 'archived';
type SortOrder = 'newest' | 'oldest';
type CategoryFilter = 'all' | 'order' | 'invoice' | 'payment' | 'system' | 'invitation' | 'other';

const getNotificationIcon = (title: string) => {
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes('invoice') || lowerTitle.includes('payment')) {
    return <DollarSign className="h-4 w-4" />;
  }
  if (lowerTitle.includes('client') || lowerTitle.includes('customer')) {
    return <Users className="h-4 w-4" />;
  }
  if (lowerTitle.includes('report') || lowerTitle.includes('document')) {
    return <FileText className="h-4 w-4" />;
  }
  if (lowerTitle.includes('calendar') || lowerTitle.includes('appointment')) {
    return <Calendar className="h-4 w-4" />;
  }
  if (lowerTitle.includes('email')) {
    return <Mail className="h-4 w-4" />;
  }
  if (lowerTitle.includes('subscription') || lowerTitle.includes('billing')) {
    return <CreditCard className="h-4 w-4" />;
  }
  if (lowerTitle.includes('system') || lowerTitle.includes('update')) {
    return <Settings className="h-4 w-4" />;
  }
  return <Bell className="h-4 w-4" />;
};

const getNotificationColor = (title: string) => {
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes('error') || lowerTitle.includes('failed')) {
    return 'text-red-600 bg-red-50 border-red-200';
  }
  if (lowerTitle.includes('success') || lowerTitle.includes('completed')) {
    return 'text-green-600 bg-green-50 border-green-200';
  }
  if (lowerTitle.includes('warning') || lowerTitle.includes('overdue')) {
    return 'text-yellow-600 bg-yellow-50 border-yellow-200';
  }
  return 'text-blue-600 bg-blue-50 border-blue-200';
};

export default function NotificationsPage() {
  const { user } = useUser();
  const [notifications, setNotifications] = useState<NotificationWithSelection[]>([]);
  const [filteredNotifications, setFilteredNotifications] = useState<NotificationWithSelection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<NotificationType>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [dateRange, setDateRange] = useState<{ start?: Date; end?: Date }>({});

  const { data: notificationsData } = useCollection(
    user ? 'pushNotifications' : null,
    { 
      whereConditions: [
        { field: 'userId', operator: '==', value: user?.uid }
      ],
      orderByField: 'createdAt',
      orderDirection: 'desc',
      limitCount: 100
    }
  );

  useEffect(() => {
    if (notificationsData) {
      setNotifications(notificationsData.map(n => ({ ...n, selected: false })));
      setLoading(false);
    }
  }, [notificationsData]);

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

  useEffect(() => {
    filterAndSortNotifications();
  }, [notifications, filter, categoryFilter, searchQuery, sortOrder, showArchived, dateRange]);

  useEffect(() => {
    setSelectAll(selectedNotifications.length === filteredNotifications.length && filteredNotifications.length > 0);
  }, [selectedNotifications, filteredNotifications]);

  const loadNotifications = async () => {
    // Now handled by useCollection
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  const filterAndSortNotifications = () => {
    let filtered = [...notifications];

    // Apply read/unread/archived filter
    switch (filter) {
      case 'unread':
        filtered = filtered.filter(n => !n.read && !n.archived);
        break;
      case 'read':
        filtered = filtered.filter(n => n.read && !n.archived);
        break;
      case 'archived':
        filtered = filtered.filter(n => n.archived);
        break;
      default:
        // 'all' - show non-archived unless showArchived is true
        if (!showArchived) {
          filtered = filtered.filter(n => !n.archived);
        }
        break;
    }

    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(n => {
        const type = n.type || 'other';
        return type === categoryFilter;
      });
    }

    // Apply date range filter
    if (dateRange.start || dateRange.end) {
      filtered = filtered.filter(n => {
        const notifDate = n.createdAt?.toDate?.() || new Date(n.createdAt);
        if (dateRange.start && notifDate < dateRange.start) return false;
        if (dateRange.end) {
          const endDate = new Date(dateRange.end);
          endDate.setHours(23, 59, 59, 999);
          if (notifDate > endDate) return false;
        }
        return true;
      });
    }

    // Apply search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(n =>
        n.title.toLowerCase().includes(query) ||
        n.body.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt);
      const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt);

      if (sortOrder === 'newest') {
        return dateB.getTime() - dateA.getTime();
      } else {
        return dateA.getTime() - dateB.getTime();
      }
    });

    setFilteredNotifications(filtered);
  };

  const handleMarkAsRead = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => pushNotificationService.markAsRead(id)));
      setNotifications(notifications.map(n =>
        ids.includes(n.id!) ? { ...n, read: true } : n
      ));
      setSelectedNotifications([]);
      toast.success(`${ids.length} notification${ids.length > 1 ? 's' : ''} marked as read`);
    } catch (error) {
      console.error('Error marking as read:', error);
      toast.error('Failed to mark notifications as read');
    }
  };

  const handleMarkAsUnread = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => pushNotificationService.markAsUnread(id)));
      setNotifications(notifications.map(n =>
        ids.includes(n.id!) ? { ...n, read: false } : n
      ));
      setSelectedNotifications([]);
      toast.success(`${ids.length} notification${ids.length > 1 ? 's' : ''} marked as unread`);
    } catch (error) {
      console.error('Error marking as unread:', error);
      toast.error('Failed to mark notifications as unread');
    }
  };

  const handleArchiveNotifications = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => pushNotificationService.archiveNotification(id)));
      setNotifications(notifications.map(n =>
        ids.includes(n.id!) ? { ...n, archived: true } : n
      ));
      setSelectedNotifications([]);
      toast.success(`${ids.length} notification${ids.length > 1 ? 's' : ''} archived`);
    } catch (error) {
      console.error('Error archiving notifications:', error);
      toast.error('Failed to archive notifications');
    }
  };

  const handleUnarchiveNotifications = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => pushNotificationService.unarchiveNotification(id)));
      setNotifications(notifications.map(n =>
        ids.includes(n.id!) ? { ...n, archived: false } : n
      ));
      setSelectedNotifications([]);
      toast.success(`${ids.length} notification${ids.length > 1 ? 's' : ''} unarchived`);
    } catch (error) {
      console.error('Error unarchiving notifications:', error);
      toast.error('Failed to unarchive notifications');
    }
  };

  const handleExportNotifications = () => {
    const exportData = filteredNotifications.map(n => ({
      title: n.title,
      body: n.body,
      read: n.read ? 'Yes' : 'No',
      archived: n.archived ? 'Yes' : 'No',
      type: n.type || 'other',
      date: n.createdAt?.toDate?.() ? format(n.createdAt.toDate(), 'yyyy-MM-dd HH:mm:ss') : 'Unknown',
      url: n.url || ''
    }));

    const csv = [
      ['Title', 'Body', 'Read', 'Archived', 'Type', 'Date', 'URL'],
      ...exportData.map(n => [
        n.title.replace(/,/g, ';'),
        n.body.replace(/,/g, ';'),
        n.read,
        n.archived,
        n.type,
        n.date,
        n.url
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notifications-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Notifications exported successfully');
  };

  const handleDeleteNotifications = async (ids: string[]) => {
    if (!confirm(`Are you sure you want to delete ${ids.length} notification${ids.length > 1 ? 's' : ''}? This action cannot be undone.`)) {
      return;
    }

    try {
      await Promise.all(ids.map(id => pushNotificationService.deleteNotification(id)));
      setNotifications(notifications.filter(n => !ids.includes(n.id!)));
      setSelectedNotifications([]);
      toast.success(`${ids.length} notification${ids.length > 1 ? 's' : ''} deleted`);
    } catch (error) {
      console.error('Error deleting notifications:', error);
      toast.error('Failed to delete notifications');
    }
  };

  const handleSelectNotification = (id: string, selected: boolean) => {
    setSelectedNotifications(prev =>
      selected
        ? [...prev, id]
        : prev.filter(selectedId => selectedId !== id)
    );
  };

  const handleSelectAll = (selected: boolean) => {
    setSelectAll(selected);
    setSelectedNotifications(selected ? filteredNotifications.map(n => n.id!) : []);
  };

  const getUnreadCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const getTotalCount = () => {
    return notifications.length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-500" />
          <p className="text-gray-600">Loading notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4 lg:px-6 max-w-7xl">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 flex items-center gap-2 sm:gap-3">
              <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
              <span>Notifications</span>
              <Badge variant="outline" className="text-[9px] bg-green-50 text-green-600 border-green-200 animate-pulse">
                LIVE
              </Badge>
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Stay updated with your latest activities and important messages
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge variant="secondary" className="px-2 sm:px-3 py-1 text-xs sm:text-sm">
              {getUnreadCount()} unread
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadNotifications()}
              disabled={refreshing}
              className="text-xs sm:text-sm"
            >
              <RefreshCw className={`h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="p-2 lg:p-3 bg-blue-100 rounded-lg">
                <Bell className="h-5 w-5 lg:h-6 lg:w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-gray-600">Total</p>
                <p className="text-2xl lg:text-3xl font-bold">{getTotalCount()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 lg:p-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="p-2 lg:p-3 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 lg:h-6 lg:w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-gray-600">Read</p>
                <p className="text-2xl lg:text-3xl font-bold text-green-600">
                  {notifications.filter(n => n.read).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4 lg:p-6">
            <div className="flex items-center gap-3 lg:gap-4">
              <div className="p-2 lg:p-3 bg-orange-100 rounded-lg">
                <AlertCircle className="h-5 w-5 lg:h-6 lg:w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm lg:text-base text-gray-600">Unread</p>
                <p className="text-2xl lg:text-3xl font-bold text-orange-600">{getUnreadCount()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card className="mb-6">
        <CardContent className="p-4 lg:p-6">
          <div className="flex flex-col gap-4">
            {/* First Row: Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full lg:w-auto">
                {/* Search */}
                <div className="relative flex-1 lg:max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search notifications..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Filter */}
                <Select value={filter} onValueChange={(value: NotificationType) => setFilter(value)}>
                  <SelectTrigger className="w-full sm:w-40 lg:w-44">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="unread">Unread</SelectItem>
                    <SelectItem value="read">Read</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>

                {/* Category Filter */}
                <Select value={categoryFilter} onValueChange={(value: CategoryFilter) => setCategoryFilter(value)}>
                  <SelectTrigger className="w-full sm:w-40 lg:w-44">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="order">Orders</SelectItem>
                    <SelectItem value="invoice">Invoices</SelectItem>
                    <SelectItem value="payment">Payments</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="invitation">Invitations</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>

                {/* Sort */}
                <Select value={sortOrder} onValueChange={(value: SortOrder) => setSortOrder(value)}>
                  <SelectTrigger className="w-full sm:w-36 lg:w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="oldest">Oldest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Second Row: Date Range and Additional Options */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Date Range:</label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="date"
                    value={dateRange.start ? format(dateRange.start, 'yyyy-MM-dd') : ''}
                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value ? new Date(e.target.value) : undefined })}
                    className="w-full sm:w-40"
                  />
                  <span className="text-gray-500 hidden sm:inline">to</span>
                  <Input
                    type="date"
                    value={dateRange.end ? format(dateRange.end, 'yyyy-MM-dd') : ''}
                    onChange={(e) => setDateRange({ ...dateRange, end: e.target.value ? new Date(e.target.value) : undefined })}
                    className="w-full sm:w-40"
                  />
                  {(dateRange.start || dateRange.end) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDateRange({})}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={showArchived}
                    onCheckedChange={(checked) => setShowArchived(checked as boolean)}
                  />
                  Show archived
                </label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions Bar */}
      {(selectedNotifications.length > 0 || filteredNotifications.length > 0) && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              {selectedNotifications.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {filteredNotifications.find(n => selectedNotifications.includes(n.id!) && !n.read) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMarkAsRead(selectedNotifications)}
                      title="Mark as Read"
                    >
                      <Check className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Mark Read ({selectedNotifications.length})</span>
                    </Button>
                  )}
                  {filteredNotifications.find(n => selectedNotifications.includes(n.id!) && n.read) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMarkAsUnread(selectedNotifications)}
                      title="Mark as Unread"
                    >
                      <X className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Mark Unread ({selectedNotifications.length})</span>
                    </Button>
                  )}
                  {filteredNotifications.find(n => selectedNotifications.includes(n.id!) && !n.archived) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleArchiveNotifications(selectedNotifications)}
                      title="Archive"
                    >
                      <Archive className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Archive ({selectedNotifications.length})</span>
                    </Button>
                  )}
                  {filteredNotifications.find(n => selectedNotifications.includes(n.id!) && n.archived) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnarchiveNotifications(selectedNotifications)}
                      title="Unarchive"
                    >
                      <ArchiveRestore className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Unarchive ({selectedNotifications.length})</span>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteNotifications(selectedNotifications)}
                    className="text-red-600 hover:text-red-700"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4 sm:mr-2" />
                    <span className="hidden sm:inline">Delete ({selectedNotifications.length})</span>
                  </Button>
                </div>
              )}

              {/* Export Button */}
              {filteredNotifications.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportNotifications}
                  className={selectedNotifications.length > 0 ? '' : 'ml-auto'}
                  title="Export Notifications"
                >
                  <Download className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Export ({filteredNotifications.length})</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notifications List */}
      <div className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <BellOff className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {notifications.length === 0 ? 'No notifications yet' : 'No notifications match your filters'}
              </h3>
              <p className="text-gray-500 mb-4">
                {notifications.length === 0
                  ? 'You\'ll see your notifications here when you receive them.'
                  : 'Try adjusting your search or filter criteria.'
                }
              </p>
              {notifications.length > 0 && (
                <Button variant="outline" onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }} title="Clear Filters">
                  <span className="hidden sm:inline">Clear Filters</span>
                  <span className="sm:hidden">Clear</span>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Select All */}
            <div className="flex items-center gap-3 px-4 py-2 bg-gray-50 rounded-lg">
              <Checkbox
                checked={selectAll}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm font-medium">
                Select all ({filteredNotifications.length} notifications)
              </span>
            </div>

            {/* Notification Items */}
            <AnimatePresence>
              {filteredNotifications.map((notification) => (
                <motion.div
                  key={notification.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`transition-all duration-200 hover:shadow-lg hover:scale-[1.01] cursor-pointer ${
                    !notification.read ? 'border-l-4 border-l-blue-500 bg-blue-50/30' : ''
                  }`}>
                    <CardContent className="p-4 lg:p-6">
                      <div className="flex items-start gap-4">
                        {/* Selection Checkbox */}
                        <Checkbox
                          checked={selectedNotifications.includes(notification.id!)}
                          onCheckedChange={(checked) =>
                            handleSelectNotification(notification.id!, checked as boolean)
                          }
                          className="mt-1"
                        />

                        {/* Notification Icon */}
                        <div className={`p-2 rounded-lg border ${getNotificationColor(notification.title)}`}>
                          {getNotificationIcon(notification.title)}
                        </div>

                        {/* Notification Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 lg:gap-6">
                            <div className="flex-1">
                              <h4 className={`text-sm lg:text-base font-semibold mb-1 lg:mb-2 ${
                                !notification.read ? 'text-gray-900' : 'text-gray-700'
                              }`}>
                                {notification.title}
                              </h4>
                              <p className="text-sm lg:text-base text-gray-600 leading-relaxed mb-2 lg:mb-3">
                                {notification.body}
                              </p>
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span>
                                  {notification.createdAt?.toDate
                                    ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true })
                                    : 'Recently'
                                  }
                                </span>
                                {!notification.read && (
                                  <Badge variant="secondary" className="text-xs px-2 py-0.5">
                                    Unread
                                  </Badge>
                                )}
                                {notification.archived && (
                                  <Badge variant="outline" className="text-xs px-2 py-0.5 text-emerald-600 border-emerald-300">
                                    Archived
                                  </Badge>
                                )}
                                {notification.type && notification.type !== 'other' && (
                                  <Badge variant="outline" className="text-xs px-2 py-0.5 capitalize">
                                    {notification.type}
                                  </Badge>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                              {!notification.read ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleMarkAsRead([notification.id!])}
                                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                  title="Mark as read"
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleMarkAsUnread([notification.id!])}
                                  className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                  title="Mark as unread"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                              {!notification.archived ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleArchiveNotifications([notification.id!])}
                                  className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                  title="Archive"
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleUnarchiveNotifications([notification.id!])}
                                  className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                  title="Unarchive"
                                >
                                  <ArchiveRestore className="h-4 w-4" />
                                </Button>
                              )}
                              {notification.url && (
                                <Link href={notification.url}>
                                  <Button variant="ghost" size="sm" title="Open link">
                                    <ExternalLink className="h-4 w-4" />
                                  </Button>
                                </Link>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteNotifications([notification.id!])}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}
