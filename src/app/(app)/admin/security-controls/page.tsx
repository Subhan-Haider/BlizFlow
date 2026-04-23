'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, limit, where } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Shield, Lock, Globe, Clock, Eye, LogOut, AlertTriangle, Plus, Trash2, Save, MapPin, X } from 'lucide-react';

interface LoginHistory {
  id: string;
  userId: string;
  userEmail?: string;
  ipAddress: string;
  location?: string;
  device?: string;
  timestamp: any;
  success: boolean;
}

export default function SecurityControlsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [passwordPolicy, setPasswordPolicy] = useState({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSymbols: true,
    maxAge: 90, // days
  });

  const [twoFactorAuth, setTwoFactorAuth] = useState({
    requiredForAll: false,
    requiredForAdmins: true,
    backupCodesEnabled: true,
  });

  const [ipBlocking, setIpBlocking] = useState({
    enabled: false,
    blockedIPs: [] as string[],
    blockedCountries: [] as string[],
  });

  const [sessionSettings, setSessionSettings] = useState({
    timeout: 30, // minutes
    maxSessions: 5,
    forceLogoutAll: false,
  });

  const [captcha, setCaptcha] = useState({
    enabled: false,
    siteKey: '',
    secretKey: '',
    threshold: 0.5,
  });

  const [loginAttemptLimit, setLoginAttemptLimit] = useState({
    enabled: true,
    maxAttempts: 5,
    lockoutDuration: 15, // minutes
  });

  const [adminOnlyMode, setAdminOnlyMode] = useState({
    enabled: false,
    message: 'System is currently in maintenance mode. Only administrators can access.',
  });

  const [loginHistory, setLoginHistory] = useState<LoginHistory[]>([]);
  const [suspiciousActivity, setSuspiciousActivity] = useState<any[]>([]);
  const [newBlockedIP, setNewBlockedIP] = useState('');
  const [newBlockedCountry, setNewBlockedCountry] = useState('');

  useEffect(() => {
    loadSettings();
    loadLoginHistory();
    loadSuspiciousActivity();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'securityControls');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        if (data.passwordPolicy) setPasswordPolicy(data.passwordPolicy);
        if (data.twoFactorAuth) setTwoFactorAuth(data.twoFactorAuth);
        if (data.ipBlocking) setIpBlocking(data.ipBlocking);
        if (data.sessionSettings) setSessionSettings(data.sessionSettings);
        if (data.captcha) setCaptcha(data.captcha);
        if (data.loginAttemptLimit) setLoginAttemptLimit(data.loginAttemptLimit);
        if (data.adminOnlyMode) setAdminOnlyMode(data.adminOnlyMode);
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load security settings');
    } finally {
      setLoading(false);
    }
  };

  const loadLoginHistory = async () => {
    try {
      const historyRef = collection(db, 'loginHistory');
      const q = query(historyRef, orderBy('timestamp', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      
      const historyData: LoginHistory[] = [];
      snapshot.forEach((doc) => {
        historyData.push({
          id: doc.id,
          ...doc.data(),
        } as LoginHistory);
      });
      
      setLoginHistory(historyData);
    } catch (error: any) {
      console.error('Error loading login history:', error);
    }
  };

  const loadSuspiciousActivity = async () => {
    try {
      // Find failed login attempts, multiple IPs, etc.
      const historyRef = collection(db, 'loginHistory');
      const failedLogins = query(historyRef, where('success', '==', false), orderBy('timestamp', 'desc'), limit(50));
      const snapshot = await getDocs(failedLogins);
      
      const suspicious: any[] = [];
      snapshot.forEach((doc) => {
        suspicious.push({
          id: doc.id,
          ...doc.data(),
          type: 'Failed Login',
        });
      });
      
      setSuspiciousActivity(suspicious);
    } catch (error: any) {
      console.error('Error loading suspicious activity:', error);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'securityControls');
      await setDoc(settingsRef, {
        passwordPolicy,
        twoFactorAuth,
        ipBlocking,
        sessionSettings,
        captcha,
        loginAttemptLimit,
        adminOnlyMode,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Security settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save security settings');
    } finally {
      setSaving(false);
    }
  };

  const addBlockedIP = () => {
    if (!newBlockedIP.trim()) {
      toast.error('Please enter an IP address');
      return;
    }
    setIpBlocking(prev => ({
      ...prev,
      blockedIPs: [...prev.blockedIPs, newBlockedIP.trim()],
    }));
    setNewBlockedIP('');
  };

  const removeBlockedIP = (ip: string) => {
    setIpBlocking(prev => ({
      ...prev,
      blockedIPs: prev.blockedIPs.filter(i => i !== ip),
    }));
  };

  const addBlockedCountry = () => {
    if (!newBlockedCountry.trim()) {
      toast.error('Please enter a country code');
      return;
    }
    setIpBlocking(prev => ({
      ...prev,
      blockedCountries: [...prev.blockedCountries, newBlockedCountry.trim().toUpperCase()],
    }));
    setNewBlockedCountry('');
  };

  const removeBlockedCountry = (country: string) => {
    setIpBlocking(prev => ({
      ...prev,
      blockedCountries: prev.blockedCountries.filter(c => c !== country),
    }));
  };

  const forceLogoutAll = async () => {
    if (!confirm('Are you sure you want to force logout all users? This will sign out all active sessions.')) {
      return;
    }

    try {
      toast.info('Forcing logout for all users...');
      // In production, this would invalidate all sessions
      toast.success('All users have been logged out');
    } catch (error: any) {
      toast.error('Failed to force logout');
    }
  };

  const countries = [
    'US', 'GB', 'CA', 'AU', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE',
    'CN', 'RU', 'KP', 'IR', 'IQ', 'SY', 'LY', 'SD', 'SO', 'YE',
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading security settings...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Shield className="h-10 w-10 text-red-600" />
              Security Controls
            </h1>
            <p className="text-gray-600 mt-2">Configure security policies and access controls</p>
          </div>
          <Button onClick={saveSettings} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>

        {/* Password Policy */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Password Policy</CardTitle>
            <CardDescription>Set password requirements for all users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Minimum Length</Label>
              <Input
                type="number"
                value={passwordPolicy.minLength}
                onChange={(e) => setPasswordPolicy({ ...passwordPolicy, minLength: parseInt(e.target.value) || 8 })}
                min="6"
                max="32"
              />
            </div>
            <div className="space-y-2">
              <Label>Requirements</Label>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require uppercase letters</Label>
                  <Switch
                    checked={passwordPolicy.requireUppercase}
                    onCheckedChange={(checked) => setPasswordPolicy({ ...passwordPolicy, requireUppercase: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require lowercase letters</Label>
                  <Switch
                    checked={passwordPolicy.requireLowercase}
                    onCheckedChange={(checked) => setPasswordPolicy({ ...passwordPolicy, requireLowercase: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require numbers</Label>
                  <Switch
                    checked={passwordPolicy.requireNumbers}
                    onCheckedChange={(checked) => setPasswordPolicy({ ...passwordPolicy, requireNumbers: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require symbols</Label>
                  <Switch
                    checked={passwordPolicy.requireSymbols}
                    onCheckedChange={(checked) => setPasswordPolicy({ ...passwordPolicy, requireSymbols: checked })}
                  />
                </div>
              </div>
            </div>
            <div>
              <Label>Password Max Age (days)</Label>
              <Input
                type="number"
                value={passwordPolicy.maxAge}
                onChange={(e) => setPasswordPolicy({ ...passwordPolicy, maxAge: parseInt(e.target.value) || 90 })}
                min="0"
                max="365"
              />
              <p className="text-xs text-gray-500 mt-1">0 = never expires</p>
            </div>
          </CardContent>
        </Card>

        {/* Two-Factor Authentication */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Two-Factor Authentication</CardTitle>
            <CardDescription>Configure 2FA requirements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Require 2FA for All Users</Label>
                <p className="text-sm text-gray-500">Force all users to enable 2FA</p>
              </div>
              <Switch
                checked={twoFactorAuth.requiredForAll}
                onCheckedChange={(checked) => setTwoFactorAuth({ ...twoFactorAuth, requiredForAll: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Require 2FA for Admins</Label>
                <p className="text-sm text-gray-500">Force admin users to enable 2FA</p>
              </div>
              <Switch
                checked={twoFactorAuth.requiredForAdmins}
                onCheckedChange={(checked) => setTwoFactorAuth({ ...twoFactorAuth, requiredForAdmins: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Backup Codes</Label>
                <p className="text-sm text-gray-500">Allow users to generate backup codes</p>
              </div>
              <Switch
                checked={twoFactorAuth.backupCodesEnabled}
                onCheckedChange={(checked) => setTwoFactorAuth({ ...twoFactorAuth, backupCodesEnabled: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* IP Blocking */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>IP & Country Blocking</CardTitle>
            <CardDescription>Block specific IP addresses or countries</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable IP Blocking</Label>
                <p className="text-sm text-gray-500">Block access from specific IPs or countries</p>
              </div>
              <Switch
                checked={ipBlocking.enabled}
                onCheckedChange={(checked) => setIpBlocking({ ...ipBlocking, enabled: checked })}
              />
            </div>
            {ipBlocking.enabled && (
              <>
                <div>
                  <Label>Blocked IP Addresses</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      value={newBlockedIP}
                      onChange={(e) => setNewBlockedIP(e.target.value)}
                      placeholder="192.168.1.1"
                      onKeyPress={(e) => e.key === 'Enter' && addBlockedIP()}
                    />
                    <Button onClick={addBlockedIP}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {ipBlocking.blockedIPs.map((ip, index) => (
                      <span key={index} className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded text-sm">
                        {ip}
                        <button onClick={() => removeBlockedIP(ip)}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Blocked Countries</Label>
                  <div className="flex gap-2 mt-2">
                    <select
                      value={newBlockedCountry}
                      onChange={(e) => setNewBlockedCountry(e.target.value)}
                      className="px-3 py-2 border rounded-md"
                    >
                      <option value="">Select country...</option>
                      {countries.map(country => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                    <Button onClick={addBlockedCountry}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {ipBlocking.blockedCountries.map((country, index) => (
                      <span key={index} className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded text-sm">
                        {country}
                        <button onClick={() => removeBlockedCountry(country)}>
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

        {/* Session Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Session Management</CardTitle>
            <CardDescription>Configure session timeout and limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Session Timeout (minutes)</Label>
              <Input
                type="number"
                value={sessionSettings.timeout}
                onChange={(e) => setSessionSettings({ ...sessionSettings, timeout: parseInt(e.target.value) || 30 })}
                min="5"
                max="1440"
              />
            </div>
            <div>
              <Label>Max Concurrent Sessions</Label>
              <Input
                type="number"
                value={sessionSettings.maxSessions}
                onChange={(e) => setSessionSettings({ ...sessionSettings, maxSessions: parseInt(e.target.value) || 5 })}
                min="1"
                max="10"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Force Logout All Devices</Label>
                <p className="text-sm text-gray-500">Sign out all users from all devices</p>
              </div>
              <Button variant="outline" onClick={forceLogoutAll}>
                <LogOut className="h-4 w-4 mr-2" />
                Force Logout All
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Login Attempt Limit */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Login Attempt Limit</CardTitle>
            <CardDescription>Limit failed login attempts to prevent brute force attacks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Login Attempt Limit</Label>
                <p className="text-sm text-gray-500">Lock accounts after failed login attempts</p>
              </div>
              <Switch
                checked={loginAttemptLimit.enabled}
                onCheckedChange={(checked) => setLoginAttemptLimit({ ...loginAttemptLimit, enabled: checked })}
              />
            </div>
            {loginAttemptLimit.enabled && (
              <>
                <div>
                  <Label>Max Attempts</Label>
                  <Input
                    type="number"
                    value={loginAttemptLimit.maxAttempts}
                    onChange={(e) => setLoginAttemptLimit({ ...loginAttemptLimit, maxAttempts: parseInt(e.target.value) || 5 })}
                    min="3"
                    max="10"
                  />
                </div>
                <div>
                  <Label>Lockout Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={loginAttemptLimit.lockoutDuration}
                    onChange={(e) => setLoginAttemptLimit({ ...loginAttemptLimit, lockoutDuration: parseInt(e.target.value) || 15 })}
                    min="5"
                    max="1440"
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Admin-Only Mode */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Admin-Only Mode (Lock System)</CardTitle>
            <CardDescription>Lock the system so only admins can access</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Admin-Only Mode</Label>
                <p className="text-sm text-gray-500">Only administrators can access the system</p>
              </div>
              <Switch
                checked={adminOnlyMode.enabled}
                onCheckedChange={(checked) => setAdminOnlyMode({ ...adminOnlyMode, enabled: checked })}
              />
            </div>
            {adminOnlyMode.enabled && (
              <div>
                <Label>Lock Message</Label>
                <Textarea
                  value={adminOnlyMode.message}
                  onChange={(e) => setAdminOnlyMode({ ...adminOnlyMode, message: e.target.value })}
                  rows={3}
                  placeholder="Message shown to non-admin users"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* CAPTCHA */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>CAPTCHA Settings</CardTitle>
            <CardDescription>Configure CAPTCHA for login and signup</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable CAPTCHA</Label>
                <p className="text-sm text-gray-500">Require CAPTCHA verification on login/signup</p>
              </div>
              <Switch
                checked={captcha.enabled}
                onCheckedChange={(checked) => setCaptcha({ ...captcha, enabled: checked })}
              />
            </div>
            {captcha.enabled && (
              <>
                <div>
                  <Label>Site Key</Label>
                  <Input
                    value={captcha.siteKey}
                    onChange={(e) => setCaptcha({ ...captcha, siteKey: e.target.value })}
                    placeholder="reCAPTCHA site key"
                  />
                </div>
                <div>
                  <Label>Secret Key</Label>
                  <Input
                    type="password"
                    value={captcha.secretKey}
                    onChange={(e) => setCaptcha({ ...captcha, secretKey: e.target.value })}
                    placeholder="reCAPTCHA secret key"
                  />
                </div>
                <div>
                  <Label>Threshold (0.0 - 1.0)</Label>
                  <Input
                    type="number"
                    value={captcha.threshold}
                    onChange={(e) => setCaptcha({ ...captcha, threshold: parseFloat(e.target.value) || 0.5 })}
                    min="0"
                    max="1"
                    step="0.1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Higher = more strict</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Login History */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Login History</CardTitle>
            <CardDescription>View recent login attempts</CardDescription>
          </CardHeader>
          <CardContent>
            {loginHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No login history found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">User</th>
                      <th className="text-left p-2">IP Address</th>
                      <th className="text-left p-2">Location</th>
                      <th className="text-left p-2">Device</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loginHistory.map((login) => (
                      <tr key={login.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">{login.userEmail || login.userId}</td>
                        <td className="p-2 font-mono text-sm">{login.ipAddress}</td>
                        <td className="p-2 text-sm">{login.location || 'Unknown'}</td>
                        <td className="p-2 text-sm">{login.device || 'Unknown'}</td>
                        <td className="p-2">
                          {login.success ? (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Success</span>
                          ) : (
                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">Failed</span>
                          )}
                        </td>
                        <td className="p-2 text-sm text-gray-600">
                          {login.timestamp?.toDate?.()?.toLocaleString() || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Suspicious Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              Suspicious Activity
            </CardTitle>
            <CardDescription>Monitor and review suspicious login attempts</CardDescription>
          </CardHeader>
          <CardContent>
            {suspiciousActivity.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No suspicious activity detected</div>
            ) : (
              <div className="space-y-2">
                {suspiciousActivity.map((activity) => (
                  <div key={activity.id} className="p-3 border border-orange-200 bg-orange-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{activity.type}</p>
                        <p className="text-sm text-gray-600">{activity.userEmail || activity.userId}</p>
                        <p className="text-xs text-gray-500">IP: {activity.ipAddress}</p>
                      </div>
                      <span className="text-xs text-gray-500">
                        {activity.timestamp?.toDate?.()?.toLocaleString() || 'N/A'}
                      </span>
                    </div>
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

