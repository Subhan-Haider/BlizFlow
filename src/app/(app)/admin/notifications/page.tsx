'use client';

import { useState, useEffect } from 'react';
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
import { Bell, Send, Plus, Trash2, Edit, Users, Mail, MessageSquare } from 'lucide-react';
import { collection, getDocs, addDoc, deleteDoc, doc, query, orderBy, where } from 'firebase/firestore';
import { db } from '@/firebase';
import PushService from '@/services/pushNotificationService';
import Link from 'next/link';

interface NotificationTemplate {
  id?: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  target: 'all' | 'customers' | 'staff' | 'admins' | 'specific';
  targetUsers?: string[];
  scheduled?: boolean;
  scheduledAt?: string;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState<NotificationTemplate>({
    title: '',
    message: '',
    type: 'info',
    target: 'all',
    createdAt: new Date().toISOString(),
  });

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

    if (!isSuper) {
      router.push('/dashboard');
    } else {
      setLoading(false);
      loadTemplates();
    }
  };

  const loadTemplates = async () => {
    try {
      const templatesRef = collection(db, 'notificationTemplates');
      const q = query(templatesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const templatesList: NotificationTemplate[] = [];

      snapshot.forEach((doc) => {
        templatesList.push({
          id: doc.id,
          ...doc.data(),
        } as NotificationTemplate);
      });

      setTemplates(templatesList);
    } catch (error) {
      console.log('Templates collection not found');
      setTemplates([]);
    }
  };

  const handleCreateTemplate = async () => {
    if (!formData.title || !formData.message) {
      toast.error('Please fill in title and message');
      return;
    }

    try {
      const templatesRef = collection(db, 'notificationTemplates');
      await addDoc(templatesRef, formData);
      toast.success('Notification template created');
      setShowCreateModal(false);
      setFormData({
        title: '',
        message: '',
        type: 'info',
        target: 'all',
        createdAt: new Date().toISOString(),
      });
      loadTemplates();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create template');
    }
  };

  const handleSendNotification = async (template: NotificationTemplate) => {
    setLoading(true);
    try {
      const usersRef = collection(db, 'users');
      let q;

      switch (template.target) {
        case 'all':
          q = query(usersRef);
          break;
        case 'customers':
          q = query(usersRef, where('role', '==', 'customer'));
          break;
        case 'staff':
          q = query(usersRef, where('role', '==', 'staff'));
          break;
        case 'admins':
          q = query(usersRef, where('role', 'in', ['admin', 'super_admin']));
          break;
        case 'specific':
          if (template.targetUsers && template.targetUsers.length > 0) {
            q = query(usersRef, where('__name__', 'in', template.targetUsers));
          } else {
            toast.error('No specific users targeted');
            setLoading(false);
            return;
          }
          break;
        default:
          q = query(usersRef);
      }

      const userSnapshot = await getDocs(q);
      const userIds = userSnapshot.docs.map(doc => doc.id);

      if (userIds.length === 0) {
        toast.info('No users found in targeted audience');
        setLoading(false);
        return;
      }

      // Send notifications to all target users
      const sendPromises = userIds.map(userId =>
        PushService.sendNotification({
          userId,
          title: template.title,
          body: template.message,
          icon: '/logo.png',
          url: '/dashboard', // Default redirect
          tag: 'admin-broadcast',
          requireInteraction: true
        })
      );

      await Promise.all(sendPromises);

      toast.success(`Broadcasting to ${userIds.length} users...`);
    } catch (error: any) {
      console.error('Send notification error:', error);
      toast.error(error.message || 'Failed to send notification');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      await deleteDoc(doc(db, 'notificationTemplates', id));
      toast.success('Template deleted');
      loadTemplates();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete template');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Bell className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            ← Back to Admin Panel
          </Button>
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Notification Management</h1>
            <p className="text-gray-600">Create and send notifications to users</p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </div>
      </div>

      {/* Create Template Modal */}
      {showCreateModal && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create Notification Template</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Notification title"
              />
            </div>
            <div>
              <Label>Message</Label>
              <Textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Notification message"
                rows={4}
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="error">Error</option>
                </select>
              </div>
              <div>
                <Label>Target Audience</Label>
                <select
                  value={formData.target}
                  onChange={(e) => setFormData({ ...formData, target: e.target.value as any })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="all">All Users</option>
                  <option value="customers">Customers</option>
                  <option value="staff">Staff</option>
                  <option value="admins">Admins</option>
                  <option value="specific">Specific Users</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreateTemplate} className="flex-1">
                Create Template
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowCreateModal(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Templates List */}
      <div className="grid gap-4">
        {templates.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No notification templates yet</p>
            </CardContent>
          </Card>
        ) : (
          templates.map((template) => (
            <Card key={template.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{template.title}</CardTitle>
                    <CardDescription className="mt-1">
                      Target: {template.target} • Type: {template.type}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleSendNotification(template)}
                      variant="outline"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleDeleteTemplate(template.id!)}
                      variant="outline"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700">{template.message}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

