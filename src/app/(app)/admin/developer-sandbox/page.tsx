'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { 
  Code, 
  Play, 
  Terminal, 
  Eye, 
  Moon, 
  Sun, 
  Palette, 
  Image as ImageIcon,
  Type,
  Save,
  RefreshCw,
  Send,
  Copy,
  CheckCircle,
  XCircle,
  Loader2,
  FileCode,
  Monitor,
  Trash2,
} from 'lucide-react';

interface SandboxSettings {
  branding: {
    logo: string;
    appName: string;
    primaryColor: string;
    secondaryColor: string;
    title: string;
  };
  theme: 'light' | 'dark' | 'auto';
}

interface ApiTest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  headers: string;
  body: string;
  response?: any;
  status?: number;
  loading?: boolean;
}

export default function DeveloperSandboxPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('api');
  const [darkMode, setDarkMode] = useState(false);
  
  const [settings, setSettings] = useState<SandboxSettings>({
    branding: {
      logo: '',
      appName: 'Invoice Pro',
      primaryColor: '#3b82f6',
      secondaryColor: '#8b5cf6',
      title: 'Invoice Pro - Business Management',
    },
    theme: 'light',
  });

  const [apiTest, setApiTest] = useState<ApiTest>({
    method: 'GET',
    url: '/api/test',
    headers: '{}',
    body: '',
  });

  const [logs, setLogs] = useState<string[]>([]);
  const [emailTemplate, setEmailTemplate] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('welcome');

  useEffect(() => {
    loadSettings();
    loadEmailTemplate();
    // Simulate real-time logs
    const interval = setInterval(() => {
      const newLog = `[${new Date().toLocaleTimeString()}] ${generateRandomLog()}`;
      setLogs(prev => [...prev.slice(-49), newLog]);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const generateRandomLog = () => {
    const logTypes = [
      'INFO: User login successful',
      'DEBUG: Cache cleared',
      'WARN: API rate limit approaching',
      'ERROR: Database connection timeout',
      'INFO: Email sent successfully',
      'DEBUG: Payment processed',
      'INFO: Backup completed',
    ];
    return logTypes[Math.floor(Math.random() * logTypes.length)];
  };

  const loadSettings = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'developerSandbox');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        setSettings({ ...settings, ...settingsDoc.data() });
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmailTemplate = async () => {
    try {
      const templateRef = doc(db, 'emailTemplates', selectedTemplate);
      const templateDoc = await getDoc(templateRef);
      
      if (templateDoc.exists()) {
        setEmailTemplate(templateDoc.data().html || '');
      } else {
        setEmailTemplate(getDefaultTemplate(selectedTemplate));
      }
    } catch (error: any) {
      setEmailTemplate(getDefaultTemplate(selectedTemplate));
    }
  };

  const getDefaultTemplate = (type: string) => {
    const templates: Record<string, string> = {
      welcome: '<h1>Welcome!</h1><p>Thank you for joining us.</p>',
      otp: '<h1>Your OTP Code</h1><p>Your verification code is: {{otp}}</p>',
      invoice: '<h1>Invoice</h1><p>Your invoice #{{invoiceNumber}} is ready.</p>',
      passwordReset: '<h1>Password Reset</h1><p>Click here to reset: {{resetLink}}</p>',
    };
    return templates[type] || '';
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'developerSandbox');
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const testApi = async () => {
    setApiTest(prev => ({ ...prev, loading: true, response: undefined, status: undefined }));
    
    try {
      let headers: Record<string, string> = {};
      try {
        headers = JSON.parse(apiTest.headers || '{}');
      } catch (e) {
        toast.error('Invalid JSON in headers');
        return;
      }

      let body: any = undefined;
      if (apiTest.body && ['POST', 'PUT', 'PATCH'].includes(apiTest.method)) {
        try {
          body = JSON.parse(apiTest.body);
        } catch (e) {
          body = apiTest.body;
        }
      }

      const response = await fetch(apiTest.url, {
        method: apiTest.method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await response.json();
      
      setApiTest(prev => ({
        ...prev,
        response: data,
        status: response.status,
        loading: false,
      }));

      toast.success(`API call successful (${response.status})`);
    } catch (error: any) {
      setApiTest(prev => ({
        ...prev,
        response: { error: error.message },
        status: 500,
        loading: false,
      }));
      toast.error('API call failed');
    }
  };

  const simulateUserSession = () => {
    toast.success('User session simulation started');
    // In a real implementation, this would create a test user session
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const tabs = [
    { id: 'api', label: 'API Testing', icon: Code },
    { id: 'session', label: 'Session Simulator', icon: Monitor },
    { id: 'ui', label: 'UI Preview', icon: Eye },
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'templates', label: 'Email Templates', icon: FileCode },
    { id: 'logs', label: 'Real-time Logs', icon: Terminal },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading developer sandbox...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Code className="h-10 w-10 text-purple-600" />
            Developer Sandbox
          </h1>
          <p className="text-gray-600 mt-2">Test APIs, preview UI, and manage developer tools</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* API Testing Tab */}
        {activeTab === 'api' && (
          <Card>
            <CardHeader>
              <CardTitle>Test API Endpoints</CardTitle>
              <CardDescription>Test API endpoints directly from the admin panel</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <Label>Method</Label>
                  <select
                    value={apiTest.method}
                    onChange={(e) => setApiTest({ ...apiTest, method: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>
                <div className="col-span-3">
                  <Label>URL</Label>
                  <Input
                    value={apiTest.url}
                    onChange={(e) => setApiTest({ ...apiTest, url: e.target.value })}
                    placeholder="/api/test"
                  />
                </div>
              </div>

              <div>
                <Label>Headers (JSON)</Label>
                <Textarea
                  value={apiTest.headers}
                  onChange={(e) => setApiTest({ ...apiTest, headers: e.target.value })}
                  rows={3}
                  placeholder='{"Authorization": "Bearer token"}'
                />
              </div>

              {['POST', 'PUT', 'PATCH'].includes(apiTest.method) && (
                <div>
                  <Label>Body (JSON)</Label>
                  <Textarea
                    value={apiTest.body}
                    onChange={(e) => setApiTest({ ...apiTest, body: e.target.value })}
                    rows={5}
                    placeholder='{"key": "value"}'
                  />
                </div>
              )}

              <Button onClick={testApi} disabled={apiTest.loading} className="w-full">
                {apiTest.loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Test API
                  </>
                )}
              </Button>

              {apiTest.response && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <Label>Response</Label>
                    <div className="flex items-center gap-2">
                      {apiTest.status && (
                        <span className={`px-2 py-1 rounded text-xs ${
                          apiTest.status < 300 ? 'bg-green-100 text-green-800' :
                          apiTest.status < 400 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          Status: {apiTest.status}
                        </span>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(JSON.stringify(apiTest.response, null, 2))}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <pre className="p-4 bg-gray-50 rounded-lg overflow-auto text-sm">
                    {JSON.stringify(apiTest.response, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Session Simulator Tab */}
        {activeTab === 'session' && (
          <Card>
            <CardHeader>
              <CardTitle>Simulate User Sessions</CardTitle>
              <CardDescription>Test user sessions and permissions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  This feature allows you to simulate different user roles and test their permissions.
                </p>
              </div>
              <Button onClick={simulateUserSession}>
                <Play className="h-4 w-4 mr-2" />
                Start Session Simulation
              </Button>
            </CardContent>
          </Card>
        )}

        {/* UI Preview Tab */}
        {activeTab === 'ui' && (
          <Card>
            <CardHeader>
              <CardTitle>Preview UI in Dark/Light Mode</CardTitle>
              <CardDescription>Preview the application in different themes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Theme</Label>
                  <p className="text-sm text-gray-500">Switch between light and dark mode</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={!darkMode ? 'default' : 'outline'}
                    onClick={() => setDarkMode(false)}
                  >
                    <Sun className="h-4 w-4 mr-2" />
                    Light
                  </Button>
                  <Button
                    variant={darkMode ? 'default' : 'outline'}
                    onClick={() => setDarkMode(true)}
                  >
                    <Moon className="h-4 w-4 mr-2" />
                    Dark
                  </Button>
                </div>
              </div>
              <div className={`p-8 rounded-lg border-2 ${darkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
                <h2 className="text-2xl font-bold mb-4">UI Preview</h2>
                <p className="mb-4">This is how your application will look in {darkMode ? 'dark' : 'light'} mode.</p>
                <Button className="mr-2">Primary Button</Button>
                <Button variant="outline">Secondary Button</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Branding Tab */}
        {activeTab === 'branding' && (
          <Card>
            <CardHeader>
              <CardTitle>Change Site Branding</CardTitle>
              <CardDescription>Update logo, colors, and app title</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>App Name</Label>
                <Input
                  value={settings.branding.appName}
                  onChange={(e) => setSettings({
                    ...settings,
                    branding: { ...settings.branding, appName: e.target.value },
                  })}
                />
              </div>
              <div>
                <Label>App Title</Label>
                <Input
                  value={settings.branding.title}
                  onChange={(e) => setSettings({
                    ...settings,
                    branding: { ...settings.branding, title: e.target.value },
                  })}
                />
              </div>
              <div>
                <Label>Logo URL</Label>
                <Input
                  value={settings.branding.logo}
                  onChange={(e) => setSettings({
                    ...settings,
                    branding: { ...settings.branding, logo: e.target.value },
                  })}
                  placeholder="https://example.com/logo.png"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Primary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={settings.branding.primaryColor}
                      onChange={(e) => setSettings({
                        ...settings,
                        branding: { ...settings.branding, primaryColor: e.target.value },
                      })}
                      className="w-20"
                    />
                    <Input
                      value={settings.branding.primaryColor}
                      onChange={(e) => setSettings({
                        ...settings,
                        branding: { ...settings.branding, primaryColor: e.target.value },
                      })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Secondary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={settings.branding.secondaryColor}
                      onChange={(e) => setSettings({
                        ...settings,
                        branding: { ...settings.branding, secondaryColor: e.target.value },
                      })}
                      className="w-20"
                    />
                    <Input
                      value={settings.branding.secondaryColor}
                      onChange={(e) => setSettings({
                        ...settings,
                        branding: { ...settings.branding, secondaryColor: e.target.value },
                      })}
                    />
                  </div>
                </div>
              </div>
              <Button onClick={saveSettings} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Branding'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Email Templates Tab */}
        {activeTab === 'templates' && (
          <Card>
            <CardHeader>
              <CardTitle>Code Editor for Email Templates</CardTitle>
              <CardDescription>Modify email templates with HTML and variables</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Template Type</Label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => {
                    setSelectedTemplate(e.target.value);
                    loadEmailTemplate();
                  }}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="welcome">Welcome Email</option>
                  <option value="otp">OTP Verification</option>
                  <option value="invoice">Invoice Email</option>
                  <option value="passwordReset">Password Reset</option>
                </select>
              </div>
              <div>
                <Label>HTML Template</Label>
                <Textarea
                  value={emailTemplate}
                  onChange={(e) => setEmailTemplate(e.target.value)}
                  rows={15}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use variables like {'{{variableName}}'} in your template
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={saveSettings} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Template
                </Button>
                <Button variant="outline" onClick={loadEmailTemplate}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reset
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Real-time Logs Tab */}
        {activeTab === 'logs' && (
          <Card>
            <CardHeader>
              <CardTitle>Real-time Log Console</CardTitle>
              <CardDescription>View real-time application logs like a terminal</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm h-96 overflow-y-auto">
                {logs.length === 0 ? (
                  <div className="text-gray-500">Waiting for logs...</div>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => setLogs([])}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear Logs
                </Button>
                <Button
                  variant="outline"
                  onClick={() => copyToClipboard(logs.join('\n'))}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy All
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

