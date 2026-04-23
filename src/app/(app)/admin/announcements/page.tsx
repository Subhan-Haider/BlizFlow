'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Megaphone,
  Plus,
  Trash2,
  Edit,
  Save,
  AlertCircle,
  Eye,
  EyeOff,
  Info,
  CheckCircle,
  XCircle,
  Bell,
  Calendar,
} from 'lucide-react';

interface Announcement {
  id: string;
  type: 'alert' | 'update' | 'maintenance' | 'feature' | 'banner';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  visible: boolean;
  startDate?: string;
  endDate?: string;
  targetAudience?: 'all' | 'premium' | 'free';
  createdAt: string;
}

export default function AnnouncementsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: 'alert' as 'alert' | 'update' | 'maintenance' | 'feature' | 'banner',
    title: '',
    message: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    visible: true,
    startDate: '',
    endDate: '',
    targetAudience: 'all' as 'all' | 'premium' | 'free',
  });

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const loadAnnouncements = async () => {
    try {
      const announcementsRef = collection(db, 'announcements');
      const q = query(announcementsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const announcementsData: Announcement[] = [];
      snapshot.forEach((doc) => {
        announcementsData.push({
          id: doc.id,
          ...doc.data(),
        } as Announcement);
      });
      
      setAnnouncements(announcementsData);
    } catch (error: any) {
      console.error('Error loading announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveAnnouncement = async () => {
    if (!formData.title || !formData.message) {
      toast.error('Title and message are required');
      return;
    }

    setSaving(true);
    try {
      const announcementData: Announcement = {
        id: editingId || '',
        ...formData,
        createdAt: editingId ? announcements.find(a => a.id === editingId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'announcements', editingId), announcementData);
        toast.success('Announcement updated');
      } else {
        const newDoc = doc(collection(db, 'announcements'));
        await setDoc(newDoc, { ...announcementData, id: newDoc.id });
        toast.success('Announcement created');
      }

      setShowForm(false);
      setEditingId(null);
      setFormData({
        type: 'alert',
        title: '',
        message: '',
        priority: 'medium',
        visible: true,
        startDate: '',
        endDate: '',
        targetAudience: 'all',
      });
      loadAnnouncements();
    } catch (error: any) {
      toast.error('Failed to save announcement');
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (id: string, visible: boolean) => {
    try {
      await setDoc(doc(db, 'announcements', id), { visible: !visible }, { merge: true });
      toast.success(`Announcement ${!visible ? 'shown' : 'hidden'}`);
      loadAnnouncements();
    } catch (error: any) {
      toast.error('Failed to update announcement');
    }
  };

  const deleteAnnouncement = async (id: string) => {
    if (!confirm('Delete this announcement?')) return;

    try {
      await deleteDoc(doc(db, 'announcements', id));
      toast.success('Announcement deleted');
      loadAnnouncements();
    } catch (error: any) {
      toast.error('Failed to delete announcement');
    }
  };

  const announcementTypes = [
    { value: 'alert', label: 'Alert', icon: AlertCircle, color: 'red' },
    { value: 'update', label: 'Update', icon: Info, color: 'blue' },
    { value: 'maintenance', label: 'Maintenance', icon: Bell, color: 'orange' },
    { value: 'feature', label: 'New Feature', icon: CheckCircle, color: 'green' },
    { value: 'banner', label: 'Banner', icon: Megaphone, color: 'purple' },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading announcements...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Megaphone className="h-10 w-10 text-orange-600" />
              System Announcement Manager
            </h1>
            <p className="text-gray-600 mt-2">Post alerts, updates, maintenance notices, and feature releases</p>
          </div>
          <Button onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setFormData({
              type: 'alert',
              title: '',
              message: '',
              priority: 'medium',
              visible: true,
              startDate: '',
              endDate: '',
              targetAudience: 'all',
            });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Announcement
          </Button>
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Announcement' : 'Create New Announcement'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md mt-1"
                  >
                    {announcementTypes.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md mt-1"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <Label>Title *</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Announcement title"
                  />
                </div>
                <div>
                  <Label>Target Audience</Label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md mt-1"
                  >
                    <option value="all">All Users</option>
                    <option value="premium">Premium Users</option>
                    <option value="free">Free Users</option>
                  </select>
                </div>
                <div>
                  <Label>Start Date (Optional)</Label>
                  <Input
                    type="datetime-local"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>End Date (Optional)</Label>
                  <Input
                    type="datetime-local"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Message *</Label>
                <Textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  rows={5}
                  placeholder="Announcement message..."
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.visible}
                  onCheckedChange={(checked) => setFormData({ ...formData, visible: checked })}
                />
                <Label>Visible to Users</Label>
              </div>
              <div className="flex gap-2">
                <Button onClick={saveAnnouncement} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Announcement'}
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>All Announcements ({announcements.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {announcements.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No announcements yet. Create your first announcement.</div>
            ) : (
              <div className="space-y-4">
                {announcements.map((announcement) => {
                  const typeInfo = announcementTypes.find(t => t.value === announcement.type);
                  const Icon = typeInfo?.icon || AlertCircle;
                  return (
                    <div key={announcement.id} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Icon className={`h-5 w-5 text-${typeInfo?.color}-600`} />
                          <h3 className="font-semibold">{announcement.title}</h3>
                          <span className={`px-2 py-1 rounded text-xs ${
                            announcement.priority === 'high' ? 'bg-red-100 text-red-800' :
                            announcement.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {announcement.priority}
                          </span>
                          {announcement.visible ? (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Visible</span>
                          ) : (
                            <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">Hidden</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleVisibility(announcement.id, announcement.visible)}
                          >
                            {announcement.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingId(announcement.id);
                              setFormData({
                                type: announcement.type,
                                title: announcement.title,
                                message: announcement.message,
                                priority: announcement.priority,
                                visible: announcement.visible,
                                startDate: announcement.startDate || '',
                                endDate: announcement.endDate || '',
                                targetAudience: announcement.targetAudience || 'all',
                              });
                              setShowForm(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteAnnouncement(announcement.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{announcement.message}</p>
                      <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                        <span>Type: {typeInfo?.label}</span>
                        <span>•</span>
                        <span>Audience: {announcement.targetAudience}</span>
                        {announcement.startDate && (
                          <>
                            <span>•</span>
                            <span>Start: {new Date(announcement.startDate).toLocaleString()}</span>
                          </>
                        )}
                        {announcement.endDate && (
                          <>
                            <span>•</span>
                            <span>End: {new Date(announcement.endDate).toLocaleString()}</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

