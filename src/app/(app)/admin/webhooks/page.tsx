'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, doc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Webhook, Plus, TestTube, Trash2, Edit, Save, X, CheckCircle2, XCircle } from 'lucide-react';

interface WebhookConfig {
  id: string;
  name: string;
  url: string;
  events: string[];
  secret?: string;
  enabled: boolean;
  createdAt: any;
}

export default function WebhooksPage() {
  const { user } = useUser();
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    events: [] as string[],
    secret: '',
    enabled: true,
  });

  const availableEvents = [
    'user.created',
    'user.updated',
    'user.deleted',
    'subscription.created',
    'subscription.updated',
    'subscription.cancelled',
    'payment.success',
    'payment.failed',
    'invoice.created',
    'invoice.paid',
    'order.created',
    'order.updated',
  ];

  useEffect(() => {
    loadWebhooks();
  }, []);

  const loadWebhooks = async () => {
    setLoading(true);
    try {
      const webhooksRef = collection(db, 'webhooks');
      const q = query(webhooksRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const webhooksData: WebhookConfig[] = [];
      snapshot.forEach((doc) => {
        webhooksData.push({
          id: doc.id,
          ...doc.data(),
        } as WebhookConfig);
      });
      
      setWebhooks(webhooksData);
    } catch (error: any) {
      console.error('Error loading webhooks:', error);
      toast.error('Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.url.trim()) {
      toast.error('Name and URL are required');
      return;
    }

    try {
      const webhookData = {
        ...formData,
        createdAt: editingId ? webhooks.find(w => w.id === editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'webhooks', editingId), webhookData);
        toast.success('Webhook updated successfully');
      } else {
        const newDoc = doc(collection(db, 'webhooks'));
        await setDoc(newDoc, webhookData);
        toast.success('Webhook created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      setFormData({ name: '', url: '', events: [], secret: '', enabled: true });
      loadWebhooks();
    } catch (error: any) {
      toast.error('Failed to save webhook');
    }
  };

  const testWebhook = async (webhook: WebhookConfig) => {
    toast.info('Testing webhook...');
    try {
      const response = await fetch('/api/admin/test-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: webhook.url, secret: webhook.secret }),
      });
      
      if (response.ok) {
        toast.success('Webhook test successful!');
      } else {
        toast.error('Webhook test failed');
      }
    } catch (error) {
      toast.error('Failed to test webhook');
    }
  };

  const toggleEvent = (event: string) => {
    setFormData(prev => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter(e => e !== event)
        : [...prev.events, event],
    }));
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Webhook className="h-10 w-10 text-indigo-600" />
              Webhooks
            </h1>
            <p className="text-gray-600 mt-2">Manage webhook endpoints and events</p>
          </div>
          <Button onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            setFormData({ name: '', url: '', events: [], secret: '', enabled: true });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Webhook
          </Button>
        </div>

        {showCreate && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Webhook' : 'Create New Webhook'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Webhook Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Payment Notifications"
                />
              </div>
              <div>
                <Label>Webhook URL *</Label>
                <Input
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://example.com/webhook"
                  type="url"
                />
              </div>
              <div>
                <Label>Secret Key (optional)</Label>
                <Input
                  value={formData.secret}
                  onChange={(e) => setFormData({ ...formData, secret: e.target.value })}
                  placeholder="Webhook secret for verification"
                  type="password"
                />
              </div>
              <div>
                <Label>Events</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 p-4 border rounded-lg max-h-64 overflow-y-auto">
                  {availableEvents.map(event => (
                    <label key={event} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.events.includes(event)}
                        onChange={() => toggleEvent(event)}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{event}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.enabled}
                  onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                />
                <Label>Enabled</Label>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                }}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 text-center py-8">Loading webhooks...</div>
          ) : webhooks.length === 0 ? (
            <div className="col-span-2 text-center py-8 text-gray-500">No webhooks found. Create your first webhook.</div>
          ) : (
            webhooks.map((webhook) => (
              <Card key={webhook.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{webhook.name}</CardTitle>
                    {webhook.enabled ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                  <CardDescription className="font-mono text-xs break-all">{webhook.url}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm"><strong>Events:</strong> {webhook.events?.length || 0}</p>
                    <div className="flex flex-wrap gap-1">
                      {webhook.events?.slice(0, 3).map(event => (
                        <span key={event} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {event}
                        </span>
                      ))}
                      {webhook.events?.length > 3 && (
                        <span className="text-xs text-gray-500">+{webhook.events.length - 3} more</span>
                      )}
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button variant="outline" size="sm" onClick={() => testWebhook(webhook)}>
                        <TestTube className="h-4 w-4 mr-1" />
                        Test
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {
                        setEditingId(webhook.id);
                        setFormData({
                          name: webhook.name,
                          url: webhook.url,
                          events: webhook.events || [],
                          secret: webhook.secret || '',
                          enabled: webhook.enabled,
                        });
                        setShowCreate(true);
                      }}>
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {
                        deleteDoc(doc(db, 'webhooks', webhook.id));
                        toast.success('Webhook deleted');
                        loadWebhooks();
                      }}>
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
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

