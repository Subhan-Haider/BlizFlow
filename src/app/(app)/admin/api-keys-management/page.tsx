'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import aiApiFailoverService, { ApiKeyConfig } from '@/services/aiApiFailoverService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Key,
  Plus,
  Edit,
  Trash2,
  ArrowLeft,
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  AlertCircle,
  TrendingUp,
  Settings
} from 'lucide-react';
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function ApiKeysManagementPage() {
  const { user } = useUser();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiKeys, setApiKeys] = useState<ApiKeyConfig[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>('gemini');
  const [showDialog, setShowDialog] = useState(false);
  const [editingKey, setEditingKey] = useState<ApiKeyConfig | null>(null);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});

  const providers = [
    { value: 'gemini', label: 'Google Gemini' },
    { value: 'openrouter', label: 'OpenRouter' },
    { value: 'openai', label: 'OpenAI (ChatGPT)' },
    { value: 'claude', label: 'Claude (Anthropic)' },
    { value: 'anthropic', label: 'Anthropic' },
  ];

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin && !loading) {
      loadApiKeys();
    }
  }, [isSuperAdmin, selectedProvider, loading]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const isAdmin = await superAdminService.isSuperAdmin(user.uid);
      setIsSuperAdmin(isAdmin);
      if (!isAdmin) {
        toast.error('Access denied. Super admin only.');
      }
    } catch (error) {
      console.error('Error checking super admin:', error);
      setIsSuperAdmin(false);
    } finally {
      setLoading(false);
    }
  };

  const loadApiKeys = async () => {
    try {
      const keys = await aiApiFailoverService.getApiKeys(selectedProvider, false);
      setApiKeys(keys);
    } catch (error: any) {
      // Suppress permission errors in console (they're handled gracefully by the service)
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        console.error('Error loading API keys:', error);
      }
      // Only show toast for non-permission errors
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        toast.error('Failed to load API keys');
      }
      // Set empty array on any error (service already returns empty array for permission errors)
      setApiKeys([]);
    }
  };

  const handleAddKey = () => {
    setEditingKey({
      provider: selectedProvider as any,
      apiKey: '',
      name: '',
      enabled: true,
      priority: apiKeys.length + 1,
      usageCount: 0,
      errorCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    setShowDialog(true);
  };

  const handleEditKey = (key: ApiKeyConfig) => {
    setEditingKey({ ...key });
    setShowDialog(true);
  };

  const handleSaveKey = async () => {
    if (!editingKey) return;

    if (!editingKey.name || !editingKey.apiKey) {
      toast.error('Name and API key are required');
      return;
    }

    try {
      const keyData = {
        ...editingKey,
        updatedAt: serverTimestamp(),
        createdAt: editingKey.id ? undefined : serverTimestamp(),
      };

      if (editingKey.id) {
        // Update existing
        await updateDoc(
          doc(db, 'systemSettings', 'api', 'apiKeys', editingKey.id),
          keyData
        );
        toast.success('API key updated successfully');
      } else {
        // Create new
        await addDoc(
          collection(db, 'systemSettings', 'api', 'apiKeys'),
          keyData
        );
        toast.success('API key added successfully');
      }

      // Clear cache
      aiApiFailoverService.clearCache();

      setShowDialog(false);
      setEditingKey(null);
      loadApiKeys();
    } catch (error: any) {
      console.error('Error saving API key:', error);
      toast.error('Failed to save API key: ' + (error.message || 'Unknown error'));
    }
  };

  const handleDeleteKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to delete this API key?')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'systemSettings', 'api', 'apiKeys', keyId));
      toast.success('API key deleted successfully');
      aiApiFailoverService.clearCache();
      loadApiKeys();
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      toast.error('Failed to delete API key: ' + (error.message || 'Unknown error'));
    }
  };

  const togglePasswordVisibility = (keyId: string) => {
    setShowPasswords(prev => ({
      ...prev,
      [keyId]: !prev[keyId],
    }));
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <p>Loading...</p>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">Super admin access required</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredKeys = apiKeys.filter(k => k.provider === selectedProvider);

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Dashboard
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Key className="h-8 w-8" />
          Multiple API Keys Management
        </h1>
        <p className="text-muted-foreground">
          Manage multiple API keys for automatic failover and load balancing
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Provider Selection</CardTitle>
          <CardDescription>Select an AI provider to manage its API keys</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedProvider} onValueChange={setSelectedProvider}>
            <SelectTrigger className="w-full max-w-md">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {providers.map(provider => (
                <SelectItem key={provider.value} value={provider.value}>
                  {provider.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">
          {providers.find(p => p.value === selectedProvider)?.label} API Keys
        </h2>
        <Button onClick={handleAddKey}>
          <Plus className="h-4 w-4 mr-2" />
          Add API Key
        </Button>
      </div>

      {
        filteredKeys.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Key className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No API keys configured for this provider</p>
              <Button onClick={handleAddKey}>
                <Plus className="h-4 w-4 mr-2" />
                Add First API Key
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredKeys.map((key) => (
              <Card key={key.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{key.name}</CardTitle>
                      <CardDescription className="mt-1">
                        Priority: {key.priority} • {key.enabled ? (
                          <Badge variant="default" className="ml-2">Enabled</Badge>
                        ) : (
                          <Badge variant="secondary" className="ml-2">Disabled</Badge>
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditKey(key)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteKey(key.id!)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">API Key</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        type={showPasswords[key.id!] ? 'text' : 'password'}
                        value={key.apiKey}
                        readOnly
                        className="font-mono text-xs"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => togglePasswordVisibility(key.id!)}
                      >
                        {showPasswords[key.id!] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="text-xs text-muted-foreground">Usage Count</Label>
                      <p className="font-semibold">{key.usageCount}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Error Count</Label>
                      <p className={`font-semibold ${key.errorCount > 5 ? 'text-red-500' : ''}`}>
                        {key.errorCount}
                      </p>
                    </div>
                    {key.maxUsage && (
                      <div className="col-span-2">
                        <Label className="text-xs text-muted-foreground">Usage Limit</Label>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">
                            {key.usageCount} / {key.maxUsage}
                          </p>
                          {key.usageCount >= key.maxUsage && (
                            <Badge variant="destructive">Limit Reached</Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {key.lastError && (
                    <div className="p-2 bg-red-50 dark:bg-red-950/20 rounded text-xs text-red-600 dark:text-red-400">
                      <strong>Last Error:</strong> {key.lastError}
                    </div>
                  )}

                  {key.lastUsed && (
                    <p className="text-xs text-muted-foreground">
                      Last used: {new Date(key.lastUsed).toLocaleString()}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )
      }

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingKey?.id ? 'Edit API Key' : 'Add API Key'}
            </DialogTitle>
            <DialogDescription>
              Configure API key settings for automatic failover
            </DialogDescription>
          </DialogHeader>

          {editingKey && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={editingKey.name}
                  onChange={(e) => setEditingKey({ ...editingKey, name: e.target.value })}
                  placeholder="e.g., Gemini Account 1, OpenRouter Backup"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  A friendly name to identify this API key
                </p>
              </div>

              <div>
                <Label htmlFor="apiKey">API Key *</Label>
                <Input
                  id="apiKey"
                  type={showPasswords[editingKey.id || 'new'] ? 'text' : 'password'}
                  value={editingKey.apiKey}
                  onChange={(e) => setEditingKey({ ...editingKey, apiKey: e.target.value })}
                  placeholder="Enter API key"
                />
                <div className="flex items-center gap-2 mt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => togglePasswordVisibility(editingKey.id || 'new')}
                  >
                    {showPasswords[editingKey.id || 'new'] ? (
                      <>
                        <EyeOff className="h-4 w-4 mr-2" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-2" />
                        Show
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Input
                    id="priority"
                    type="number"
                    value={editingKey.priority}
                    onChange={(e) => setEditingKey({ ...editingKey, priority: parseInt(e.target.value) || 1 })}
                    min={1}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Lower number = higher priority (used first)
                  </p>
                </div>

                <div>
                  <Label htmlFor="maxUsage">Usage Limit (Optional)</Label>
                  <Input
                    id="maxUsage"
                    type="number"
                    value={editingKey.maxUsage || ''}
                    onChange={(e) => setEditingKey({ ...editingKey, maxUsage: e.target.value ? parseInt(e.target.value) : undefined })}
                    placeholder="No limit"
                    min={0}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Maximum API calls before switching to next key
                  </p>
                </div>
              </div>

              {editingKey.accountId && (
                <div>
                  <Label htmlFor="accountId">Account ID (Optional)</Label>
                  <Input
                    id="accountId"
                    value={editingKey.accountId}
                    onChange={(e) => setEditingKey({ ...editingKey, accountId: e.target.value })}
                    placeholder="Account identifier"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Optional identifier for tracking which account this key belongs to
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="enabled">Enabled</Label>
                  <p className="text-xs text-muted-foreground">
                    Only enabled keys are used for API calls
                  </p>
                </div>
                <Switch
                  id="enabled"
                  checked={editingKey.enabled}
                  onCheckedChange={(checked) => setEditingKey({ ...editingKey, enabled: checked })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveKey}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div >
  );
}

