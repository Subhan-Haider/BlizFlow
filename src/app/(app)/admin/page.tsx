
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FeaturesTab } from "@/components/admin/FeaturesTab";
import { ContentTab } from "@/components/admin/ContentTab";
import { PromoCodesTab } from "@/components/admin/PromoCodesTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { InvoiceThemesTab } from "@/components/admin/InvoiceThemesTab";
import { SubscriptionsTab } from "@/components/admin/SubscriptionsTab";
import { FreeSubscriptionTab } from "@/components/admin/FreeSubscriptionTab";

import { SubscriptionVisibilityTab } from "@/components/admin/SubscriptionVisibilityTab";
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

                <Tabs defaultValue="users" className="w-full">
          <TabsList className="mb-6 flex flex-wrap gap-2 h-auto p-1 bg-muted rounded-xl">
            <TabsTrigger value="users" className="rounded-lg">Users & Roles</TabsTrigger>
            <TabsTrigger value="features" className="rounded-lg">Features</TabsTrigger>
            <TabsTrigger value="content" className="rounded-lg">Content</TabsTrigger>
            <TabsTrigger value="promo-codes" className="rounded-lg">Promo Codes</TabsTrigger>
            <TabsTrigger value="subscriptions" className="rounded-lg">Subscriptions</TabsTrigger>
            <TabsTrigger value="free-subscription" className="rounded-lg">Free Tier</TabsTrigger>
            <TabsTrigger value="plan-visibility" className="rounded-lg">Plan Visibility</TabsTrigger>

            <TabsTrigger value="themes" className="rounded-lg">Invoice Themes</TabsTrigger>
            <TabsTrigger value="settings" className="rounded-lg">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6 m-0">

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

                  </TabsContent>

          <TabsContent value="features" className="m-0">
            <FeaturesTab user={user} />
          </TabsContent>
          <TabsContent value="content" className="m-0">
            <ContentTab user={user} />
          </TabsContent>
          <TabsContent value="promo-codes" className="m-0">
            <PromoCodesTab user={user} />
          </TabsContent>
          <TabsContent value="subscriptions" className="m-0">
            <SubscriptionsTab user={user} />
          </TabsContent>
          <TabsContent value="free-subscription" className="m-0">
            <FreeSubscriptionTab user={user} />
          </TabsContent>
          <TabsContent value="plan-visibility" className="m-0">
            <SubscriptionVisibilityTab user={user} />
          </TabsContent>

          <TabsContent value="themes" className="m-0">
            <InvoiceThemesTab user={user} />
          </TabsContent>
          <TabsContent value="settings" className="m-0">
            <SettingsTab user={user} />
          </TabsContent>
        </Tabs>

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

