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

    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    if (!user) {
      toast.error('Sign in to create an admin account');
      return;
    }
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
          Authorization: `Bearer ${await user.getIdToken()}`,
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
        setShowUserActions(false);
        setSelectedUser(null);
        await loadAllUsers();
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
            <Button onClick={() => setShowCreateAdmin(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              Create admin
            </Button>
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

      <Dialog open={showCreateAdmin} onOpenChange={(open) => {
        setShowCreateAdmin(open);
        if (!open) {
          setNewAdminEmail('');
          setNewAdminPassword('');
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create admin</DialogTitle>
            <DialogDescription>Create an account with administrator access.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            void handleCreateAdmin();
          }}>
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input id="admin-email" type="email" autoComplete="off" required value={newAdminEmail} onChange={(event) => setNewAdminEmail(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Temporary password</Label>
              <Input id="admin-password" type="password" autoComplete="new-password" required minLength={6} value={newAdminPassword} onChange={(event) => setNewAdminPassword(event.target.value)} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => {
                setShowCreateAdmin(false);
                setNewAdminEmail('');
                setNewAdminPassword('');
              }}>Cancel</Button>
              <Button type="submit">Create admin</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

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
                {['admin', 'staff', 'customer'].map((role) => (
                  <Button key={role} variant={selectedUser.role === role ? 'default' : 'outline'} size="sm" className="capitalize"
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
              {(selectedUser.role === 'admin' || selectedUser.isAdmin) && (
                <Button variant="outline" onClick={() => handleRemoveAdmin(selectedUser)}>Remove admin access</Button>
              )}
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

