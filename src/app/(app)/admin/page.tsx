'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FeaturesTab } from "@/components/admin/FeaturesTab";
import { ContentTab } from "@/components/admin/ContentTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { InvoiceThemesTab } from "@/components/admin/InvoiceThemesTab";

import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { StatusBadge } from '@/components/professional/StatusBadge';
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Users, Lock, Unlock, Trash2, UserPlus } from 'lucide-react';

export default function AdminPanelPage() {
  const { user } = useUser();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState<any[]>([]);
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

    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: 'user' | 'customer') => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        isAdmin: false,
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

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground sm:px-6" role="status">
        Loading administration…
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Access denied</CardTitle>
            <CardDescription>This panel is available to super admins.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
      <header className="mb-5">
        <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
      </header>

      <Tabs defaultValue="users" className="min-w-0">
        <TabsList aria-label="Administration sections" className="mb-5 flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1 sm:w-fit">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="themes">Invoice themes</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="m-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight">Users and roles</h2>
          </div>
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
                      <div className="h-10 w-10 rounded-full bg-emerald-100 flex shrink-0 items-center justify-center text-emerald-800 font-semibold dark:bg-emerald-950 dark:text-emerald-200">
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
                      return <StatusBadge status="success" label="Super admin" />;
                    }
                    return user.role === 'customer'
                      ? <StatusBadge status="inactive" label="Customer" />
                      : <StatusBadge status="active" label="User" />;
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
                          Manage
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
        </TabsContent>

        <TabsContent value="features" className="m-0">
          <FeaturesTab user={user} />
        </TabsContent>
        <TabsContent value="content" className="m-0">
          <ContentTab user={user} />
        </TabsContent>

        <TabsContent value="themes" className="m-0">
          <InvoiceThemesTab user={user} />
        </TabsContent>
        <TabsContent value="settings" className="m-0">
          <SettingsTab user={user} />
        </TabsContent>
      </Tabs>

      <Dialog open={showUserActions && Boolean(selectedUser)} onOpenChange={(open) => {
        setShowUserActions(open);
        if (!open) setSelectedUser(null);
      }}>
        {selectedUser && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Manage user</DialogTitle>
              <DialogDescription>{selectedUser.email}</DialogDescription>
            </DialogHeader>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Change role</legend>
              <div className="flex flex-wrap gap-2">
                {(['user', 'customer'] as const).map((role) => (
                  <Button key={role} variant={(selectedUser.role === 'customer' ? 'customer' : 'user') === role ? 'default' : 'outline'} size="sm" className="capitalize"
                    onClick={() => handleUpdateRole(selectedUser.uid, role)}>
                    {role}
                  </Button>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => {
                if (selectedUser.suspended) void handleReactivateUser(selectedUser.uid);
                else void handleSuspendUser(selectedUser.uid);
                setShowUserActions(false);
              }}>
                {selectedUser.suspended ? <><Unlock className="mr-2 h-4 w-4" /> Reactivate</> : <><Lock className="mr-2 h-4 w-4" /> Suspend</>}
              </Button>
              <Button variant="destructive" onClick={() => {
                setUserToDelete(selectedUser.uid);
                setShowUserActions(false);
                setSelectedUser(null);
                setDeleteConfirmOpen(true);
              }}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete user
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>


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
    </main>
  );
}

