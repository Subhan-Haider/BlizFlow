'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Key, Save, Eye, EyeOff, AlertTriangle, History, Download, Upload, Shield, CheckCircle, XCircle, Plus, Trash2 } from 'lucide-react';

interface EnvVariable {
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'url' | 'secret';
  isSecret: boolean;
  description?: string;
}

interface FeatureFlag {
  id: string;
  name: string;
  enabled: boolean;
  description?: string;
}

export default function EnvEditorPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('variables');
  const [showSecrets, setShowSecrets] = useState(false);
  
  const [appMode, setAppMode] = useState<'development' | 'production'>('development');
  
  const [envVariables, setEnvVariables] = useState<EnvVariable[]>([]);
  const [newVariable, setNewVariable] = useState({
    key: '',
    value: '',
    type: 'string' as EnvVariable['type'],
    isSecret: false,
    description: '',
  });

  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([
    { id: 'subscriptions', name: 'Subscriptions', enabled: true, description: 'Enable subscription system' },
    { id: 'payments', name: 'Payments', enabled: true, description: 'Enable payment processing' },
    { id: 'ai', name: 'AI Features', enabled: false, description: 'Enable AI-powered features' },
    { id: 'backup', name: 'Backup System', enabled: true, description: 'Enable backup functionality' },
    { id: 'analytics', name: 'Analytics', enabled: true, description: 'Enable analytics tracking' },
  ]);

  const [envHistory, setEnvHistory] = useState<any[]>([]);
  const [unsafeVariables, setUnsafeVariables] = useState<string[]>([]);

  useEffect(() => {
    loadSettings();
    loadHistory();
    scanForUnsafeVariables();
  }, [envVariables]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'environment');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        if (data.appMode) setAppMode(data.appMode);
        if (data.envVariables) setEnvVariables(data.envVariables);
        if (data.featureFlags) setFeatureFlags(data.featureFlags);
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const historyRef = collection(db, 'envHistory');
      const q = query(historyRef, orderBy('timestamp', 'desc'), limit(50));
      const snapshot = await getDocs(q);
      
      const historyData: any[] = [];
      snapshot.forEach((doc) => {
        historyData.push({
          id: doc.id,
          ...doc.data(),
        });
      });
      
      setEnvHistory(historyData);
    } catch (error: any) {
      console.error('Error loading history:', error);
    }
  };

  const scanForUnsafeVariables = () => {
    const unsafe: string[] = [];
    envVariables.forEach(variable => {
      // Check for common unsafe patterns
      if (variable.value.includes('password') && !variable.isSecret) {
        unsafe.push(variable.key);
      }
      if (variable.value.includes('secret') && !variable.isSecret) {
        unsafe.push(variable.key);
      }
      if (variable.value.includes('key') && !variable.isSecret && variable.type !== 'secret') {
        unsafe.push(variable.key);
      }
      // Check for exposed credentials
      if (variable.value.match(/^[A-Za-z0-9]{32,}$/) && !variable.isSecret) {
        unsafe.push(variable.key);
      }
    });
    setUnsafeVariables(unsafe);
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      // Save current state to history
      const historyRef = collection(db, 'envHistory');
      await setDoc(doc(historyRef), {
        appMode,
        envVariables,
        featureFlags,
        timestamp: new Date().toISOString(),
        updatedBy: user?.email || 'admin',
      });

      // Save current settings
      const settingsRef = doc(db, 'systemSettings', 'environment');
      await setDoc(settingsRef, {
        appMode,
        envVariables,
        featureFlags,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Environment settings saved successfully');
      loadHistory();
    } catch (error: any) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const addVariable = () => {
    if (!newVariable.key.trim()) {
      toast.error('Variable key is required');
      return;
    }

    if (envVariables.some(v => v.key === newVariable.key)) {
      toast.error('Variable key already exists');
      return;
    }

    setEnvVariables([...envVariables, { ...newVariable }]);
    setNewVariable({ key: '', value: '', type: 'string', isSecret: false, description: '' });
    toast.success('Variable added');
  };

  const removeVariable = (key: string) => {
    setEnvVariables(envVariables.filter(v => v.key !== key));
    toast.success('Variable removed');
  };

  const updateVariable = (key: string, field: string, value: any) => {
    setEnvVariables(envVariables.map(v =>
      v.key === key ? { ...v, [field]: value } : v
    ));
  };

  const toggleFeatureFlag = (id: string) => {
    setFeatureFlags(featureFlags.map(flag =>
      flag.id === id ? { ...flag, enabled: !flag.enabled } : flag
    ));
  };

  const exportEnv = () => {
    const envContent = envVariables
      .map(v => `${v.key}=${v.isSecret && !showSecrets ? '***' : v.value}`)
      .join('\n');
    
    const blob = new Blob([envContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `.env.${appMode}`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Environment file exported');
  };

  const importEnv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n');
      const imported: EnvVariable[] = [];

      lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;
        
        const [key, ...valueParts] = trimmed.split('=');
        const value = valueParts.join('=');
        
        if (key && value) {
          imported.push({
            key: key.trim(),
            value: value.trim(),
            type: 'string',
            isSecret: key.toLowerCase().includes('secret') || key.toLowerCase().includes('key') || key.toLowerCase().includes('password'),
            description: '',
          });
        }
      });

      setEnvVariables([...envVariables, ...imported]);
      toast.success(`Imported ${imported.length} variables`);
    } catch (error: any) {
      toast.error('Failed to import environment file');
    }
  };

  const tabs = [
    { id: 'variables', label: 'Environment Variables', icon: Key },
    { id: 'features', label: 'Feature Flags', icon: Shield },
    { id: 'history', label: 'Version History', icon: History },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Key className="h-10 w-10 text-purple-600" />
              Environment Variable Editor
            </h1>
            <p className="text-gray-600 mt-2">Manage API keys, database URLs, and feature flags securely</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportEnv}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <label className="cursor-pointer">
              <Button variant="outline" asChild>
                <span>
                  <Upload className="h-4 w-4 mr-2" />
                  Import
                </span>
              </Button>
              <input
                type="file"
                accept=".env,.txt"
                onChange={importEnv}
                className="hidden"
              />
            </label>
            <Button onClick={saveSettings} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>

        {/* App Mode */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>App Mode</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Label>Current Mode:</Label>
              <select
                value={appMode}
                onChange={(e) => setAppMode(e.target.value as any)}
                className="px-3 py-2 border rounded-md"
              >
                <option value="development">Development</option>
                <option value="production">Production</option>
              </select>
              <span className={`px-3 py-1 rounded text-sm ${
                appMode === 'production' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
              }`}>
                {appMode === 'production' ? '⚠️ Production' : '✅ Development'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Unsafe Variables Warning */}
        {unsafeVariables.length > 0 && (
          <Card className="mb-6 border-yellow-300 bg-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-yellow-800">
                <AlertTriangle className="h-5 w-5" />
                Unsafe Variables Detected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-yellow-700 mb-2">
                The following variables may contain sensitive data but are not marked as secrets:
              </p>
              <div className="flex flex-wrap gap-2">
                {unsafeVariables.map(key => (
                  <span key={key} className="px-2 py-1 bg-yellow-200 text-yellow-900 rounded text-sm">
                    {key}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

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

        {/* Environment Variables Tab */}
        {activeTab === 'variables' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Add New Variable</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Variable Key *</Label>
                    <Input
                      value={newVariable.key}
                      onChange={(e) => setNewVariable({ ...newVariable, key: e.target.value.toUpperCase().replace(/\s/g, '_') })}
                      placeholder="API_KEY"
                    />
                  </div>
                  <div>
                    <Label>Type</Label>
                    <select
                      value={newVariable.type}
                      onChange={(e) => setNewVariable({ ...newVariable, type: e.target.value as any })}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="string">String</option>
                      <option value="number">Number</option>
                      <option value="boolean">Boolean</option>
                      <option value="url">URL</option>
                      <option value="secret">Secret</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label>Value *</Label>
                  <Input
                    type={newVariable.isSecret && !showSecrets ? 'password' : 'text'}
                    value={newVariable.value}
                    onChange={(e) => setNewVariable({ ...newVariable, value: e.target.value })}
                    placeholder="Variable value"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Input
                    value={newVariable.description}
                    onChange={(e) => setNewVariable({ ...newVariable, description: e.target.value })}
                    placeholder="What is this variable used for?"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={newVariable.isSecret}
                    onCheckedChange={(checked) => setNewVariable({ ...newVariable, isSecret: checked })}
                  />
                  <Label>Mark as Secret (will be hidden)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={showSecrets}
                    onCheckedChange={setShowSecrets}
                  />
                  <Label>Show Secret Values</Label>
                </div>
                <Button onClick={addVariable}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Variable
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Environment Variables ({envVariables.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {envVariables.map((variable) => (
                    <div key={variable.key} className="p-4 border rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold">{variable.key}</span>
                          {variable.isSecret && (
                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">SECRET</span>
                          )}
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">{variable.type}</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeVariable(variable.key)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div>
                        <Label className="text-sm">Value</Label>
                        <Input
                          type={variable.isSecret && !showSecrets ? 'password' : 'text'}
                          value={variable.value}
                          onChange={(e) => updateVariable(variable.key, 'value', e.target.value)}
                          className="font-mono text-sm"
                        />
                      </div>
                      {variable.description && (
                        <p className="text-sm text-gray-500">{variable.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Feature Flags Tab */}
        {activeTab === 'features' && (
          <Card>
            <CardHeader>
              <CardTitle>Feature Flags</CardTitle>
              <CardDescription>Enable or disable application modules</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {featureFlags.map((flag) => (
                <div key={flag.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h3 className="font-semibold">{flag.name}</h3>
                    {flag.description && (
                      <p className="text-sm text-gray-500">{flag.description}</p>
                    )}
                  </div>
                  <Switch
                    checked={flag.enabled}
                    onCheckedChange={() => toggleFeatureFlag(flag.id)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Version History Tab */}
        {activeTab === 'history' && (
          <Card>
            <CardHeader>
              <CardTitle>Version History</CardTitle>
              <CardDescription>View previous versions of environment settings</CardDescription>
            </CardHeader>
            <CardContent>
              {envHistory.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No history found</div>
              ) : (
                <div className="space-y-2">
                  {envHistory.map((version) => (
                    <div key={version.id} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold">{version.appMode}</span>
                        <span className="text-sm text-gray-500">
                          {version.timestamp?.toDate?.()?.toLocaleString() || version.timestamp}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">Updated by: {version.updatedBy}</p>
                      <p className="text-sm text-gray-600">
                        Variables: {version.envVariables?.length || 0} | 
                        Features: {version.featureFlags?.filter((f: any) => f.enabled).length || 0} enabled
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

