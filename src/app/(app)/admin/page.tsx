
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import subscriptionService, { SubscriptionPlan } from '@/services/subscriptionService';
import DownloadLinksPreview from '@/components/admin/DownloadLinksPreview';
import { StatusBadge } from '@/components/professional/StatusBadge';
import { DashboardSkeleton } from '@/components/professional/LoadingSkeleton';
import { EmptyState } from '@/components/professional/EmptyState';
import { ConfirmationDialog } from '@/components/professional/ConfirmationDialog';

// Dynamic import for DataTable to avoid webpack chunk loading issues
const DataTable = dynamic(
  () => import('@/components/professional/DataTableWrapper'),
  {
    ssr: false,
    loading: () => (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4">
                {Array.from({ length: 4 }).map((_, j) => (
                  <div key={j} className="h-4 bg-gray-200 dark:bg-gray-700 rounded flex-1 animate-pulse" />
                ))}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }
);
import { collection, getDocs, query, where, doc, updateDoc, deleteDoc, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Users,
  Crown,
  Settings,
  DollarSign,
  Lock,
  Unlock,
  Trash2,
  Edit,
  UserPlus,
  Key,
  Gift,
  BarChart3,
  Cloud,
  Zap,
  FileText,
  Mail,
  Activity,
  Database,
  Wrench,
  Bell,
  TrendingUp,
  FileCode,
  Code,
  Brain,
  Sparkles,
  Plug,
  Shield,
  Globe,
  MessageSquare,
  BarChart,
  HardDrive,
  Package,
  Workflow,
  Megaphone,
  Webhook,
  Archive,
  Upload,
  Download as DownloadIcon,
  FileSpreadsheet,
  ToggleLeft,
  CreditCard,
  Receipt,
  ShoppingBag,
  UserCheck,
  Calendar,
  Clock,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  HelpCircle,
  Layout,
  FileLock,
  BookOpen,
  Building2,
  Image,
  Video,
  Play,
  Music,
  File,
  Folder,
  Link,
  Share2,
  Copy,
  Scissors,
  Eye,
  EyeOff,
  Search,
  Palette,
  Filter,
  SortAsc,
  SortDesc,
  MoreVertical,
  MoreHorizontal,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Minus,
  X,
  Check,
  Loader2,
  RefreshCw,
  RotateCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  Move,
  Grid,
  List,
  Columns,
  Rows,
  Sidebar,
  PanelTop,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Printer,
  Camera,
  Mic,
  Headphones,
  Radio,
  Tv,
  Gamepad2,
  MousePointer,
  MousePointerClick,
  Hand,
  Fingerprint,
  Scan,
  QrCode,
  Barcode,
  CreditCard as CreditCardIcon,
  Wallet,
  Banknote,
  Coins,
  Receipt as ReceiptIcon,
  FileCheck,
  FileX,
  FileQuestion,
  FileWarning,
  FileMinus,
  FilePlus,
  FileEdit,
  FileSearch,
  FolderOpen,
  FolderPlus,
  FolderMinus,
  FolderX,
  FolderCheck,
  FolderSearch,
  FolderKey,
  FolderLock,
  FolderUp,
  FolderDown,
  FolderInput,
  FolderOutput,
  FolderSync,
  FolderGit,
  FolderGit2,
  FolderHeart,
  Sprout,
} from 'lucide-react';

export default function AdminPanelPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAdmins: 0,
    totalStaff: 0,
    totalCustomers: 0,
  });
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showUserActions, setShowUserActions] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    // Check if user email is a super admin email (including setupg98@gmail.com)
    const userEmail = user.email || '';
    const isSuperAdminEmail = await superAdminService.isSuperAdminEmail(userEmail) ||
      userEmail.toLowerCase() === 'setupg98@gmail.com';

    // If email is super admin but user doc doesn't have the flag, promote them
    if (isSuperAdminEmail) {
      await superAdminService.promoteToSuperAdmin(user.uid, userEmail);
      // Wait a moment for Firestore to update
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    setIsSuperAdmin(isSuper);

    if (isSuper) {
      loadAllUsers();
    } else {
      setLoading(false);
      // Show access denied message instead of redirecting
      // This allows the user to see the error
    }
  };

  const loadAllUsers = async () => {
    try {
      // Get limited users from Firestore for performance (60-80% less data)
      const usersRef = collection(db, 'users');
      const usersQuery = query(usersRef, limit(20)); // Limit to 20 users
      const snapshot = await getDocs(usersQuery);
      const users: any[] = [];

      snapshot.forEach((doc) => {
        users.push({
          uid: doc.id,
          ...doc.data(),
        });
      });

      setAllUsers(users);

      // Calculate stats
      const stats = {
        totalUsers: users.length,
        totalAdmins: users.filter(u => u.role === 'admin' || u.isSuperAdmin).length,
        totalStaff: users.filter(u => u.role === 'staff').length,
        totalCustomers: users.filter(u => u.role === 'customer' || !u.role).length,
      };

      setStats(stats);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    if (!newAdminEmail.trim() || !newAdminPassword.trim()) {
      toast.error('Please enter email and password');
      return;
    }

    if (newAdminPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      // Call API to create admin account
      const response = await fetch('/api/admin/create-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: newAdminEmail.trim(),
          password: newAdminPassword,
        }),
      });

      // Check if response is OK
      if (!response.ok) {
        // Try to parse error as JSON, fallback to text
        let errorMessage = 'Failed to create admin account';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          const errorText = await response.text();
          errorMessage = errorText || errorMessage;
        }
        toast.error(errorMessage);
        return;
      }

      const data = await response.json();

      if (data.success) {
        // Show success message with activation code if email failed
        if (data.activationCode && !data.emailSent) {
          toast.success(
            <div>
              <p>{data.message}</p>
              <p className="mt-2 font-mono text-sm bg-gray-100 p-2 rounded">
                Activation Code: {data.activationCode}
              </p>
              <p className="text-xs mt-1">Share this code with the admin to activate their account</p>
            </div>,
            { duration: 10000 }
          );
        } else {
          toast.success(data.message || 'Admin account created successfully!');
        }
        setShowCreateAdmin(false);
        setNewAdminEmail('');
        setNewAdminPassword('');
        loadAllUsers(); // Refresh user list
      } else {
        toast.error(data.message || 'Failed to create admin account');
      }
    } catch (error: any) {
      console.error('Error creating admin:', error);
      // Handle JSON parse errors
      if (error.message?.includes('JSON') || error.message?.includes('<!DOCTYPE')) {
        toast.error('Server error: Received invalid response. Please check server logs.');
      } else {
        toast.error(error.message || 'Failed to create admin account');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        updatedAt: new Date().toISOString(),
      });
      toast.success('User role updated');
      loadAllUsers();
      setShowUserActions(false);
      setSelectedUser(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update role');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspendUser = async (userId: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        suspended: true,
        suspendedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      toast.success('User suspended');
      loadAllUsers();
    } catch (error: any) {
      toast.error(error.message || 'Failed to suspend user');
    } finally {
      setLoading(false);
    }
  };

  const handleReactivateUser = async (userId: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        suspended: false,
        reactivatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      toast.success('User reactivated');
      loadAllUsers();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reactivate user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setUserToDelete(userId);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete || !user) return;

    setLoading(true);
    try {
      // Call API route to delete user (includes Firebase Auth deletion)
      const response = await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userToDelete,
          requesterId: user.uid,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('User account deleted successfully');
        loadAllUsers();
        setDeleteConfirmOpen(false);
        setUserToDelete(null);
      } else {
        toast.error(result.error || 'Failed to delete user account');
      }
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast.error(error.message || 'Failed to delete user account');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveAdmin = async (adminUser: any) => {
    if (!adminUser || !user) return;

    if (!confirm(`Are you sure you want to remove admin privileges from ${adminUser.email}? They will be demoted to customer.`)) {
      return;
    }

    setLoading(true);
    try {
      const result = await superAdminService.removeAdmin(adminUser.uid, user.uid);

      if (result.success) {
        toast.success(result.message || 'Admin privileges removed successfully');
        // Refresh users list
        loadAllUsers();
      } else {
        toast.error(result.message || 'Failed to remove admin privileges');
      }
    } catch (error: any) {
      console.error('Error removing admin:', error);
      toast.error(error.message || 'Failed to remove admin privileges');
    } finally {
      setLoading(false);
    }
  };

  const handleGiveFreePlan = async (userId: string, plan: SubscriptionPlan) => {
    setLoading(true);
    try {
      const result = await subscriptionService.createSubscription(userId, plan, 'monthly', 0);
      if (result.success) {
        toast.success(`Free ${plan} plan assigned to user`);

        // Send email notification automatically
        try {
          const userDoc = allUsers.find(u => u.uid === userId);
          if (userDoc?.email) {
            // Send email in background (non-blocking)
            fetch('/api/send-automated-email', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                trigger: 'free_subscription_given',
                recipientEmail: userDoc.email,
                variables: {
                  name: userDoc.name || userDoc.email?.split('@')[0] || 'User',
                  email: userDoc.email,
                  plan: plan.charAt(0).toUpperCase() + plan.slice(1),
                  appUrl: process.env.NEXT_PUBLIC_APP_URL || window.location.origin,
                },
              }),
            }).catch((emailError: any) => {
              // Email sending failed, but this is non-critical
              console.warn('Could not send free subscription email notification:', emailError.message || 'Email service unavailable');
            });
          }
        } catch (emailError: any) {
          // Email sending failed, but this is non-critical - don't show as error
          console.warn('Could not send free subscription email notification:', emailError.message || 'Email service unavailable');
        }

        loadAllUsers();
      } else {
        toast.error(result.error || 'Failed to assign plan');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign plan');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <div className="h-10 w-64 bg-gray-200 rounded animate-pulse mb-2" />
            <div className="h-6 w-96 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="pb-3">
                  <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-16 bg-gray-200 rounded animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>You don't have permission to access this panel.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold flex items-center gap-3">
                <Crown className="h-10 w-10 text-yellow-500" />
                Super Admin Panel
              </h1>
              <p className="text-gray-600 mt-2">Full system control and management</p>
            </div>
            <Button onClick={() => setShowCreateAdmin(true)}>
              <UserPlus className="h-4 w-4 mr-2" />
              Create Admin
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="border-l-4 border-l-blue-500 hover:shadow-lg transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
              <div className="p-2 rounded-lg bg-blue-100">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1">{stats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">All registered users</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500 hover:shadow-lg transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Admins</CardTitle>
              <div className="p-2 rounded-lg bg-purple-100">
                <Crown className="h-5 w-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1 text-purple-600">{stats.totalAdmins}</div>
              <p className="text-xs text-muted-foreground">Administrative users</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500 hover:shadow-lg transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Staff</CardTitle>
              <div className="p-2 rounded-lg bg-green-100">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1 text-green-600">{stats.totalStaff}</div>
              <p className="text-xs text-muted-foreground">Staff members</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-gray-500 hover:shadow-lg transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Customers</CardTitle>
              <div className="p-2 rounded-lg bg-gray-100">
                <Users className="h-5 w-5 text-gray-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-1 text-gray-600">{stats.totalCustomers}</div>
              <p className="text-xs text-muted-foreground">Customer accounts</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/features')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Feature Management
              </CardTitle>
              <CardDescription>Enable/disable app features</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/content')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Content Management
              </CardTitle>
              <CardDescription>Manage branding & content</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/logs')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                System Logs
              </CardTitle>
              <CardDescription>View activity & logs</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/subscriptions')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Manage Subscriptions
              </CardTitle>
              <CardDescription>Change prices, manage features</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/free-subscription')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-green-600" />
                Free Subscription
              </CardTitle>
              <CardDescription>Enable/disable free plan and control features</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/subscription-visibility')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-blue-600" />
                Plan Visibility
              </CardTitle>
              <CardDescription>Control which plans users can see and their features</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/subscription-limits')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-600" />
                Subscription Limits
              </CardTitle>
              <CardDescription>Set staff member limits for each subscription plan</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/invoice-themes')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-purple-600" />
                Invoice Themes
              </CardTitle>
              <CardDescription>Choose from 100+ invoice themes and control which are available</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/settings')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                System Settings
              </CardTitle>
              <CardDescription>Configure app settings</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/analytics')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Analytics
              </CardTitle>
              <CardDescription>View system analytics</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/backup')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Google Drive Backup
              </CardTitle>
              <CardDescription>Connect and manage backups</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/remote-settings')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Remote Settings
              </CardTitle>
              <CardDescription>Manage app settings remotely</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/promo-codes')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5" />
                Promo Codes
              </CardTitle>
              <CardDescription>Create and manage promo codes</CardDescription>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/subscription-features')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Manage Features
              </CardTitle>
              <CardDescription>Add, remove, lock/unlock features</CardDescription>
            </CardHeader>
          </Card>


          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/system-health')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                System Health
              </CardTitle>
              <CardDescription>Monitor system performance</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/database')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Database Management
              </CardTitle>
              <CardDescription>Manage Firestore collections</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/maintenance')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5" />
                Maintenance Mode
              </CardTitle>
              <CardDescription>Control maintenance mode</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/user-activity')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                User Activity
              </CardTitle>
              <CardDescription>Monitor user actions and activities</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/bulk-operations')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Bulk Operations
              </CardTitle>
              <CardDescription>Perform bulk actions on users</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/notifications')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>Create and send notifications</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/super-admin-settings')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-yellow-500" />
                Super Admin Settings
              </CardTitle>
              <CardDescription>Change super admin email or password</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/revenue')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                Revenue Dashboard
              </CardTitle>
              <CardDescription>Track revenue and subscriptions</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/email-templates')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Templates
              </CardTitle>
              <CardDescription>Create and manage email templates</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/email-campaigns')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-purple-600" />
                Email Campaigns
              </CardTitle>
              <CardDescription>Create and manage bulk email campaigns</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/scheduled-emails')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-blue-600" />
                Scheduled Emails
              </CardTitle>
              <CardDescription>Schedule emails to be sent later</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/bulk-email')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-green-600" />
                Bulk Email Sender
              </CardTitle>
              <CardDescription>Send emails to multiple recipients at once</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/audit-logs')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                Audit Logs
              </CardTitle>
              <CardDescription>Security and administrative action logs</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/integrations')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plug className="h-5 w-5 text-purple-600" />
                Integrations
              </CardTitle>
              <CardDescription>Connect with third-party services</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/cache-management')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="h-5 w-5 text-orange-600" />
                Cache Management
              </CardTitle>
              <CardDescription>Clear and manage application caches</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/app-version')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-blue-600" />
                App Version
              </CardTitle>
              <CardDescription>Manage app version and updates</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/user-roles')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                User Roles & Permissions
              </CardTitle>
              <CardDescription>Manage roles and permissions</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/advanced-analytics')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-green-600" />
                Advanced Analytics
              </CardTitle>
              <CardDescription>Comprehensive business insights</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/workflows')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Workflow className="h-5 w-5 text-purple-600" />
                Automation Workflows
              </CardTitle>
              <CardDescription>Create automated workflows</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/campaigns')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-pink-600" />
                Marketing Campaigns
              </CardTitle>
              <CardDescription>Create and manage campaigns</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/webhooks')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Webhook className="h-5 w-5 text-indigo-600" />
                Webhooks
              </CardTitle>
              <CardDescription>Manage webhook endpoints</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/data-export')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-blue-600" />
                Data Export
              </CardTitle>
              <CardDescription>Export data from collections</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/data-import')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-green-600" />
                Data Import
              </CardTitle>
              <CardDescription>Import data from JSON files</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/financial')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                Financial Management
              </CardTitle>
              <CardDescription>Track revenue, expenses, and profits</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/templates')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Templates
              </CardTitle>
              <CardDescription>Manage document and message templates</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/security-settings')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-red-600" />
                Security Settings
              </CardTitle>
              <CardDescription>Configure security and authentication</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/performance')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                Performance Monitoring
              </CardTitle>
              <CardDescription>Real-time system performance metrics</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/backup-restore')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5 text-blue-600" />
                Backup & Restore
              </CardTitle>
              <CardDescription>Manage system backups and restore data</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/invoices')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Invoice Management
              </CardTitle>
              <CardDescription>Create, edit, and manage invoices for all users</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/global-settings')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-600" />
                Global App Settings
              </CardTitle>
              <CardDescription>Configure branding, currency, payments, and more</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/error-logs')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Error Logging & Monitoring
              </CardTitle>
              <CardDescription>Monitor errors, view logs, and configure alerts</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/email-system')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-blue-600" />
                Email System Tools
              </CardTitle>
              <CardDescription>Manage email providers, templates, and settings</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/payment-controls')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-green-600" />
                Payment & Subscription Controls
              </CardTitle>
              <CardDescription>Manage payments, subscriptions, and pricing</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/feature-flags')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ToggleLeft className="h-5 w-5 text-blue-600" />
                App Feature Control
              </CardTitle>
              <CardDescription>Enable/disable features with rollout control</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/database-tools')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-blue-600" />
                Database Tools
              </CardTitle>
              <CardDescription>Backup, restore, cleanup, and optimize database</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/seed-data')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sprout className="h-5 w-5 text-green-600" />
                Seed Data
              </CardTitle>
              <CardDescription>Initialize Firestore with default system data</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/security-controls')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-red-600" />
                Security Controls
              </CardTitle>
              <CardDescription>Configure security policies and access controls</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/ads')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="h-5 w-5 text-cyan-600" />
                Ads Management
              </CardTitle>
              <CardDescription>Manage advertisements and subscription-based visibility</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/system-tools')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-blue-600" />
                System Tools
              </CardTitle>
              <CardDescription>Clear cache, restart servers, manage maintenance</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/developer-sandbox')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="h-5 w-5 text-purple-600" />
                Developer Sandbox
              </CardTitle>
              <CardDescription>Test APIs, preview UI, manage developer tools</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/no-code-builder')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-purple-600" />
                No-Code Builder
              </CardTitle>
              <CardDescription>Full control over your app without coding</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/white-label')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-purple-600" />
                White Label
              </CardTitle>
              <CardDescription>Remove branding and customize your app</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/ai-automation')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                AI Automation & Auto-Fix
              </CardTitle>
              <CardDescription>Intelligent error detection, automatic fixes, and smart recommendations</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/local-ai')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-indigo-600" />
                Local AI System
              </CardTitle>
              <CardDescription>Train and control your local AI that learns from all your data automatically</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/ai-configuration')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                AI Configuration
              </CardTitle>
              <CardDescription>Configure AI behavior, auto-generation, and personalization</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/database-editor')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-green-600" />
                Database Editor
              </CardTitle>
              <CardDescription>Add custom fields to clients, invoices, and projects</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/integrations')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plug className="h-5 w-5 text-blue-600" />
                Integrations
              </CardTitle>
              <CardDescription>Connect and manage third-party services</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/domain-ssl')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-600" />
                Domain & SSL
              </CardTitle>
              <CardDescription>Manage custom domains and SSL certificates</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/addons')}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Package className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <CardTitle>Add-ons Marketplace</CardTitle>
                  <CardDescription>Manage app marketplace and add-ons</CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/header-footer')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layout className="h-5 w-5 text-purple-600" />
                Header & Footer Builder
              </CardTitle>
              <CardDescription>Customize navigation, logo, and footer</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/email-automation')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-blue-600" />
                Email Automation
              </CardTitle>
              <CardDescription>Manage automated emails (welcome, marketing, notifications)</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/landing-pages')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layout className="h-5 w-5 text-blue-600" />
                Landing Page Builder
              </CardTitle>
              <CardDescription>Build homepage, pricing, features, contact, and about pages</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/announcements')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-orange-600" />
                Announcements
              </CardTitle>
              <CardDescription>Post alerts, updates, maintenance notices, and feature releases</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/file-access-rules')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileLock className="h-5 w-5 text-red-600" />
                File Access Rules
              </CardTitle>
              <CardDescription>Define who can see shared files, expiry links, and permissions</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/addons')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-purple-600" />
                App Marketplace
              </CardTitle>
              <CardDescription>Install and manage add-ons to extend functionality</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/download-links')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DownloadIcon className="h-5 w-5 text-green-600" />
                Download Links
              </CardTitle>
              <CardDescription>Manage download links for desktop, mobile, and extensions</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/trusted-partners')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                Trusted Partners
              </CardTitle>
              <CardDescription>Manage company logos displayed in the "Trusted By" section</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/trusted-partners">
                <Button variant="outline" className="w-full">
                  <Image className="h-4 w-4 mr-2" />
                  Manage Partners
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/guides')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-green-600" />
                Learning Center Guides
              </CardTitle>
              <CardDescription>Manage guides, tutorials, and learning resources</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/guides">
                <Button variant="outline" className="w-full">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Manage Guides
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/blog')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Blog Management
              </CardTitle>
              <CardDescription>Create and manage blog articles with images</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/blog">
                <Button variant="outline" className="w-full">
                  <FileText className="h-4 w-4 mr-2" />
                  Manage Blog
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/contact-messages')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-green-600" />
                Contact Messages
              </CardTitle>
              <CardDescription>View and manage messages from the contact form</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/contact-messages">
                <Button variant="outline" className="w-full">
                  <Mail className="h-4 w-4 mr-2" />
                  View Messages
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/video-demo')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5 text-purple-600" />
                Video Demo
              </CardTitle>
              <CardDescription>Manage the YouTube video displayed on the homepage</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/activity-monitor')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                Activity Monitor
              </CardTitle>
              <CardDescription>Monitor all system activities and user actions</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => router.push('/admin/user-insights')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-purple-600" />
                User Insights
              </CardTitle>
              <CardDescription>Comprehensive analytics and insights for all users</CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Download Links Preview */}
        <Card className="mt-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <DownloadIcon className="h-5 w-5 text-green-600" />
                  Active Download Links
                </CardTitle>
                <CardDescription>Download links currently visible on the homepage</CardDescription>
              </div>
              <Button variant="outline" onClick={() => router.push('/admin/download-links')}>
                Manage Links
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <DownloadLinksPreview />
          </CardContent>
        </Card>

        {/* Users List */}
        {allUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Users Found"
            description="There are no users in the system yet. Users will appear here once they register."
          />
        ) : (
          <DataTable
            data={allUsers}
            columns={[
              {
                key: 'name',
                label: 'User',
                sortable: true,
                render: (value, user) => (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold shadow-md">
                      {user.email?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <p className="font-semibold">{user.name || user.email || 'Unknown'}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'role',
                label: 'Role',
                sortable: true,
                render: (value, user) => {
                  if (user.isSuperAdmin || user.role === 'super_admin') {
                    return <StatusBadge status="success" label="👑 Super Admin" />;
                  }
                  if (user.role === 'admin') {
                    return <StatusBadge status="active" label="Admin" />;
                  }
                  if (user.role === 'staff') {
                    return <StatusBadge status="pending" label="Staff" />;
                  }
                  return <StatusBadge status="inactive" label="Customer" />;
                },
              },
              {
                key: 'suspended',
                label: 'Status',
                sortable: true,
                render: (value, user) => (
                  user.suspended ? (
                    <StatusBadge status="error" label="Suspended" />
                  ) : (
                    <StatusBadge status="success" label="Active" />
                  )
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                render: (value, user) => (
                  <div className="flex items-center gap-2">
                    {!(user.isSuperAdmin || user.role === 'super_admin') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedUser(user);
                          setShowUserActions(true);
                        }}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Actions
                      </Button>
                    )}
                    {isSuperAdmin && (user.role === 'admin' || user.isAdmin) && !(user.isSuperAdmin || user.role === 'super_admin') && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveAdmin(user);
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove Admin
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
            searchable={true}
            searchPlaceholder="Search users by name or email..."
            emptyMessage="No users found"
            onRowClick={(user) => {
              if (!(user.isSuperAdmin || user.role === 'super_admin')) {
                setSelectedUser(user);
                setShowUserActions(true);
              }
            }}
            pageSize={10}
          />
        )}

        {/* Create Admin Modal */}
        {showCreateAdmin && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Create Admin User</CardTitle>
                <CardDescription>
                  Create a new admin account. The admin can then activate their account at /init-admin
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Email</Label>
                  <Input
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="admin@example.com"
                  />
                </div>
                <div>
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Min 6 characters"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setShowCreateAdmin(false);
                      setNewAdminEmail('');
                      setNewAdminPassword('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button className="flex-1" onClick={handleCreateAdmin}>
                    Create
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* User Actions Modal */}
        {showUserActions && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>User Actions</CardTitle>
                <CardDescription>{selectedUser.email}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label>Change Role</Label>
                  <div className="flex gap-2 mt-2">
                    {['admin', 'staff', 'customer'].map((role) => (
                      <Button
                        key={role}
                        variant={selectedUser.role === role ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleUpdateRole(selectedUser.uid, role)}
                      >
                        {role}
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Subscription (Free Plans)</Label>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {['free', 'basic', 'standard', 'premium'].map((plan) => (
                      <Button
                        key={plan}
                        variant="outline"
                        size="sm"
                        onClick={() => handleGiveFreePlan(selectedUser.uid, plan as SubscriptionPlan)}
                      >
                        <Gift className="h-4 w-4 mr-1" />
                        Give {plan}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t">
                  {selectedUser.suspended ? (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        handleReactivateUser(selectedUser.uid);
                        setShowUserActions(false);
                      }}
                    >
                      <Unlock className="h-4 w-4 mr-1" />
                      Reactivate
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        handleSuspendUser(selectedUser.uid);
                        setShowUserActions(false);
                      }}
                    >
                      <Lock className="h-4 w-4 mr-1" />
                      Suspend
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      setUserToDelete(selectedUser.uid);
                      setDeleteConfirmOpen(true);
                      setShowUserActions(false);
                      setSelectedUser(null);
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setShowUserActions(false);
                    setSelectedUser(null);
                  }}
                >
                  Close
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <ConfirmationDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
          title="Delete User"
          description="Are you sure you want to delete this user? This action cannot be undone and will permanently remove all user data."
          confirmLabel="Delete User"
          cancelLabel="Cancel"
          variant="destructive"
          onConfirm={confirmDeleteUser}
        />
      </div>
    </div>
  );
}

