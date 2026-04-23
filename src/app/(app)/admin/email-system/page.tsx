'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Mail, Send, Settings, CheckCircle, XCircle, Clock, Eye, AlertCircle, Plus, Trash2, Save, X } from 'lucide-react';

interface EmailProvider {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
}

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  variables: string[];
}

interface EmailLog {
  id: string;
  to: string;
  subject: string;
  status: 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced' | 'opened';
  provider: string;
  timestamp: any;
  error?: string;
}

export default function EmailSystemPage() {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState('test');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [testEmail, setTestEmail] = useState({
    to: '',
    subject: 'Test Email',
    body: 'This is a test email from the admin panel.',
  });

  const [providers, setProviders] = useState<EmailProvider[]>([
    { id: 'smtp', name: 'SMTP', enabled: true, priority: 1 },
    { id: 'sendgrid', name: 'SendGrid', enabled: false, priority: 2 },
    { id: 'mailgun', name: 'Mailgun', enabled: false, priority: 3 },
  ]);

  const [emailLimits, setEmailLimits] = useState({
    enabled: false,
    dailyLimit: 100,
    hourlyLimit: 10,
    perUserLimit: 50,
  });

  const [spamProtection, setSpamProtection] = useState({
    enabled: true,
    maxAttempts: 5,
    blockDuration: 60, // minutes
    blockedIPs: [] as string[],
  });

  const [templates, setTemplates] = useState<EmailTemplate[]>([
    {
      id: 'welcome',
      name: 'Welcome Email',
      subject: 'Welcome to {{appName}}!',
      body: 'Hi {{userName}},\n\nWelcome to {{appName}}! We\'re excited to have you on board.',
      variables: ['appName', 'userName'],
    },
    {
      id: 'otp',
      name: 'OTP Email',
      subject: 'Your verification code',
      body: 'Hi,\n\nYour verification code is: {{otpCode}}\n\nThis code will expire in {{expiryMinutes}} minutes.',
      variables: ['otpCode', 'expiryMinutes'],
    },
    {
      id: 'invoice',
      name: 'Invoice Email',
      subject: 'Invoice {{invoiceNumber}}',
      body: 'Hi {{customerName}},\n\nPlease find your invoice attached.\n\nTotal: {{total}}\nDue Date: {{dueDate}}',
      variables: ['invoiceNumber', 'customerName', 'total', 'dueDate'],
    },
    {
      id: 'passwordReset',
      name: 'Password Reset',
      subject: 'Reset your password',
      body: 'Hi,\n\nClick the link below to reset your password:\n{{resetLink}}\n\nThis link will expire in {{expiryMinutes}} minutes.',
      variables: ['resetLink', 'expiryMinutes'],
    },
  ]);

  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [emailQueue, setEmailQueue] = useState<EmailLog[]>([]);

  useEffect(() => {
    loadSettings();
    loadEmailLogs();
    loadEmailQueue();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'emailSystem');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        if (data.providers) setProviders(data.providers);
        if (data.emailLimits) setEmailLimits(data.emailLimits);
        if (data.spamProtection) setSpamProtection(data.spamProtection);
        if (data.templates) setTemplates(data.templates);
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const loadEmailLogs = async () => {
    try {
      const logsRef = collection(db, 'emailLogs');
      const q = query(logsRef, orderBy('timestamp', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      
      const logsData: EmailLog[] = [];
      snapshot.forEach((doc) => {
        logsData.push({
          id: doc.id,
          ...doc.data(),
        } as EmailLog);
      });
      
      setEmailLogs(logsData);
    } catch (error: any) {
      console.error('Error loading email logs:', error);
    }
  };

  const loadEmailQueue = async () => {
    try {
      const queueRef = collection(db, 'emailQueue');
      const q = query(queueRef, orderBy('timestamp', 'asc'), limit(50));
      const snapshot = await getDocs(q);
      
      const queueData: EmailLog[] = [];
      snapshot.forEach((doc) => {
        queueData.push({
          id: doc.id,
          ...doc.data(),
        } as EmailLog);
      });
      
      setEmailQueue(queueData);
    } catch (error: any) {
      console.error('Error loading email queue:', error);
    }
  };

  const sendTestEmail = async () => {
    if (!testEmail.to) {
      toast.error('Please enter a recipient email address');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/admin/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testEmail),
      });

      if (response.ok) {
        toast.success('Test email sent successfully!');
        setTestEmail({ to: '', subject: 'Test Email', body: 'This is a test email from the admin panel.' });
      } else {
        toast.error('Failed to send test email');
      }
    } catch (error: any) {
      toast.error('Failed to send test email');
    } finally {
      setSaving(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'emailSystem');
      await setDoc(settingsRef, {
        providers,
        emailLimits,
        spamProtection,
        templates,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleProvider = (id: string) => {
    setProviders(prev =>
      prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p)
    );
  };

  const updateTemplate = (id: string, field: string, value: string) => {
    setTemplates(prev =>
      prev.map(t => t.id === id ? { ...t, [field]: value } : t)
    );
  };

  const addBlockedIP = (ip: string) => {
    if (!ip.trim()) {
      toast.error('Please enter an IP address');
      return;
    }
    setSpamProtection(prev => ({
      ...prev,
      blockedIPs: [...prev.blockedIPs, ip.trim()],
    }));
  };

  const removeBlockedIP = (ip: string) => {
    setSpamProtection(prev => ({
      ...prev,
      blockedIPs: prev.blockedIPs.filter(i => i !== ip),
    }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
      case 'sent':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'failed':
      case 'bounced':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'opened':
        return <Eye className="h-4 w-4 text-blue-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
      case 'sent':
        return 'bg-green-100 text-green-800';
      case 'failed':
      case 'bounced':
        return 'bg-red-100 text-red-800';
      case 'opened':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const tabs = [
    { id: 'test', label: 'Send Test Email', icon: Send },
    { id: 'providers', label: 'Email Providers', icon: Settings },
    { id: 'templates', label: 'Email Templates', icon: Mail },
    { id: 'limits', label: 'Email Limits', icon: AlertCircle },
    { id: 'spam', label: 'Spam Protection', icon: XCircle },
    { id: 'queue', label: 'Email Queue', icon: Clock },
    { id: 'logs', label: 'Email Logs', icon: Eye },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Mail className="h-10 w-10 text-blue-600" />
              Email System Tools
            </h1>
            <p className="text-gray-600 mt-2">Manage email providers, templates, and settings</p>
          </div>
          <Button onClick={saveSettings} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Send Test Email Tab */}
        {activeTab === 'test' && (
          <Card>
            <CardHeader>
              <CardTitle>Send Test Email</CardTitle>
              <CardDescription>Test your email configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>To Email Address *</Label>
                <Input
                  value={testEmail.to}
                  onChange={(e) => setTestEmail({ ...testEmail, to: e.target.value })}
                  placeholder="recipient@example.com"
                  type="email"
                />
              </div>
              <div>
                <Label>Subject</Label>
                <Input
                  value={testEmail.subject}
                  onChange={(e) => setTestEmail({ ...testEmail, subject: e.target.value })}
                />
              </div>
              <div>
                <Label>Body</Label>
                <Textarea
                  value={testEmail.body}
                  onChange={(e) => setTestEmail({ ...testEmail, body: e.target.value })}
                  rows={6}
                />
              </div>
              <Button onClick={sendTestEmail} disabled={saving}>
                <Send className="h-4 w-4 mr-2" />
                Send Test Email
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Email Providers Tab */}
        {activeTab === 'providers' && (
          <Card>
            <CardHeader>
              <CardTitle>Email Providers</CardTitle>
              <CardDescription>Configure and enable email providers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {providers.map((provider) => (
                <div key={provider.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h3 className="font-semibold">{provider.name}</h3>
                    <p className="text-sm text-gray-500">Priority: {provider.priority}</p>
                  </div>
                  <Switch
                    checked={provider.enabled}
                    onCheckedChange={() => toggleProvider(provider.id)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Email Templates Tab */}
        {activeTab === 'templates' && (
          <Card>
            <CardHeader>
              <CardTitle>Email Templates</CardTitle>
              <CardDescription>Manage email templates with variable support</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {templates.map((template) => (
                <div key={template.id} className="p-4 border rounded-lg space-y-4">
                  <div>
                    <Label>Template Name</Label>
                    <Input
                      value={template.name}
                      onChange={(e) => updateTemplate(template.id, 'name', e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Subject</Label>
                    <Input
                      value={template.subject}
                      onChange={(e) => updateTemplate(template.id, 'subject', e.target.value)}
                      placeholder="Use {{variable}} for dynamic content"
                    />
                  </div>
                  <div>
                    <Label>Body</Label>
                    <Textarea
                      value={template.body}
                      onChange={(e) => updateTemplate(template.id, 'body', e.target.value)}
                      rows={6}
                      className="font-mono text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Available Variables</Label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {template.variables.map(variable => (
                        <span key={variable} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {'{{' + variable + '}}'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Email Limits Tab */}
        {activeTab === 'limits' && (
          <Card>
            <CardHeader>
              <CardTitle>Email Limits</CardTitle>
              <CardDescription>Set email sending limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Email Limits</Label>
                  <p className="text-sm text-gray-500">Limit email sending to prevent abuse</p>
                </div>
                <Switch
                  checked={emailLimits.enabled}
                  onCheckedChange={(checked) => setEmailLimits({ ...emailLimits, enabled: checked })}
                />
              </div>
              {emailLimits.enabled && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Daily Limit</Label>
                    <Input
                      type="number"
                      value={emailLimits.dailyLimit}
                      onChange={(e) => setEmailLimits({ ...emailLimits, dailyLimit: parseInt(e.target.value) || 0 })}
                      min="1"
                    />
                  </div>
                  <div>
                    <Label>Hourly Limit</Label>
                    <Input
                      type="number"
                      value={emailLimits.hourlyLimit}
                      onChange={(e) => setEmailLimits({ ...emailLimits, hourlyLimit: parseInt(e.target.value) || 0 })}
                      min="1"
                    />
                  </div>
                  <div>
                    <Label>Per User Limit</Label>
                    <Input
                      type="number"
                      value={emailLimits.perUserLimit}
                      onChange={(e) => setEmailLimits({ ...emailLimits, perUserLimit: parseInt(e.target.value) || 0 })}
                      min="1"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Spam Protection Tab */}
        {activeTab === 'spam' && (
          <Card>
            <CardHeader>
              <CardTitle>Spam Protection</CardTitle>
              <CardDescription>Protect against spam and abuse</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Spam Protection</Label>
                  <p className="text-sm text-gray-500">Block abusive email attempts</p>
                </div>
                <Switch
                  checked={spamProtection.enabled}
                  onCheckedChange={(checked) => setSpamProtection({ ...spamProtection, enabled: checked })}
                />
              </div>
              {spamProtection.enabled && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Max Attempts</Label>
                      <Input
                        type="number"
                        value={spamProtection.maxAttempts}
                        onChange={(e) => setSpamProtection({ ...spamProtection, maxAttempts: parseInt(e.target.value) || 5 })}
                        min="1"
                      />
                    </div>
                    <div>
                      <Label>Block Duration (minutes)</Label>
                      <Input
                        type="number"
                        value={spamProtection.blockDuration}
                        onChange={(e) => setSpamProtection({ ...spamProtection, blockDuration: parseInt(e.target.value) || 60 })}
                        min="1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Blocked IP Addresses</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        placeholder="192.168.1.1"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            addBlockedIP((e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }}
                      />
                      <Button type="button" onClick={() => {
                        const input = document.querySelector('input[placeholder="192.168.1.1"]') as HTMLInputElement;
                        if (input) {
                          addBlockedIP(input.value);
                          input.value = '';
                        }
                      }}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {spamProtection.blockedIPs.map((ip, index) => (
                        <span key={index} className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded text-sm">
                          {ip}
                          <button onClick={() => removeBlockedIP(ip)}>
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Email Queue Tab */}
        {activeTab === 'queue' && (
          <Card>
            <CardHeader>
              <CardTitle>Email Queue ({emailQueue.length})</CardTitle>
              <CardDescription>Pending emails waiting to be sent</CardDescription>
            </CardHeader>
            <CardContent>
              {emailQueue.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No emails in queue</div>
              ) : (
                <div className="space-y-2">
                  {emailQueue.map((email) => (
                    <div key={email.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{email.subject}</p>
                        <p className="text-sm text-gray-500">{email.to}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(email.status)}
                        <span className={`text-xs px-2 py-1 rounded ${getStatusColor(email.status)}`}>
                          {email.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Email Logs Tab */}
        {activeTab === 'logs' && (
          <Card>
            <CardHeader>
              <CardTitle>Email Logs ({emailLogs.length})</CardTitle>
              <CardDescription>History of all sent emails</CardDescription>
            </CardHeader>
            <CardContent>
              {emailLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No email logs found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">To</th>
                        <th className="text-left p-2">Subject</th>
                        <th className="text-left p-2">Status</th>
                        <th className="text-left p-2">Provider</th>
                        <th className="text-left p-2">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {emailLogs.map((email) => (
                        <tr key={email.id} className="border-b hover:bg-gray-50">
                          <td className="p-2">{email.to}</td>
                          <td className="p-2">{email.subject}</td>
                          <td className="p-2">
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${getStatusColor(email.status)}`}>
                              {getStatusIcon(email.status)}
                              {email.status}
                            </span>
                          </td>
                          <td className="p-2 text-sm text-gray-600">{email.provider || 'N/A'}</td>
                          <td className="p-2 text-sm text-gray-600">
                            {email.timestamp?.toDate?.()?.toLocaleString() || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

