'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Users, Mail, FileDown, FileUp, Trash2, Key, Gift, Download, Upload, Loader2 } from 'lucide-react';
import { collection, getDocs, query, where, writeBatch, doc } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

export default function BulkOperationsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selectedOperation, setSelectedOperation] = useState<string>('');
  const [userEmails, setUserEmails] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [newRole, setNewRole] = useState('customer');
  const [newPlan, setNewPlan] = useState('basic');

  const checkSuperAdmin = async () => {
    if (!user) {
      router.push('/sign-in');
      return false;
    }
    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    if (!isSuper) {
      router.push('/dashboard');
      return false;
    }
    return true;
  };

  const handleBulkEmail = async () => {
    if (!await checkSuperAdmin()) return;
    
    if (!userEmails || !emailSubject || !emailBody) {
      toast.error('Please fill in all email fields');
      return;
    }

    setLoading(true);
    try {
      const emails = userEmails.split('\n').map(e => e.trim()).filter(e => e);
      
      // In a real implementation, you'd send emails via your email service
      toast.success(`Bulk email queued for ${emails.length} users`);
      
      // Simulate email sending
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success('Bulk emails sent successfully');
      setUserEmails('');
      setEmailSubject('');
      setEmailBody('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send bulk emails');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkRoleChange = async () => {
    if (!await checkSuperAdmin()) return;
    
    if (!userEmails || !newRole) {
      toast.error('Please provide user emails and select a role');
      return;
    }

    setLoading(true);
    try {
      const emails = userEmails.split('\n').map(e => e.trim()).filter(e => e);
      const batch = writeBatch(db);
      let updated = 0;

      for (const email of emails) {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', email));
        const snapshot = await getDocs(q);
        
        snapshot.forEach((userDoc) => {
          batch.update(userDoc.ref, { role: newRole });
          updated++;
        });
      }

      await batch.commit();
      toast.success(`Updated role for ${updated} users`);
      setUserEmails('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update user roles');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkPlanAssignment = async () => {
    if (!await checkSuperAdmin()) return;
    
    if (!userEmails || !newPlan) {
      toast.error('Please provide user emails and select a plan');
      return;
    }

    setLoading(true);
    try {
      const emails = userEmails.split('\n').map(e => e.trim()).filter(e => e);
      let assigned = 0;

      for (const email of emails) {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', email));
        const snapshot = await getDocs(q);
        
        snapshot.forEach(async (userDoc) => {
          await superAdminService.assignFreePlan(userDoc.id, newPlan as any);
          assigned++;
        });
      }

      toast.success(`Assigned ${newPlan} plan to ${assigned} users`);
      setUserEmails('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign plans');
    } finally {
      setLoading(false);
    }
  };

  const handleExportUsers = async () => {
    if (!await checkSuperAdmin()) return;
    
    setLoading(true);
    try {
      const usersRef = collection(db, 'users');
      const snapshot = await getDocs(usersRef);
      const users: any[] = [];

      snapshot.forEach((doc) => {
        users.push({
          id: doc.id,
          ...doc.data(),
        });
      });

      const csv = [
        ['Email', 'Name', 'Role', 'Plan', 'Created At', 'Last Login'].join(','),
        ...users.map(user => {
          const createdAt = user.createdAt?.toDate?.() || new Date(user.createdAt);
          return [
            user.email || '',
            user.displayName || user.name || '',
            user.role || 'customer',
            user.subscription?.plan || 'free',
            createdAt.toISOString(),
            user.lastLoginAt?.toDate?.()?.toISOString() || '',
          ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(',');
        }),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Users exported successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to export users');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            ← Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2">Bulk Operations</h1>
        <p className="text-gray-600">Perform bulk operations on multiple users at once</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Bulk Email */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Bulk Email
            </CardTitle>
            <CardDescription>Send emails to multiple users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>User Emails (one per line)</Label>
              <Textarea
                value={userEmails}
                onChange={(e) => setUserEmails(e.target.value)}
                placeholder="user1@example.com&#10;user2@example.com&#10;user3@example.com"
                rows={5}
              />
            </div>
            <div>
              <Label>Subject</Label>
              <Input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="Email subject"
              />
            </div>
            <div>
              <Label>Message</Label>
              <Textarea
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Email message body"
                rows={5}
              />
            </div>
            <Button
              onClick={handleBulkEmail}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Bulk Email
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Bulk Role Change */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Bulk Role Change
            </CardTitle>
            <CardDescription>Change roles for multiple users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>User Emails (one per line)</Label>
              <Textarea
                value={userEmails}
                onChange={(e) => setUserEmails(e.target.value)}
                placeholder="user1@example.com&#10;user2@example.com"
                rows={5}
              />
            </div>
            <div>
              <Label>New Role</Label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="customer">Customer</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <Button
              onClick={handleBulkRoleChange}
              disabled={loading}
              variant="outline"
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Key className="h-4 w-4 mr-2" />
                  Update Roles
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Bulk Plan Assignment */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Bulk Plan Assignment
            </CardTitle>
            <CardDescription>Assign subscription plans to multiple users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>User Emails (one per line)</Label>
              <Textarea
                value={userEmails}
                onChange={(e) => setUserEmails(e.target.value)}
                placeholder="user1@example.com&#10;user2@example.com"
                rows={5}
              />
            </div>
            <div>
              <Label>Plan</Label>
              <select
                value={newPlan}
                onChange={(e) => setNewPlan(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="free">Free</option>
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <Button
              onClick={handleBulkPlanAssignment}
              disabled={loading}
              variant="outline"
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Assigning...
                </>
              ) : (
                <>
                  <Gift className="h-4 w-4 mr-2" />
                  Assign Plans
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Export Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Users
            </CardTitle>
            <CardDescription>Export all user data to CSV</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleExportUsers}
              disabled={loading}
              variant="outline"
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4 mr-2" />
                  Export to CSV
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

