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
import { toast } from 'sonner';
import {
  FileLock,
  Plus,
  Trash2,
  Edit,
  Save,
  Users,
  Clock,
  Download,
  Eye,
  EyeOff,
} from 'lucide-react';

interface FileAccessRule {
  id: string;
  fileName: string;
  filePath: string;
  allowedUsers: string[]; // User IDs or emails
  allowedRoles: string[]; // 'admin', 'premium', 'free', etc.
  expiryDate?: string;
  maxDownloads?: number;
  currentDownloads: number;
  requireAuth: boolean;
  allowDownload: boolean;
  allowView: boolean;
  createdAt: string;
}

export default function FileAccessRulesPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<FileAccessRule[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    fileName: '',
    filePath: '',
    allowedUsers: [] as string[],
    allowedRoles: [] as string[],
    expiryDate: '',
    maxDownloads: 0,
    requireAuth: true,
    allowDownload: true,
    allowView: true,
  });

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    try {
      const rulesRef = collection(db, 'fileAccessRules');
      const q = query(rulesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const rulesData: FileAccessRule[] = [];
      snapshot.forEach((doc) => {
        rulesData.push({
          id: doc.id,
          ...doc.data(),
        } as FileAccessRule);
      });
      
      setRules(rulesData);
    } catch (error: any) {
      console.error('Error loading rules:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveRule = async () => {
    if (!formData.fileName || !formData.filePath) {
      toast.error('File name and path are required');
      return;
    }

    setSaving(true);
    try {
      const ruleData: FileAccessRule = {
        id: editingId || '',
        fileName: formData.fileName,
        filePath: formData.filePath,
        allowedUsers: formData.allowedUsers,
        allowedRoles: formData.allowedRoles,
        expiryDate: formData.expiryDate || undefined,
        maxDownloads: formData.maxDownloads || undefined,
        currentDownloads: editingId ? rules.find(r => r.id === editingId)?.currentDownloads || 0 : 0,
        requireAuth: formData.requireAuth,
        allowDownload: formData.allowDownload,
        allowView: formData.allowView,
        createdAt: editingId ? rules.find(r => r.id === editingId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'fileAccessRules', editingId), ruleData);
        toast.success('Rule updated');
      } else {
        const newDoc = doc(collection(db, 'fileAccessRules'));
        await setDoc(newDoc, { ...ruleData, id: newDoc.id });
        toast.success('Rule created');
      }

      setShowForm(false);
      setEditingId(null);
      setFormData({
        fileName: '',
        filePath: '',
        allowedUsers: [],
        allowedRoles: [],
        expiryDate: '',
        maxDownloads: 0,
        requireAuth: true,
        allowDownload: true,
        allowView: true,
      });
      loadRules();
    } catch (error: any) {
      toast.error('Failed to save rule');
    } finally {
      setSaving(false);
    }
  };

  const deleteRule = async (id: string) => {
    if (!confirm('Delete this access rule?')) return;

    try {
      await deleteDoc(doc(db, 'fileAccessRules', id));
      toast.success('Rule deleted');
      loadRules();
    } catch (error: any) {
      toast.error('Failed to delete rule');
    }
  };

  const roles = ['admin', 'premium', 'free', 'staff', 'customer'];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading file access rules...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <FileLock className="h-10 w-10 text-red-600" />
              File Access Rules
            </h1>
            <p className="text-gray-600 mt-2">Define who can see shared files, expiry links, and download permissions</p>
          </div>
          <Button onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setFormData({
              fileName: '',
              filePath: '',
              allowedUsers: [],
              allowedRoles: [],
              expiryDate: '',
              maxDownloads: 0,
              requireAuth: true,
              allowDownload: true,
              allowView: true,
            });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Rule
          </Button>
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Access Rule' : 'Create New Access Rule'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>File Name *</Label>
                  <Input
                    value={formData.fileName}
                    onChange={(e) => setFormData({ ...formData, fileName: e.target.value })}
                    placeholder="document.pdf"
                  />
                </div>
                <div>
                  <Label>File Path *</Label>
                  <Input
                    value={formData.filePath}
                    onChange={(e) => setFormData({ ...formData, filePath: e.target.value })}
                    placeholder="/files/documents/document.pdf"
                  />
                </div>
                <div>
                  <Label>Expiry Date (Optional)</Label>
                  <Input
                    type="datetime-local"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Max Downloads (0 = unlimited)</Label>
                  <Input
                    type="number"
                    value={formData.maxDownloads}
                    onChange={(e) => setFormData({ ...formData, maxDownloads: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
              </div>
              <div>
                <Label>Allowed Roles</Label>
                <div className="grid grid-cols-5 gap-2 mt-2">
                  {roles.map(role => (
                    <label key={role} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.allowedRoles.includes(role)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({ ...formData, allowedRoles: [...formData.allowedRoles, role] });
                          } else {
                            setFormData({ ...formData, allowedRoles: formData.allowedRoles.filter(r => r !== role) });
                          }
                        }}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{role}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label>Allowed Users (comma-separated emails or user IDs)</Label>
                <Input
                  value={formData.allowedUsers.join(', ')}
                  onChange={(e) => setFormData({
                    ...formData,
                    allowedUsers: e.target.value.split(',').map(s => s.trim()).filter(s => s),
                  })}
                  placeholder="user1@example.com, user2@example.com"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Require Authentication</Label>
                  <Switch
                    checked={formData.requireAuth}
                    onCheckedChange={(checked) => setFormData({ ...formData, requireAuth: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Allow Download</Label>
                  <Switch
                    checked={formData.allowDownload}
                    onCheckedChange={(checked) => setFormData({ ...formData, allowDownload: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Allow View</Label>
                  <Switch
                    checked={formData.allowView}
                    onCheckedChange={(checked) => setFormData({ ...formData, allowView: checked })}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={saveRule} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Rule'}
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
            <CardTitle>Access Rules ({rules.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {rules.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No access rules yet. Create your first rule.</div>
            ) : (
              <div className="space-y-4">
                {rules.map((rule) => (
                  <div key={rule.id} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold">{rule.fileName}</h3>
                        <p className="text-sm text-gray-500">{rule.filePath}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(rule.id);
                            setFormData({
                              fileName: rule.fileName,
                              filePath: rule.filePath,
                              allowedUsers: rule.allowedUsers,
                              allowedRoles: rule.allowedRoles,
                              expiryDate: rule.expiryDate || '',
                              maxDownloads: rule.maxDownloads || 0,
                              requireAuth: rule.requireAuth,
                              allowDownload: rule.allowDownload,
                              allowView: rule.allowView,
                            });
                            setShowForm(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteRule(rule.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                      {rule.allowedRoles.length > 0 && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                          Roles: {rule.allowedRoles.join(', ')}
                        </span>
                      )}
                      {rule.allowedUsers.length > 0 && (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded">
                          Users: {rule.allowedUsers.length}
                        </span>
                      )}
                      {rule.expiryDate && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded">
                          Expires: {new Date(rule.expiryDate).toLocaleDateString()}
                        </span>
                      )}
                      {rule.maxDownloads && (
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded">
                          Downloads: {rule.currentDownloads}/{rule.maxDownloads}
                        </span>
                      )}
                      {rule.requireAuth && (
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded">Auth Required</span>
                      )}
                      {rule.allowDownload && (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded flex items-center gap-1">
                          <Download className="h-3 w-3" /> Download
                        </span>
                      )}
                      {rule.allowView && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded flex items-center gap-1">
                          <Eye className="h-3 w-3" /> View
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

