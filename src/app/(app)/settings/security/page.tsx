'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '@/firebase';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider, RecaptchaVerifier, ConfirmationResult } from 'firebase/auth';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Shield, Lock, Eye, EyeOff, Smartphone, Monitor, Mail, Trash2, Plus, KeyRound, AlertTriangle, ShieldCheck } from 'lucide-react';
import twoFactorService from '@/services/twoFactorService';
import { QRCodeSVG } from 'qrcode.react';
import { requestAccountDeletion, getAccountDeletionStatus, cancelAccountDeletion, AccountDeletionRequest } from '@/services/accountDeletionService';
import passkeyService, { PasskeyCredential } from '@/services/passkeyService';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

export default function SecuritySettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Settings state
  const [settings, setSettings] = useState({
    sessionTimeout: 30,
    loginAlerts: true,
    suspiciousActivityAlerts: true,
  });

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(true);
  const [twoFactorMethod, setTwoFactorMethod] = useState<'app' | 'email' | 'phone' | null>(null);
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying2FA, setIsVerifying2FA] = useState(false);

  // Passkey state
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [passkeys, setPasskeys] = useState<PasskeyCredential[]>([]);
  const [showPasskeyDialog, setShowPasskeyDialog] = useState(false);
  const [passkeyName, setPasskeyName] = useState('');
  const [registeringPasskey, setRegisteringPasskey] = useState(false);

  // Account deletion state
  const [userRole, setUserRole] = useState<string | null>(null);
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletionRequest | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    if (user) {
      loadSettings();
      load2FAStatus();
      loadDeletionStatus();
      setPasskeySupported(passkeyService.isSupported());
      loadPasskeys();
    }
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    try {
      const settingsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'security'));
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setSettings({
          sessionTimeout: data.sessionTimeout ?? 30,
          loginAlerts: data.loginAlerts ?? true,
          suspiciousActivityAlerts: data.suspiciousActivityAlerts ?? true,
        });
      }
      
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        setUserRole(userDoc.data().role || 'owner');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const load2FAStatus = async () => {
    if (!user) return;
    setTwoFactorLoading(true);
    try {
      const enabled = await twoFactorService.is2FAEnabled(user.uid);
      setTwoFactorEnabled(enabled);
      const twoFactorDoc = await getDoc(doc(db, 'users', user.uid, 'security', 'twoFactor'));
      if (twoFactorDoc.exists()) {
        setTwoFactorMethod(twoFactorDoc.data().method || 'app');
      }
    } catch (error) {
      console.error('Error loading 2FA status:', error);
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const loadPasskeys = async () => {
    if (!user) return;
    try {
      const userPasskeys = await passkeyService.getUserPasskeys(user.uid);
      setPasskeys(userPasskeys);
    } catch (error) {
      console.error('Error loading passkeys:', error);
    }
  };

  const loadDeletionStatus = async () => {
    if (!user) return;
    try {
      const status = await getAccountDeletionStatus(user.uid);
      setDeletionStatus(status);
    } catch (error) {
      console.error('Error loading deletion status:', error);
    }
  };

  // --- Handlers ---
  const handleSaveSettings = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'security'), {
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      toast.success('Security settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }

    setPasswordLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser!, credential);
      await updatePassword(auth.currentUser!, newPassword);
      toast.success('Password updated successfully');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (error: any) {
      if (error.code === 'auth/wrong-password') toast.error('Current password is incorrect');
      else toast.error(error.message || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleRegisterPasskey = async () => {
    if (!user || !user.email) return;
    if (!passkeyName.trim()) { toast.error('Please enter a passkey name'); return; }
    
    setRegisteringPasskey(true);
    try {
      const result = await passkeyService.registerPasskey(user.uid, user.displayName || 'User', user.email, passkeyName.trim());
      if (result.success) {
        toast.success('Passkey registered');
        setShowPasskeyDialog(false);
        setPasskeyName('');
        await loadPasskeys();
      } else {
        toast.error(result.error || 'Failed to register passkey');
      }
    } catch (error: any) {
      toast.error('Passkey registration cancelled or failed');
    } finally {
      setRegisteringPasskey(false);
    }
  };

  const handleDeletePasskey = async (passkeyId: string) => {
    if (!user || !confirm('Delete this passkey?')) return;
    try {
      const result = await passkeyService.deletePasskey(passkeyId, user.uid);
      if (result.success) {
        toast.success('Passkey deleted');
        await loadPasskeys();
      } else toast.error('Failed to delete passkey');
    } catch (error) {
      toast.error('Failed to delete passkey');
    }
  };

  const handleSetup2FA = async (method: 'app' | 'email') => {
    if (!user) return;
    setTwoFactorMethod(method);
    try {
      if (method === 'app') {
        const { secret, qrCode } = await twoFactorService.generateSecret(user.uid);
        setQrCodeUrl(qrCode);
        setSetupSecret(secret);
        setShow2FASetup(true);
      } else if (method === 'email') {
        const result = await twoFactorService.enableEmail2FA(user.uid, user.email!);
        if (result.success) {
          toast.success(result.message);
          setShow2FASetup(true);
        } else toast.error(result.message);
      }
    } catch (error: any) {
      toast.error('Failed to initiate 2FA setup');
    }
  };

  const handleVerifySetup = async () => {
    if (!user || !verificationCode) return;
    setIsVerifying2FA(true);
    try {
      let success = false;
      if (twoFactorMethod === 'app') success = await twoFactorService.enable2FA(user.uid, verificationCode);
      else if (twoFactorMethod === 'email') success = await twoFactorService.verifyAndEnableEmail2FA(user.uid, user.email!, verificationCode);
      
      if (success) {
        toast.success('Two-factor authentication enabled');
        setTwoFactorEnabled(true);
        setShow2FASetup(false);
        setVerificationCode('');
      } else {
        toast.error('Invalid verification code');
      }
    } catch (error) {
      toast.error('Failed to verify code');
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const handleRequestDeletion = async () => {
    if (!user || !user.email) return;
    try {
      const result = await requestAccountDeletion(user.uid, user.email, 'User requested from settings');
      if (result.success) {
        toast.success('Account deletion scheduled');
        setShowDeleteDialog(false);
        await loadDeletionStatus();
      } else toast.error('Failed to request deletion');
    } catch (error) {
      toast.error('Failed to request deletion');
    }
  };

  const handleCancelDeletion = async () => {
    if (!user) return;
    try {
      const result = await cancelAccountDeletion(user.uid);
      if (result.success) {
        toast.success('Deletion request cancelled');
        await loadDeletionStatus();
      } else toast.error('Failed to cancel deletion');
    } catch (error) {
      toast.error('Failed to cancel deletion');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Security</h2>
          <p className="text-muted-foreground mt-1">Manage your account security and authentication preferences</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Password Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Change Password
              </CardTitle>
              <CardDescription>Update your password to keep your account secure.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label>Current Password</Label>
                  <div className="relative">
                    <Input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                    <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-2.5 text-muted-foreground">
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>New Password</Label>
                    <div className="relative">
                      <Input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        className="pr-10"
                      />
                      <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-2.5 text-muted-foreground">
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Confirm Password</Label>
                    <div className="relative">
                      <Input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className="pr-10"
                      />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-2.5 text-muted-foreground">
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={passwordLoading}>
                    {passwordLoading ? 'Updating...' : 'Update Password'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Two-Factor Authentication */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Smartphone className="h-5 w-5" />
                Two-Factor Authentication (2FA)
              </CardTitle>
              <CardDescription>Add an extra layer of security to your account.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/20">
                <div>
                  <p className="font-semibold">Two-Factor Authentication is {twoFactorEnabled ? 'Enabled' : 'Disabled'}</p>
                  <p className="text-sm text-muted-foreground mt-1">Require a verification code when signing in.</p>
                </div>
                <Badge variant={twoFactorEnabled ? 'default' : 'secondary'} className={twoFactorEnabled ? 'bg-green-600 text-white' : ''}>
                  {twoFactorEnabled ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              {!twoFactorEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button 
                    className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-border bg-card hover:bg-muted/50 hover:border-primary/50 transition-all text-center" 
                    onClick={() => handleSetup2FA('app')}
                  >
                    <div className="p-3 rounded-full bg-primary/10">
                      <Monitor className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Authenticator App</p>
                      <p className="text-xs text-muted-foreground font-normal mt-1">Google Authenticator, Authy, etc.</p>
                    </div>
                  </button>
                  <button 
                    className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-border bg-card hover:bg-muted/50 hover:border-primary/50 transition-all text-center" 
                    onClick={() => handleSetup2FA('email')}
                  >
                    <div className="p-3 rounded-full bg-primary/10">
                      <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Email Verification</p>
                      <p className="text-xs text-muted-foreground font-normal mt-1">Receive codes via email</p>
                    </div>
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-8">
          
          {/* Settings / Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Security Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Session Timeout (Minutes)</Label>
                <Input
                  type="number"
                  value={settings.sessionTimeout}
                  onChange={(e) => setSettings({ ...settings, sessionTimeout: Number(e.target.value) })}
                />
              </div>
              <div className="flex items-center justify-between py-2 border-t mt-4">
                <div className="space-y-0.5">
                  <Label>Login Alerts</Label>
                  <p className="text-xs text-muted-foreground">Notify on new device logins</p>
                </div>
                <Switch checked={settings.loginAlerts} onCheckedChange={(v) => setSettings({ ...settings, loginAlerts: v })} />
              </div>
              <div className="flex items-center justify-between py-2 border-t">
                <div className="space-y-0.5">
                  <Label>Security Alerts</Label>
                  <p className="text-xs text-muted-foreground">Notify on suspicious activity</p>
                </div>
                <Switch checked={settings.suspiciousActivityAlerts} onCheckedChange={(v) => setSettings({ ...settings, suspiciousActivityAlerts: v })} />
              </div>
              <Button onClick={handleSaveSettings} disabled={saving} className="w-full mt-2">
                {saving ? 'Saving...' : 'Save Preferences'}
              </Button>
            </CardContent>
          </Card>

          {/* Passkeys */}
          {passkeySupported && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <KeyRound className="h-5 w-5" />
                  Passkeys
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowPasskeyDialog(true)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Sign in safely with your face, fingerprint, or device PIN.</p>
                {passkeys.length > 0 ? (
                  <div className="space-y-2">
                    {passkeys.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-3 rounded-md border text-sm">
                        <span className="font-medium truncate mr-2">{p.name}</span>
                        <Button variant="ghost" size="icon" onClick={() => handleDeletePasskey(p.id!)} className="h-8 w-8 text-destructive hover:bg-destructive/10">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground border rounded-md border-dashed bg-muted/10">
                    <p className="text-sm">No passkeys registered</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Danger Zone */}
          {(userRole === 'owner' || userRole === 'admin' || userRole === 'super_admin') && (
            <Card className="border-red-200">
              <CardHeader>
                <CardTitle className="text-lg text-red-600 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent>
                {deletionStatus?.status === 'pending' ? (
                  <div className="space-y-4">
                    <p className="text-sm font-medium text-amber-600">Account deletion scheduled for {deletionStatus.scheduledDeletionDate?.toLocaleDateString()}</p>
                    <Button variant="outline" className="w-full" onClick={handleCancelDeletion}>Cancel Deletion</Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">Permanently delete your account and all associated data.</p>
                    <Button variant="destructive" className="w-full" onClick={() => setShowDeleteDialog(true)}>Delete Account</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

        </div>
      </div>

      {/* Passkey Registration Dialog */}
      <Dialog open={showPasskeyDialog} onOpenChange={setShowPasskeyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register New Passkey</DialogTitle>
            <DialogDescription>Enter a recognizable name for this device.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Device Name</Label>
              <Input
                value={passkeyName}
                onChange={e => setPasskeyName(e.target.value)}
                placeholder="e.g. Personal iPhone"
              />
            </div>
            <Button onClick={handleRegisterPasskey} className="w-full" disabled={registeringPasskey}>
              {registeringPasskey ? 'Registering...' : 'Register Passkey'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 2FA Setup Dialog */}
      <AlertDialog open={show2FASetup} onOpenChange={setShow2FASetup}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Setup Two-Factor Authentication</AlertDialogTitle>
            <AlertDialogDescription>
              {twoFactorMethod === 'app'
                ? 'Scan the QR code with your Authenticator app (Google Authenticator, Authy).'
                : 'A verification code has been sent to your email.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4 space-y-6 flex flex-col items-center">
            {twoFactorMethod === 'app' && qrCodeUrl && (
              <div className="p-4 bg-white rounded-lg shadow-sm border">
                <QRCodeSVG value={qrCodeUrl} size={180} />
              </div>
            )}
            {twoFactorMethod === 'app' && setupSecret && (
              <div className="w-full bg-muted p-3 rounded-md text-center">
                <p className="text-xs text-muted-foreground mb-1">Manual Setup Key</p>
                <code className="text-sm font-mono font-medium">{setupSecret}</code>
              </div>
            )}
            <div className="w-full space-y-2">
              <Label className="text-center block">Verification Code</Label>
              <Input
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="text-center text-2xl tracking-widest h-14"
                maxLength={6}
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setShow2FASetup(false); setVerificationCode(''); }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleVerifySetup} disabled={!verificationCode || isVerifying2FA}>
              {isVerifying2FA ? 'Verifying...' : 'Verify & Enable'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Account Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600">Delete Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete your account? This action cannot be undone after the 15-day grace period.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRequestDeletion} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Confirm Deletion
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
