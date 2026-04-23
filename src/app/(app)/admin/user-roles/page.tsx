'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, doc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Shield, Plus, Edit, Trash2, Save, X } from 'lucide-react';

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isDefault: boolean;
  createdAt: any;
}

export default function UserRolesPage() {
  const { user } = useUser();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: [] as string[],
  });

  const allPermissions = [
    'users.read', 'users.create', 'users.update', 'users.delete',
    'products.read', 'products.create', 'products.update', 'products.delete',
    'invoices.read', 'invoices.create', 'invoices.update', 'invoices.delete',
    'orders.read', 'orders.create', 'orders.update', 'orders.delete',
    'customers.read', 'customers.create', 'customers.update', 'customers.delete',
    'reports.read', 'reports.export',
    'settings.read', 'settings.update',
    'analytics.read',
    'backup.read', 'backup.create', 'backup.restore',
    'admin.read', 'admin.create', 'admin.update', 'admin.delete',
  ];

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    setLoading(true);
    try {
      const rolesRef = collection(db, 'userRoles');
      const q = query(rolesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const rolesData: Role[] = [];
      snapshot.forEach((doc) => {
        rolesData.push({
          id: doc.id,
          ...doc.data(),
        } as Role);
      });
      
      setRoles(rolesData);
    } catch (error: any) {
      console.error('Error loading roles:', error);
      toast.error('Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Role name is required');
      return;
    }

    try {
      const roleData = {
        ...formData,
        createdAt: editingId ? roles.find(r => r.id === editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'userRoles', editingId), roleData);
        toast.success('Role updated successfully');
      } else {
        const newDoc = doc(collection(db, 'userRoles'));
        await setDoc(newDoc, roleData);
        toast.success('Role created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      setFormData({ name: '', description: '', permissions: [] });
      loadRoles();
    } catch (error: any) {
      toast.error('Failed to save role');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this role?')) return;

    try {
      await deleteDoc(doc(db, 'userRoles', id));
      toast.success('Role deleted successfully');
      loadRoles();
    } catch (error: any) {
      toast.error('Failed to delete role');
    }
  };

  const startEdit = (role: Role) => {
    setEditingId(role.id);
    setFormData({
      name: role.name,
      description: role.description,
      permissions: role.permissions || [],
    });
    setShowCreate(true);
  };

  const togglePermission = (permission: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission],
    }));
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Shield className="h-10 w-10 text-blue-600" />
              User Roles & Permissions
            </h1>
            <p className="text-gray-600 mt-2">Manage user roles and permissions</p>
          </div>
          <Button onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            setFormData({ name: '', description: '', permissions: [] });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Role
          </Button>
        </div>

        {showCreate && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Role' : 'Create New Role'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Role Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Manager, Editor, Viewer"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this role can do..."
                  rows={3}
                />
              </div>
              <div>
                <Label>Permissions</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 p-4 border rounded-lg max-h-64 overflow-y-auto">
                  {allPermissions.map(permission => (
                    <label key={permission} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(permission)}
                        onChange={() => togglePermission(permission)}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{permission}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                  setFormData({ name: '', description: '', permissions: [] });
                }}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-3 text-center py-8">Loading roles...</div>
          ) : roles.length === 0 ? (
            <div className="col-span-3 text-center py-8 text-gray-500">No roles found. Create your first role.</div>
          ) : (
            roles.map((role) => (
              <Card key={role.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{role.name}</CardTitle>
                    {role.isDefault && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Default</span>
                    )}
                  </div>
                  <CardDescription>{role.description || 'No description'}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Permissions ({role.permissions?.length || 0}):</p>
                    <div className="flex flex-wrap gap-1">
                      {role.permissions?.slice(0, 5).map(perm => (
                        <span key={perm} className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {perm}
                        </span>
                      ))}
                      {role.permissions?.length > 5 && (
                        <span className="text-xs text-gray-500">+{role.permissions.length - 5} more</span>
                      )}
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button variant="outline" size="sm" onClick={() => startEdit(role)}>
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      {!role.isDefault && (
                        <Button variant="outline" size="sm" onClick={() => handleDelete(role.id)}>
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

