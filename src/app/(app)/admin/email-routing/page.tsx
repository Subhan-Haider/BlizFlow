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
  Mail,
  Forward,
  Clock,
  Globe,
  Plus,
  Trash2,
  Save,
  Settings,
} from 'lucide-react';

interface EmailRoute {
  id: string;
  emailType: 'invoice' | 'support' | 'otp' | 'welcome' | 'passwordReset' | 'notification' | 'marketing';
  primaryRecipient: string;
  forwardTo?: string[];
  cc?: string[];
  bcc?: string[];
  enabled: boolean;
}

interface NotificationRule {
  id: string;
  type: 'time' | 'country';
  condition: string;
  action: string;
  enabled: boolean;
}

export default function EmailRoutingPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('email');
  
  const [emailRoutes, setEmailRoutes] = useState<EmailRoute[]>([]);
  const [notificationRules, setNotificationRules] = useState<NotificationRule[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load email routes
      const routesRef = collection(db, 'emailRoutes');
      const routesSnapshot = await getDocs(routesRef);
      const routes: EmailRoute[] = [];
      routesSnapshot.forEach((doc) => {
        routes.push({ id: doc.id, ...doc.data() } as EmailRoute);
      });
      setEmailRoutes(routes);

      // Load notification rules
      const rulesRef = collection(db, 'notificationRules');
      const rulesSnapshot = await getDocs(rulesRef);
      const rules: NotificationRule[] = [];
      rulesSnapshot.forEach((doc) => {
        rules.push({ id: doc.id, ...doc.data() } as NotificationRule);
      });
      setNotificationRules(rules);
    } catch (error: any) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveEmailRoute = async (route: EmailRoute) => {
    try {
      if (route.id) {
        await setDoc(doc(db, 'emailRoutes', route.id), route);
      } else {
        const newDoc = doc(collection(db, 'emailRoutes'));
        await setDoc(newDoc, { ...route, id: newDoc.id });
      }
      toast.success('Email route saved');
      loadData();
    } catch (error: any) {
      toast.error('Failed to save email route');
    }
  };

  const saveNotificationRule = async (rule: NotificationRule) => {
    try {
      if (rule.id) {
        await setDoc(doc(db, 'notificationRules', rule.id), rule);
      } else {
        const newDoc = doc(collection(db, 'notificationRules'));
        await setDoc(newDoc, { ...rule, id: newDoc.id });
      }
      toast.success('Notification rule saved');
      loadData();
    } catch (error: any) {
      toast.error('Failed to save notification rule');
    }
  };

  const emailTypes = [
    { value: 'invoice', label: 'Invoice Emails' },
    { value: 'support', label: 'Support Emails' },
    { value: 'otp', label: 'OTP Emails' },
    { value: 'welcome', label: 'Welcome Emails' },
    { value: 'passwordReset', label: 'Password Reset' },
    { value: 'notification', label: 'Notifications' },
    { value: 'marketing', label: 'Marketing Emails' },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading email routing...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Mail className="h-10 w-10 text-blue-600" />
            Email + Notification Routing
          </h1>
          <p className="text-gray-600 mt-2">Configure email forwarding and notification rules</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b">
          <button
            onClick={() => setActiveTab('email')}
            className={`px-4 py-2 border-b-2 transition-colors ${
              activeTab === 'email'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Email Routing
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`px-4 py-2 border-b-2 transition-colors ${
              activeTab === 'notifications'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Notification Rules
          </button>
        </div>

        {/* Email Routing Tab */}
        {activeTab === 'email' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Email Routing Rules</CardTitle>
                    <CardDescription>Configure where different email types are sent</CardDescription>
                  </div>
                  <Button onClick={() => {
                    const newRoute: EmailRoute = {
                      id: '',
                      emailType: 'invoice',
                      primaryRecipient: '',
                      forwardTo: [],
                      cc: [],
                      bcc: [],
                      enabled: true,
                    };
                    setEmailRoutes([...emailRoutes, newRoute]);
                  }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Route
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {emailRoutes.map((route, index) => (
                  <Card key={route.id || index}>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <select
                          value={route.emailType}
                          onChange={(e) => {
                            const updated = emailRoutes.map(r =>
                              r.id === route.id ? { ...r, emailType: e.target.value as any } : r
                            );
                            setEmailRoutes(updated);
                          }}
                          className="px-3 py-2 border rounded-md"
                        >
                          {emailTypes.map(type => (
                            <option key={type.value} value={type.value}>{type.label}</option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={route.enabled}
                            onCheckedChange={(checked) => {
                              const updated = emailRoutes.map(r =>
                                r.id === route.id ? { ...r, enabled: checked } : r
                              );
                              setEmailRoutes(updated);
                            }}
                          />
                          <Label>Enabled</Label>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEmailRoutes(emailRoutes.filter(r => r.id !== route.id));
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <Label>Primary Recipient</Label>
                        <Input
                          value={route.primaryRecipient}
                          onChange={(e) => {
                            const updated = emailRoutes.map(r =>
                              r.id === route.id ? { ...r, primaryRecipient: e.target.value } : r
                            );
                            setEmailRoutes(updated);
                          }}
                          placeholder="email@example.com"
                        />
                      </div>
                      <div>
                        <Label>Forward To (comma-separated)</Label>
                        <Input
                          value={route.forwardTo?.join(', ') || ''}
                          onChange={(e) => {
                            const updated = emailRoutes.map(r =>
                              r.id === route.id ? { ...r, forwardTo: e.target.value.split(',').map(s => s.trim()).filter(s => s) } : r
                            );
                            setEmailRoutes(updated);
                          }}
                          placeholder="accountant@example.com, team@example.com"
                        />
                        <p className="text-xs text-gray-500 mt-1">e.g., Forward invoice emails to accountant</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>CC (comma-separated)</Label>
                          <Input
                            value={route.cc?.join(', ') || ''}
                            onChange={(e) => {
                              const updated = emailRoutes.map(r =>
                                r.id === route.id ? { ...r, cc: e.target.value.split(',').map(s => s.trim()).filter(s => s) } : r
                              );
                              setEmailRoutes(updated);
                            }}
                            placeholder="cc@example.com"
                          />
                        </div>
                        <div>
                          <Label>BCC (comma-separated)</Label>
                          <Input
                            value={route.bcc?.join(', ') || ''}
                            onChange={(e) => {
                              const updated = emailRoutes.map(r =>
                                r.id === route.id ? { ...r, bcc: e.target.value.split(',').map(s => s.trim()).filter(s => s) } : r
                              );
                              setEmailRoutes(updated);
                            }}
                            placeholder="bcc@example.com"
                          />
                        </div>
                      </div>
                      <Button onClick={() => saveEmailRoute(route)} size="sm">
                        <Save className="h-4 w-4 mr-2" />
                        Save Route
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Notification Rules Tab */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Notification Rules</CardTitle>
                    <CardDescription>Time-based and country-based notification rules</CardDescription>
                  </div>
                  <Button onClick={() => {
                    const newRule: NotificationRule = {
                      id: '',
                      type: 'time',
                      condition: '',
                      action: '',
                      enabled: true,
                    };
                    setNotificationRules([...notificationRules, newRule]);
                  }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Rule
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {notificationRules.map((rule, index) => (
                  <Card key={rule.id || index}>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <select
                          value={rule.type}
                          onChange={(e) => {
                            const updated = notificationRules.map(r =>
                              r.id === rule.id ? { ...r, type: e.target.value as any } : r
                            );
                            setNotificationRules(updated);
                          }}
                          className="px-3 py-2 border rounded-md"
                        >
                          <option value="time">Time-Based</option>
                          <option value="country">Country-Based</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={rule.enabled}
                            onCheckedChange={(checked) => {
                              const updated = notificationRules.map(r =>
                                r.id === rule.id ? { ...r, enabled: checked } : r
                              );
                              setNotificationRules(updated);
                            }}
                          />
                          <Label>Enabled</Label>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setNotificationRules(notificationRules.filter(r => r.id !== rule.id));
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <Label>Condition</Label>
                        <Input
                          value={rule.condition}
                          onChange={(e) => {
                            const updated = notificationRules.map(r =>
                              r.id === rule.id ? { ...r, condition: e.target.value } : r
                            );
                            setNotificationRules(updated);
                          }}
                          placeholder={rule.type === 'time' ? 'e.g., 9:00 AM - 5:00 PM EST' : 'e.g., US, CA, UK'}
                        />
                      </div>
                      <div>
                        <Label>Action</Label>
                        <Input
                          value={rule.action}
                          onChange={(e) => {
                            const updated = notificationRules.map(r =>
                              r.id === rule.id ? { ...r, action: e.target.value } : r
                            );
                            setNotificationRules(updated);
                          }}
                          placeholder="e.g., Send notification only during business hours"
                        />
                      </div>
                      <Button onClick={() => saveNotificationRule(rule)} size="sm">
                        <Save className="h-4 w-4 mr-2" />
                        Save Rule
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
