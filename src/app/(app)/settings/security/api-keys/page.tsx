'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Key, Plus, Trash2, Copy, Eye, EyeOff, Calendar, Shield, Edit2, X } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';

export default function APIKeysPage() {
  // API Keys are now free for all users
  return <APIKeysContent />;
}

function APIKeysContent() {
  const { user } = useUser();
  const { data: apiKeys, loading } = useCollection(
    user ? `users/${user.uid}/apiKeys` : null,
    { limitCount: 50 }
  );
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyPermissions, setNewKeyPermissions] = useState<string[]>([]);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<any | null>(null);
  const [editKeyName, setEditKeyName] = useState('');
  const [editKeyPermissions, setEditKeyPermissions] = useState<string[]>([]);
  const [viewingKey, setViewingKey] = useState<any | null>(null);

  const permissions = [
    { id: 'read', label: 'Read' },
    { id: 'write', label: 'Write' },
    { id: 'delete', label: 'Delete' },
    { id: 'admin', label: 'Admin' },
  ];

  const generateAPIKey = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let key = 'bliz_';
    for (let i = 0; i < 32; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  };

  const handleCreateKey = async () => {
    if (!user || !newKeyName.trim()) {
      toast.error('Please enter a key name');
      return;
    }

    if (newKeyPermissions.length === 0) {
      toast.error('Please select at least one permission');
      return;
    }

    try {
      const apiKey = generateAPIKey();
      const hashedKey = btoa(apiKey); // Simple encoding, in production use proper hashing

      await addDoc(collection(db, 'users', user.uid, 'apiKeys'), {
        name: newKeyName,
        keyHash: hashedKey,
        permissions: newKeyPermissions,
        createdAt: new Date(),
        lastUsed: null,
        active: true,
      });

      setGeneratedKey(apiKey);
      setNewKeyName('');
      setNewKeyPermissions([]);
      toast.success('API key created successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create API key');
    }
  };

  const handleDeleteKey = async (keyId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'apiKeys', keyId));
      toast.success('API key deleted successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete API key');
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'apiKeys', keyId), {
        active: false,
        revokedAt: new Date(),
      });
      toast.success('API key revoked successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to revoke API key');
    }
  };

  const handleEditKey = (key: any) => {
    setEditingKey(key);
    setEditKeyName(key.name);
    setEditKeyPermissions(key.permissions || []);
  };

  const handleUpdateKey = async () => {
    if (!user || !editingKey || !editKeyName.trim()) {
      toast.error('Please enter a key name');
      return;
    }

    if (editKeyPermissions.length === 0) {
      toast.error('Please select at least one permission');
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid, 'apiKeys', editingKey.id), {
        name: editKeyName,
        permissions: editKeyPermissions,
        updatedAt: new Date(),
      });
      toast.success('API key updated successfully');
      setEditingKey(null);
      setEditKeyName('');
      setEditKeyPermissions([]);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update API key');
    }
  };

  const handleViewKey = (key: any) => {
    setViewingKey(key);
  };

  const maskKeyHash = (keyHash: string) => {
    if (!keyHash) return 'N/A';
    // Show first 8 and last 8 characters, mask the rest
    if (keyHash.length <= 16) return '••••••••';
    return `${keyHash.substring(0, 8)}${'•'.repeat(keyHash.length - 16)}${keyHash.substring(keyHash.length - 8)}`;
  };

  const handleCopyKey = async (key: string) => {
    try {
      // Check if Clipboard API is available (requires HTTPS or localhost)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(key);
        toast.success('API key copied to clipboard');
      } else {
        // Fallback for older browsers or non-HTTPS contexts
        const textArea = document.createElement('textarea');
        textArea.value = key;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          const successful = document.execCommand('copy');
          if (successful) {
            toast.success('API key copied to clipboard');
          } else {
            throw new Error('Copy command failed');
          }
        } catch (err) {
          toast.error('Failed to copy. Please copy manually.');
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (error: any) {
      console.error('Failed to copy to clipboard:', error);
      toast.error('Failed to copy. Please copy manually.');
    }
  };

  const toggleKeyVisibility = (keyId: string) => {
    setVisibleKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(keyId)) {
        newSet.delete(keyId);
      } else {
        newSet.add(keyId);
      }
      return newSet;
    });
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">API Keys</h1>
          <p className="text-muted-foreground">Manage your API keys for programmatic access</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create API Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New API Key</DialogTitle>
              <DialogDescription>Generate a new API key for programmatic access</DialogDescription>
            </DialogHeader>
            {generatedKey ? (
              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-yellow-800 mb-2">
                    ⚠️ Save this key now! You won't be able to see it again.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-white p-2 rounded border font-mono text-sm">
                      {generatedKey}
                    </code>
                    <Button
                      size="sm"
                      onClick={() => handleCopyKey(generatedKey)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={() => {
                    setGeneratedKey(null);
                    setShowCreateDialog(false);
                  }}
                >
                  Done
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="keyName">Key Name *</Label>
                  <Input
                    id="keyName"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="e.g., Production API Key"
                  />
                </div>
                <div>
                  <Label>Permissions *</Label>
                  <div className="space-y-2 mt-2">
                    {permissions.map((perm) => (
                      <div key={perm.id} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={perm.id}
                          checked={newKeyPermissions.includes(perm.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewKeyPermissions([...newKeyPermissions, perm.id]);
                            } else {
                              setNewKeyPermissions(newKeyPermissions.filter(p => p !== perm.id));
                            }
                          }}
                          className="rounded"
                        />
                        <Label htmlFor={perm.id} className="cursor-pointer">
                          {perm.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
                <Button onClick={handleCreateKey} className="w-full">
                  Generate API Key
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your API Keys</CardTitle>
          <CardDescription>Manage and monitor your API keys</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading...</p>
            </div>
          ) : !apiKeys || apiKeys.length === 0 ? (
            <div className="text-center py-8">
              <Key className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No API keys found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {apiKeys.map((key: any) => (
                <div key={key.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <Key className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{key.name}</span>
                        {key.active ? (
                          <Badge className="bg-green-500">Active</Badge>
                        ) : (
                          <Badge variant="destructive">Revoked</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          Permissions: {key.permissions?.join(', ') || 'None'}
                        </span>
                        {key.createdAt && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Created: {new Date(key.createdAt.toDate?.() || key.createdAt).toLocaleDateString()}
                          </span>
                        )}
                        {key.lastUsed && (
                          <span>
                            Last used: {new Date(key.lastUsed.toDate?.() || key.lastUsed).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewKey(key)}
                        title="View API Key Details"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      {key.active && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditKey(key)}
                            title="Edit Permissions"
                          >
                            <Edit2 className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" title="Revoke API Key">
                                Revoke
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Revoke API Key?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will immediately revoke access for this API key. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleRevokeKey(key.id)}>
                                  Revoke Key
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            title="Delete API Key"
                            className="border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete API Key?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete this API key. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => handleDeleteKey(key.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete Key
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Key Dialog */}
      <Dialog open={!!editingKey} onOpenChange={(open) => !open && setEditingKey(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit API Key</DialogTitle>
            <DialogDescription>Update the name and permissions for this API key</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="editKeyName">Key Name *</Label>
              <Input
                id="editKeyName"
                value={editKeyName}
                onChange={(e) => setEditKeyName(e.target.value)}
                placeholder="e.g., Production API Key"
              />
            </div>
            <div>
              <Label>Permissions *</Label>
              <div className="space-y-2 mt-2">
                {permissions.map((perm) => (
                  <div key={perm.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={`edit-${perm.id}`}
                      checked={editKeyPermissions.includes(perm.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setEditKeyPermissions([...editKeyPermissions, perm.id]);
                        } else {
                          setEditKeyPermissions(editKeyPermissions.filter(p => p !== perm.id));
                        }
                      }}
                      className="rounded"
                    />
                    <Label htmlFor={`edit-${perm.id}`} className="cursor-pointer">
                      {perm.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setEditingKey(null);
                  setEditKeyName('');
                  setEditKeyPermissions([]);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateKey} className="flex-1">
                Update Key
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Key Dialog */}
      <Dialog open={!!viewingKey} onOpenChange={(open) => !open && setViewingKey(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>API Key Details</DialogTitle>
            <DialogDescription>View detailed information about this API key</DialogDescription>
          </DialogHeader>
          {viewingKey && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Key Name</Label>
                <p className="text-lg font-semibold mt-1">{viewingKey.name}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                <div className="mt-1">
                  {viewingKey.active ? (
                    <Badge className="bg-green-500">Active</Badge>
                  ) : (
                    <Badge variant="destructive">Revoked</Badge>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">Key Hash</Label>
                <div className="mt-1 p-3 bg-muted rounded-lg">
                  <code className="text-sm font-mono break-all">
                    {maskKeyHash(viewingKey.keyHash || '')}
                  </code>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  ⚠️ For security reasons, the full API key cannot be displayed. Only the key hash is stored.
                </p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">Permissions</Label>
                <div className="mt-1 flex flex-wrap gap-2">
                  {viewingKey.permissions && viewingKey.permissions.length > 0 ? (
                    viewingKey.permissions.map((perm: string) => (
                      <Badge key={perm} variant="outline">
                        {perm}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">No permissions</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Created</Label>
                  <p className="text-sm mt-1">
                    {viewingKey.createdAt
                      ? new Date(viewingKey.createdAt.toDate?.() || viewingKey.createdAt).toLocaleString()
                      : 'N/A'}
                  </p>
                </div>
                {viewingKey.lastUsed && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Last Used</Label>
                    <p className="text-sm mt-1">
                      {new Date(viewingKey.lastUsed.toDate?.() || viewingKey.lastUsed).toLocaleString()}
                    </p>
                  </div>
                )}
                {viewingKey.revokedAt && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Revoked</Label>
                    <p className="text-sm mt-1">
                      {new Date(viewingKey.revokedAt.toDate?.() || viewingKey.revokedAt).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => setViewingKey(null)}
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

