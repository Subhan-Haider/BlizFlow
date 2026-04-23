'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { auth } from '@/firebase';
import superAdminService from '@/services/superAdminService';
import smtpAccountService, { SMTPAccount } from '@/services/smtpAccountService.client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import {
  Mail,
  Plus,
  Edit,
  Trash2,
  TestTube,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Save,
  Eye,
  EyeOff,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  Loader2
} from 'lucide-react';
import Link from 'next/link';

export default function SMTPAccountsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<SMTPAccount[]>([]);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SMTPAccount | null>(null);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [showTestDialog, setShowTestDialog] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);

  // Helper function to get auth token
  const getAuthToken = async (): Promise<string | null> => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return null;
      return await currentUser.getIdToken();
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  const [formData, setFormData] = useState({
    name: '',
    host: 'smtp.gmail.com',
    port: 587,
    username: '',
    password: '',
    secure: false, // SSL/TLS (port 465)
    requireTLS: true, // STARTTLS (port 587)
    enabled: true,
    dailyLimit: 500,
    priority: 1,
  });

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    // Set CSS custom properties from data attributes to avoid inline styles
    const progressBars = document.querySelectorAll('[data-width]');
    progressBars.forEach((bar) => {
      const width = bar.getAttribute('data-width');
      if (width) {
        (bar as HTMLElement).style.setProperty('--progress-width', `${width}%`);
      }
    });
  }, [accounts]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    setIsSuperAdmin(isSuper);

    if (isSuper) {
      loadAccounts();
    } else {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch('/api/smtp-accounts', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        setAccounts(result.accounts || []);
      } else {
        toast.error(result.error || 'Failed to load SMTP accounts');
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
      toast.error('Failed to load SMTP accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDefaultAccount = async () => {
    try {
      setSaving(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication failed');
        return;
      }

      const response = await fetch('/api/admin/smtp-accounts/create-default', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Default Gmail SMTP account created successfully!');
        loadAccounts(); // Reload accounts
      } else {
        toast.error(result.error || 'Failed to create default account');
      }
    } catch (error: any) {
      console.error('Error creating default account:', error);
      toast.error(error.message || 'Failed to create default account');
    } finally {
      setSaving(false);
    }
  };

  const handleTestSMTP = async () => {
    if (!testEmail.trim()) {
      toast.error('Please enter an email address to test');
      return;
    }

    setTestingEmail(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication failed');
        return;
      }

      const response = await fetch('/api/admin/test-smtp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: testEmail,
          subject: 'SMTP Test from BizFlow Admin',
          message: `This is a test email sent from the BizFlow admin panel.\n\nTime: ${new Date().toLocaleString()}\n\nIf you received this email, your SMTP configuration is working correctly!`
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Test email sent successfully! Check your inbox.');
        setShowTestDialog(false);
        setTestEmail('');
      } else {
        toast.error(`SMTP test failed: ${result.error}`);
      }
    } catch (error: any) {
      console.error('SMTP test error:', error);
      toast.error(error.message || 'SMTP test failed');
    } finally {
      setTestingEmail(false);
    }
  };

  const handleAddAccount = () => {
    setEditingAccount(null);
    setFormData({
      name: '',
      host: 'smtp.gmail.com',
      port: 587,
      username: '',
      password: '',
      secure: false,
      requireTLS: true,
      enabled: true,
      dailyLimit: 500,
      priority: accounts.length + 1,
    });
    setShowAddDialog(true);
  };

  const handleEditAccount = (account: SMTPAccount) => {
    setEditingAccount(account);
    setFormData({
      name: account.name,
      host: account.host,
      port: account.port,
      username: account.username,
      password: account.password || '', // Don't show existing password
      secure: account.secure,
      requireTLS: account.requireTLS,
      enabled: account.enabled,
      dailyLimit: account.dailyLimit,
      priority: account.priority || 1,
    });
    setShowAddDialog(true);
  };

  const handleSaveAccount = async () => {
    if (!formData.name || !formData.host || !formData.username || !formData.password) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.port < 1 || formData.port > 65535) {
      toast.error('Port must be between 1 and 65535');
      return;
    }

    if (formData.dailyLimit < 1) {
      toast.error('Daily limit must be at least 1');
      return;
    }

    setSaving(true);
    try {
      if (editingAccount?.id) {
        // Update existing account
        const updates: any = {
          name: formData.name,
          host: formData.host,
          port: formData.port,
          username: formData.username,
          secure: formData.secure,
          requireTLS: formData.requireTLS,
          enabled: formData.enabled,
          dailyLimit: formData.dailyLimit,
          priority: formData.priority,
        };

        // Only update password if it was changed
        if (formData.password && formData.password !== '••••••••') {
          updates.password = formData.password;
        }

        const token = await getAuthToken();
        if (!token) {
          toast.error('Authentication required');
          return;
        }

        const response = await fetch('/api/smtp-accounts', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ id: editingAccount.id, ...updates }),
        });

        const result = await response.json();
        if (result.success) {
          toast.success('SMTP account updated successfully');
          setShowAddDialog(false);
          loadAccounts();
        } else {
          toast.error(result.error || 'Failed to update account');
        }
      } else {
        // Create new account
        const token = await getAuthToken();
        if (!token) {
          toast.error('Authentication required');
          return;
        }

        const response = await fetch('/api/smtp-accounts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name,
            host: formData.host,
            port: formData.port,
            username: formData.username,
            password: formData.password,
            secure: formData.secure,
            requireTLS: formData.requireTLS,
            enabled: formData.enabled,
            dailyLimit: formData.dailyLimit,
            priority: formData.priority,
          }),
        });

        const result = await response.json();
        if (result.success) {
          toast.success('SMTP account created successfully');
          setShowAddDialog(false);
          loadAccounts();
        } else {
          toast.error(result.error || 'Failed to create account');
        }
      }
    } catch (error: any) {
      console.error('Error saving account:', error);
      toast.error(error.message || 'Failed to save account');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    if (!confirm('Are you sure you want to delete this SMTP account?')) {
      return;
    }

    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(`/api/smtp-accounts?id=${accountId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (result.success) {
        toast.success('SMTP account deleted successfully');
        loadAccounts();
      } else {
        toast.error(result.error || 'Failed to delete account');
      }
    } catch (error: any) {
      console.error('Error deleting account:', error);
      toast.error(error.message || 'Failed to delete account');
    }
  };

  const handleTestAccount = async (account: SMTPAccount) => {
    setTesting(account.id!);
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch('/api/smtp-accounts/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          host: account.host,
          port: account.port,
          username: account.username,
          password: account.password,
          secure: account.secure,
          requireTLS: account.requireTLS,
        }),
      });

      const result = await response.json();
      if (result.success) {
        toast.success('SMTP connection test successful!');
      } else {
        toast.error(result.error || 'SMTP connection test failed');
      }
    } catch (error: any) {
      console.error('Error testing account:', error);
      toast.error(error.message || 'Failed to test account');
    } finally {
      setTesting(null);
    }
  };

  const toggleAccountEnabled = async (account: SMTPAccount) => {
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch('/api/smtp-accounts', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: account.id,
          enabled: !account.enabled,
        }),
      });

      const result = await response.json();
      if (result.success) {
        toast.success(`Account ${!account.enabled ? 'enabled' : 'disabled'}`);
        loadAccounts();
      } else {
        toast.error(result.error || 'Failed to update account');
      }
    } catch (error: any) {
      console.error('Error toggling account:', error);
      toast.error(error.message || 'Failed to update account');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>You don't have permission to access this page.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          [data-width] {
            width: var(--progress-width, 0%);
          }
        `
      }} />
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Mail className="h-8 w-8" />
              SMTP Account Management
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage multiple SMTP accounts with automatic failover when limits are reached
            </p>
          </div>
          <Button onClick={handleAddAccount}>
            <Plus className="h-4 w-4 mr-2" />
            Add Account
          </Button>
        </div>

      {/* Info Card */}
      <Card className="mb-6 bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-900">How It Works</p>
              <p className="text-sm text-blue-700 mt-1">
                The system automatically uses accounts in priority order (1 = highest priority). 
                When an account reaches its daily limit, it automatically switches to the next available account. 
                Limits reset daily at midnight.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Test SMTP Button */}
      {accounts.length > 0 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Test SMTP Configuration</h3>
                <p className="text-sm text-gray-600">Send a test email to verify your SMTP settings</p>
              </div>
              <Button onClick={() => setShowTestDialog(true)} variant="outline">
                <TestTube className="h-4 w-4 mr-2" />
                Test SMTP
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Accounts List */}
      <div className="grid gap-4">
        {accounts.map((account) => {
          const stats = {
            currentCount: account.currentCount || 0,
            dailyLimit: account.dailyLimit,
            remaining: Math.max(0, account.dailyLimit - (account.currentCount || 0)),
            percentageUsed: account.dailyLimit > 0 
              ? Math.round(((account.currentCount || 0) / account.dailyLimit) * 100)
              : 0,
          };

          return (
            <Card key={account.id} className={!account.enabled ? 'opacity-60' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${account.enabled ? 'bg-green-100' : 'bg-gray-100'}`}>
                      <Mail className={`h-5 w-5 ${account.enabled ? 'text-green-600' : 'text-gray-400'}`} />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {account.name}
                        <span className="text-xs font-normal text-gray-500">
                          (Priority: {account.priority})
                        </span>
                      </CardTitle>
                      <CardDescription>
                        {account.username} @ {account.host}:{account.port}
                        {account.secure && ' (SSL/TLS)'}
                        {account.requireTLS && !account.secure && ' (STARTTLS)'}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={account.enabled}
                      onCheckedChange={() => toggleAccountEnabled(account)}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTestAccount(account)}
                      disabled={testing === account.id}
                    >
                      {testing === account.id ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <TestTube className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditAccount(account)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteAccount(account.id!)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Usage Stats */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Daily Usage</span>
                      <span className="text-sm text-gray-600">
                        {stats.currentCount} / {stats.dailyLimit} ({stats.remaining} remaining)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          stats.percentageUsed >= 100
                            ? 'bg-red-500'
                            : stats.percentageUsed >= 80
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                        }`}
                        data-width={Math.min(100, stats.percentageUsed)}
                      />
                    </div>
                    {stats.remaining === 0 && (
                      <p className="text-xs text-red-600 mt-1">
                        ⚠️ Limit reached - will use next available account
                      </p>
                    )}
                  </div>

                  {/* Account Details */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Port:</span>
                      <span className="ml-2 font-medium">{account.port}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Status:</span>
                      <span className={`ml-2 font-medium ${account.enabled ? 'text-green-600' : 'text-gray-400'}`}>
                        {account.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {accounts.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Mail className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-4">No SMTP accounts configured</p>
              <div className="flex gap-3 justify-center">
                <Button onClick={handleCreateDefaultAccount} variant="default">
                  <Mail className="h-4 w-4 mr-2" />
                  Create Default Gmail Account
                </Button>
                <Button onClick={handleAddAccount} variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Custom Account
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      </div>

      {/* Add/Edit Dialog */}
      {showAddDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>
                {editingAccount ? 'Edit SMTP Account' : 'Add SMTP Account'}
              </CardTitle>
              <CardDescription>
                Configure SMTP settings for email sending
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Account Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Gmail Account 1"
                  />
                </div>
                <div>
                  <Label htmlFor="priority">Priority *</Label>
                  <Input
                    id="priority"
                    type="number"
                    min="1"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 1 })}
                    placeholder="1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Lower number = higher priority</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="host">SMTP Host *</Label>
                  <Input
                    id="host"
                    value={formData.host}
                    onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                    placeholder="smtp.gmail.com"
                  />
                </div>
                <div>
                  <Label htmlFor="port">SMTP Port *</Label>
                  <Input
                    id="port"
                    type="number"
                    min="1"
                    max="65535"
                    value={formData.port}
                    onChange={(e) => {
                      const port = parseInt(e.target.value) || 587;
                      setFormData({ 
                        ...formData, 
                        port,
                        secure: port === 465,
                        requireTLS: port === 587,
                      });
                    }}
                    placeholder="587"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="username">SMTP Username (Email) *</Label>
                <Input
                  id="username"
                  type="email"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="your-email@gmail.com"
                />
              </div>

              <div>
                <Label htmlFor="password">SMTP Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPasswords[editingAccount?.id || 'new'] ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingAccount ? 'Leave blank to keep current password' : 'Enter password'}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowPasswords({
                      ...showPasswords,
                      [editingAccount?.id || 'new']: !showPasswords[editingAccount?.id || 'new'],
                    })}
                  >
                    {showPasswords[editingAccount?.id || 'new'] ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                {editingAccount && (
                  <p className="text-xs text-gray-500 mt-1">
                    Leave blank to keep the current password
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="dailyLimit">Daily Email Limit *</Label>
                <Input
                  id="dailyLimit"
                  type="number"
                  min="1"
                  value={formData.dailyLimit}
                  onChange={(e) => setFormData({ ...formData, dailyLimit: parseInt(e.target.value) || 500 })}
                  placeholder="500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Maximum number of emails this account can send per day
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="secure">Use SSL/TLS (Port 465)</Label>
                    <p className="text-xs text-gray-500">Enable for secure connection on port 465</p>
                  </div>
                  <Switch
                    id="secure"
                    checked={formData.secure}
                    onCheckedChange={(checked) => {
                      setFormData({ 
                        ...formData, 
                        secure: checked,
                        requireTLS: !checked && formData.port === 587,
                      });
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="requireTLS">Require STARTTLS (Port 587)</Label>
                    <p className="text-xs text-gray-500">Enable for STARTTLS on port 587</p>
                  </div>
                  <Switch
                    id="requireTLS"
                    checked={formData.requireTLS}
                    onCheckedChange={(checked) => {
                      setFormData({ 
                        ...formData, 
                        requireTLS: checked,
                        secure: !checked && formData.port === 465,
                      });
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="enabled">Enabled</Label>
                    <p className="text-xs text-gray-500">Account will be used for sending emails</p>
                  </div>
                  <Switch
                    id="enabled"
                    checked={formData.enabled}
                    onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowAddDialog(false);
                    setEditingAccount(null);
                  }}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleSaveAccount}
                  disabled={saving}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Account'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Test SMTP Dialog */}
      {showTestDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Test SMTP Configuration
              </CardTitle>
              <CardDescription>
                Send a test email to verify your SMTP settings are working correctly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="test-email">Email Address</Label>
                <Input
                  id="test-email"
                  type="email"
                  placeholder="Enter email to test"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowTestDialog(false)}
                disabled={testingEmail}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleTestSMTP}
                disabled={!testEmail.trim() || testingEmail}
                className="flex-1"
              >
                {testingEmail ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    Send Test Email
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </>
  );
}

