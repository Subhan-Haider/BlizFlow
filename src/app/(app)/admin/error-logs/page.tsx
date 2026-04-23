'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, query, where, orderBy, limit, Timestamp, onSnapshot, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { AlertTriangle, Download, Filter, RefreshCw, Mail, Bug, XCircle, AlertCircle, Info, Trash2, Eye } from 'lucide-react';

interface ErrorLog {
  id: string;
  type: 'error' | 'warning' | 'info' | 'fatal';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  stack?: string;
  userId?: string;
  userEmail?: string;
  api?: string;
  endpoint?: string;
  timestamp: any;
  resolved: boolean;
  metadata?: any;
}

export default function ErrorLogsPage() {
  const { user } = useUser();
  const [logs, setLogs] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [realTime, setRealTime] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    severity: '',
    userId: '',
    api: '',
    startDate: '',
    endDate: '',
    search: '',
  });
  const [settings, setSettings] = useState({
    debugMode: false,
    emailAlerts: true,
    alertEmail: 'admin@example.com',
    sentryEnabled: false,
    sentryDsn: '',
    logRocketEnabled: false,
    logRocketAppId: '',
  });

  useEffect(() => {
    loadSettings();
    if (realTime) {
      const unsubscribe = subscribeToLogs();
      return () => unsubscribe();
    } else {
      loadLogs();
    }
  }, [realTime, filters]);

  const loadSettings = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'errorLogging');
      const settingsDoc = await getDoc(settingsRef);
      if (settingsDoc.exists()) {
        setSettings({ ...settings, ...settingsDoc.data() });
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
    }
  };

  const subscribeToLogs = () => {
    let q = query(collection(db, 'errorLogs'), orderBy('timestamp', 'desc'), limit(100));

    return onSnapshot(q, (snapshot) => {
      const logsData: ErrorLog[] = [];
      snapshot.forEach((doc) => {
        logsData.push({
          id: doc.id,
          ...doc.data(),
        } as ErrorLog);
      });
      
      // Apply filters
      let filtered = applyFilters(logsData);
      setLogs(filtered);
      setLoading(false);
    }, (error) => {
      console.error('Error subscribing to logs:', error);
      setLoading(false);
    });
  };

  const loadLogs = async () => {
    setLoading(true);
    try {
      let q = query(collection(db, 'errorLogs'), orderBy('timestamp', 'desc'), limit(1000));
      
      const snapshot = await getDocs(q);
      const logsData: ErrorLog[] = [];
      snapshot.forEach((doc) => {
        logsData.push({
          id: doc.id,
          ...doc.data(),
        } as ErrorLog);
      });
      
      const filtered = applyFilters(logsData);
      setLogs(filtered);
    } catch (error: any) {
      console.error('Error loading logs:', error);
      toast.error('Failed to load error logs');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (data: ErrorLog[]) => {
    let filtered = data;
    
    if (filters.type) {
      filtered = filtered.filter(log => log.type === filters.type);
    }
    
    if (filters.severity) {
      filtered = filtered.filter(log => log.severity === filters.severity);
    }
    
    if (filters.userId) {
      filtered = filtered.filter(log => log.userId === filters.userId);
    }
    
    if (filters.api) {
      filtered = filtered.filter(log => log.api?.toLowerCase().includes(filters.api.toLowerCase()));
    }
    
    if (filters.startDate) {
      const start = new Date(filters.startDate);
      filtered = filtered.filter(log => {
        const logDate = log.timestamp?.toDate?.() || new Date(log.timestamp);
        return logDate >= start;
      });
    }
    
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      filtered = filtered.filter(log => {
        const logDate = log.timestamp?.toDate?.() || new Date(log.timestamp);
        return logDate <= end;
      });
    }
    
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(log =>
        log.message?.toLowerCase().includes(searchLower) ||
        log.stack?.toLowerCase().includes(searchLower) ||
        log.userEmail?.toLowerCase().includes(searchLower)
      );
    }
    
    return filtered;
  };

  const downloadLogs = (format: 'csv' | 'json') => {
    if (logs.length === 0) {
      toast.error('No logs to download');
      return;
    }

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `error-logs-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Logs downloaded as JSON');
    } else {
      // CSV
      const headers = ['ID', 'Type', 'Severity', 'Message', 'User', 'API', 'Timestamp', 'Resolved'];
      const rows = logs.map(log => [
        log.id,
        log.type,
        log.severity,
        log.message?.replace(/,/g, ';') || '',
        log.userEmail || log.userId || 'N/A',
        log.api || 'N/A',
        log.timestamp?.toDate?.()?.toISOString() || 'N/A',
        log.resolved ? 'Yes' : 'No',
      ]);
      
      const csv = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `error-logs-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Logs downloaded as CSV');
    }
  };

  const saveSettings = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'errorLogging');
      await setDoc(settingsRef, settings);
      toast.success('Settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save settings');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-300';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'fatal':
        return <XCircle className="h-4 w-4" />;
      case 'error':
        return <AlertCircle className="h-4 w-4" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Bug className="h-10 w-10 text-red-600" />
              Error Logging & Monitoring
            </h1>
            <p className="text-gray-600 mt-2">Monitor and manage application errors</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => loadLogs()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" onClick={() => downloadLogs('csv')}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => downloadLogs('json')}>
              <Download className="h-4 w-4 mr-2" />
              Export JSON
            </Button>
          </div>
        </div>

        {/* Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Error Logging Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Debug Mode</Label>
                  <p className="text-sm text-gray-500">Enable detailed error logging</p>
                </div>
                <Switch
                  checked={settings.debugMode}
                  onCheckedChange={(checked) => setSettings({ ...settings, debugMode: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email Alerts for Fatal Errors</Label>
                  <p className="text-sm text-gray-500">Send email notifications for critical errors</p>
                </div>
                <Switch
                  checked={settings.emailAlerts}
                  onCheckedChange={(checked) => setSettings({ ...settings, emailAlerts: checked })}
                />
              </div>
              {settings.emailAlerts && (
                <div>
                  <Label>Alert Email Address</Label>
                  <Input
                    value={settings.alertEmail}
                    onChange={(e) => setSettings({ ...settings, alertEmail: e.target.value })}
                    type="email"
                    placeholder="admin@example.com"
                  />
                </div>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <Label>Real-time Updates</Label>
                  <p className="text-sm text-gray-500">Auto-refresh error logs</p>
                </div>
                <Switch
                  checked={realTime}
                  onCheckedChange={setRealTime}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Sentry Integration</Label>
                  <p className="text-sm text-gray-500">Integrate with Sentry for error tracking</p>
                </div>
                <Switch
                  checked={settings.sentryEnabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, sentryEnabled: checked })}
                />
              </div>
              {settings.sentryEnabled && (
                <div>
                  <Label>Sentry DSN</Label>
                  <Input
                    value={settings.sentryDsn}
                    onChange={(e) => setSettings({ ...settings, sentryDsn: e.target.value })}
                    placeholder="https://...@sentry.io/..."
                    type="password"
                  />
                </div>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable LogRocket Integration</Label>
                  <p className="text-sm text-gray-500">Integrate with LogRocket for session replay</p>
                </div>
                <Switch
                  checked={settings.logRocketEnabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, logRocketEnabled: checked })}
                />
              </div>
              {settings.logRocketEnabled && (
                <div>
                  <Label>LogRocket App ID</Label>
                  <Input
                    value={settings.logRocketAppId}
                    onChange={(e) => setSettings({ ...settings, logRocketAppId: e.target.value })}
                    placeholder="app-id"
                    type="password"
                  />
                </div>
              )}
            </div>
            <Button onClick={saveSettings}>
              Save Settings
            </Button>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label>Search</Label>
                <Input
                  placeholder="Search logs..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
              </div>
              <div>
                <Label>Type</Label>
                <select
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="">All Types</option>
                  <option value="fatal">Fatal</option>
                  <option value="error">Error</option>
                  <option value="warning">Warning</option>
                  <option value="info">Info</option>
                </select>
              </div>
              <div>
                <Label>Severity</Label>
                <select
                  value={filters.severity}
                  onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="">All Severities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <Label>User ID</Label>
                <Input
                  placeholder="User ID"
                  value={filters.userId}
                  onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
                />
              </div>
              <div>
                <Label>API</Label>
                <Input
                  placeholder="API name"
                  value={filters.api}
                  onChange={(e) => setFilters({ ...filters, api: e.target.value })}
                />
              </div>
              <div>
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                />
              </div>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => setFilters({
                    type: '',
                    severity: '',
                    userId: '',
                    api: '',
                    startDate: '',
                    endDate: '',
                    search: '',
                  })}
                  className="w-full"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Errors</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {logs.filter(l => l.type === 'error' || l.type === 'fatal').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Critical Errors</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-800">
                {logs.filter(l => l.severity === 'critical').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Unresolved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">
                {logs.filter(l => !l.resolved).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {logs.length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Error Logs List */}
        <Card>
          <CardHeader>
            <CardTitle>Error Logs ({logs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading logs...</div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No error logs found</div>
            ) : (
              <div className="space-y-4">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-4 border rounded-lg ${getSeverityColor(log.severity)}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getTypeIcon(log.type)}
                        <span className="font-semibold uppercase">{log.type}</span>
                        <span className="text-xs px-2 py-1 bg-white/50 rounded">
                          {log.severity}
                        </span>
                        {log.resolved && (
                          <span className="text-xs px-2 py-1 bg-green-200 rounded">Resolved</span>
                        )}
                      </div>
                      <span className="text-xs">
                        {log.timestamp?.toDate?.()?.toLocaleString() || 'Unknown time'}
                      </span>
                    </div>
                    <p className="text-sm mb-2 font-medium">{log.message}</p>
                    {log.userEmail && (
                      <p className="text-xs mb-1">User: {log.userEmail}</p>
                    )}
                    {log.api && (
                      <p className="text-xs mb-1">API: {log.api} {log.endpoint && `(${log.endpoint})`}</p>
                    )}
                    {log.stack && (
                      <details className="mt-2">
                        <summary className="text-xs cursor-pointer">Stack Trace</summary>
                        <pre className="text-xs mt-2 p-2 bg-black/10 rounded overflow-x-auto">
                          {log.stack}
                        </pre>
                      </details>
                    )}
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

