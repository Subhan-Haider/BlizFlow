'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '@/firebase';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider, RecaptchaVerifier, linkWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Shield, Lock, Eye, EyeOff, Key, Smartphone, Activity, Monitor, KeyRound, Bell, Plus, Trash2, ShieldCheck, Mail, Clock, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import twoFactorService from '@/services/twoFactorService';
import { QRCodeSVG } from 'qrcode.react';
import { requestAccountDeletion, getAccountDeletionStatus, cancelAccountDeletion, AccountDeletionRequest } from '@/services/accountDeletionService';
import passkeyService, { PasskeyCredential } from '@/services/passkeyService';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export default function SecuritySettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loadingDeletionStatus, setLoadingDeletionStatus] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletionReason, setDeletionReason] = useState('');
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletionRequest | null>(null);
  const [cancellingDeletion, setCancellingDeletion] = useState(false);
  const [settings, setSettings] = useState({
    sessionTimeout: 30, // minutes
    loginAlerts: true,
    suspiciousActivityAlerts: true,
    ipWhitelist: [] as string[],
  });

  const [newIp, setNewIp] = useState('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [twoFactorMethod, setTwoFactorMethod] = useState<'app' | 'email' | 'phone' | null>(null);
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isVerifying2FA, setIsVerifying2FA] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [userPhone, setUserPhone] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [showDangerZone, setShowDangerZone] = useState(false);

  // Passkey state
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [passkeys, setPasskeys] = useState<PasskeyCredential[]>([]);
  const [loadingPasskeys, setLoadingPasskeys] = useState(false);
  const [showPasskeyDialog, setShowPasskeyDialog] = useState(false);
  const [passkeyName, setPasskeyName] = useState('');
  const [registeringPasskey, setRegisteringPasskey] = useState(false);

  useEffect(() => {
    if (user) {
      loadSettings();
      loadDeletionStatus();
      load2FAStatus();
      setPasskeySupported(passkeyService.isSupported());
      loadPasskeys();
    }
  }, [user]);

  const load2FAStatus = async () => {
    if (!user) return;
    setTwoFactorLoading(true);
    try {
      const enabled = await twoFactorService.is2FAEnabled(user.uid);
      setTwoFactorEnabled(enabled);

      const twoFactorDoc = await getDoc(doc(db, 'users', user.uid, 'security', 'twoFactor'));
      if (twoFactorDoc.exists()) {
        const data = twoFactorDoc.data();
        setTwoFactorMethod(data.method || 'app');
        if (data.backupCodes) setBackupCodes(data.backupCodes);
      }

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUserPhone(userData.phone || null);
        setUserRole(userData.role || 'owner');
      }
    } catch (error) {
      console.error('Error loading 2FA status:', error);
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const loadPasskeys = async () => {
    if (!user) return;
    setLoadingPasskeys(true);
    try {
      const userPasskeys = await passkeyService.getUserPasskeys(user.uid);
      setPasskeys(userPasskeys);
    } catch (error) {
      console.error('Error loading passkeys:', error);
      toast.error('Failed to load passkeys');
    } finally {
      setLoadingPasskeys(false);
    }
  };

  const handleRegisterPasskey = async () => {
    if (!user || !user.email) {
      toast.error('User information not available');
      return;
    }

    if (!passkeyName.trim()) {
      toast.error('Please enter a name for your passkey');
      return;
    }

    setRegisteringPasskey(true);
    try {
      const result = await passkeyService.registerPasskey(
        user.uid,
        user.displayName || 'User',
        user.email,
        passkeyName.trim()
      );

      if (result.success) {
        toast.success('Passkey registered successfully!');
        setShowPasskeyDialog(false);
        setPasskeyName('');
        await loadPasskeys();
      } else {
        toast.error(result.error || 'Failed to register passkey');
      }
    } catch (error: any) {
      console.error('Error registering passkey:', error);
      if (error.name === 'NotAllowedError') {
        toast.error('Passkey registration was cancelled');
      } else {
        toast.error(error.message || 'Failed to register passkey');
      }
    } finally {
      setRegisteringPasskey(false);
    }
  };

  const handleDeletePasskey = async (passkeyId: string) => {
    if (!user) return;

    if (!confirm('Are you sure you want to delete this passkey? You will need to register a new one to use passkey authentication again.')) {
      return;
    }

    try {
      const result = await passkeyService.deletePasskey(passkeyId, user.uid);
      if (result.success) {
        toast.success('Passkey deleted successfully');
        await loadPasskeys();
      } else {
        toast.error(result.error || 'Failed to delete passkey');
      }
    } catch (error: any) {
      console.error('Error deleting passkey:', error);
      toast.error('Failed to delete passkey');
    }
  };

  const handleSetup2FA = async (method: 'app' | 'email' | 'phone') => {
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
        } else {
          toast.error(result.message);
        }
      } else if (method === 'phone') {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        const phone = userDoc.data()?.phone;

        if (!phone) {
          toast.error('Please verify your phone number in Profile settings first.');
          return;
        }

        if (!phone.startsWith('+')) {
          toast.error('The phone number associated with your account (' + phone + ') is missing a country code (+). Please update it in Profile settings.');
          return;
        }

        // Initiate Firebase Phone Auth for MFA setup
        try {
          // Clear previous verifier if any, ensuring DOM is fresh
          if (recaptchaVerifier) {
            try { recaptchaVerifier.clear(); } catch (e) { }
          }

          const verifier = new RecaptchaVerifier(auth, 'recaptcha-container-security', {
            size: 'invisible',
            callback: () => {
              console.log('reCAPTCHA verified for Security');
            }
          });
          setRecaptchaVerifier(verifier);

          const result = await linkWithPhoneNumber(auth.currentUser!, phone, verifier);
          setConfirmationResult(result);

          await twoFactorService.enablePhone2FA(user.uid, phone);
          setShow2FASetup(true);
          toast.success('Verification code sent to ' + phone);
        } catch (err: any) {
          console.error('Phone setup error:', err);
          if (err.code === 'auth/operation-not-allowed') {
            toast.error('Phone authentication is disabled in Firebase Console.');
          } else if (err.code === 'auth/billing-not-enabled') {
            toast.error('Firebase SMS services require a billing plan. Please upgrade to the Blaze plan.');
          } else if (err.code === 'auth/invalid-phone-number') {
            toast.error('The phone number format is invalid. Please ensure it starts with + followed by the country code (e.g., +1234567890).');
          } else {
            toast.error(err.message || 'Failed to send SMS code');
          }
        }
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to initiate 2FA setup');
    }
  };

  const handleVerifySetup = async () => {
    if (!user || !verificationCode) return;
    setIsVerifying2FA(true);
    try {
      let success = false;
      if (twoFactorMethod === 'app') {
        success = await twoFactorService.enable2FA(user.uid, verificationCode);
      } else if (twoFactorMethod === 'email') {
        success = await twoFactorService.verifyAndEnableEmail2FA(user.uid, user.email!, verificationCode);
      } else if (twoFactorMethod === 'phone' && confirmationResult) {
        try {
          await confirmationResult.confirm(verificationCode);
          success = await twoFactorService.verifyAndEnablePhone2FA(user.uid, userPhone || '');
        } catch (err) {
          console.error('Phone verification failed:', err);
          success = false;
        }
      }

      if (success) {
        toast.success('2FA enabled successfully!');
        setTwoFactorEnabled(true);
        setShow2FASetup(false);
        setVerificationCode('');

        const codes = await twoFactorService.generateBackupCodes(user.uid);
        setBackupCodes(codes);
        setShowBackupCodes(true);
      } else {
        toast.error('Invalid verification code. Please try again.');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to verify 2FA');
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const handleDisable2FA = async () => {
    if (!user || !verificationCode) return;
    setIsVerifying2FA(true);
    try {
      const success = await twoFactorService.disable2FA(user.uid, verificationCode);
      if (success) {
        toast.success('2FA disabled successfully');
        setTwoFactorEnabled(false);
        setTwoFactorMethod(null);
        setVerificationCode('');
      } else {
        toast.error('Invalid verification code');
      }
    } catch (error) {
      toast.error('Failed to disable 2FA');
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const loadSettings = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const settingsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'security'));
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setSettings({
          sessionTimeout: data.sessionTimeout ?? 30,
          loginAlerts: data.loginAlerts ?? true,
          suspiciousActivityAlerts: data.suspiciousActivityAlerts ?? true,
          ipWhitelist: data.ipWhitelist ?? [],
        });
      }
    } catch (error) {
      console.error('Error loading security settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDeletionStatus = async () => {
    if (!user) return;
    setLoadingDeletionStatus(true);
    try {
      const status = await getAccountDeletionStatus(user.uid);
      setDeletionStatus(status);
    } catch (error) {
      console.error('Error loading deletion status:', error);
      setDeletionStatus(null);
    } finally {
      setLoadingDeletionStatus(false);
    }
  };

  const handleRequestDeletion = async () => {
    if (!user || !user.email) return;

    setDeletingAccount(true);
    try {
      const combinedReason = [
        ...selectedReasons,
        deletionReason.trim()
      ].filter(Boolean).join(' | ');

      const result = await requestAccountDeletion(user.uid, user.email, combinedReason);

      if (result.success) {
        toast.success(`Account deletion scheduled. Your account will be deleted on ${result.scheduledDate?.toLocaleDateString()}. You can cancel this request anytime within 15 days.`);
        setShowDeleteDialog(false);
        setDeletionReason('');
        setSelectedReasons([]);
        await loadDeletionStatus();
      } else {
        toast.error(result.error || 'Failed to request account deletion');
      }
    } catch (error: any) {
      console.error('Error requesting account deletion:', error);
      toast.error('Failed to request account deletion');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleCancelDeletion = async () => {
    if (!user) return;
    setCancellingDeletion(true);
    try {
      const result = await cancelAccountDeletion(user.uid);
      if (result.success) {
        toast.success('Account deletion request cancelled.');
        await loadDeletionStatus();
      } else {
        toast.error(result.error || 'Failed to cancel account deletion.');
      }
    } catch (error) {
      console.error('Error cancelling deletion:', error);
      toast.error('Failed to cancel account deletion.');
    } finally {
      setCancellingDeletion(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) {
      toast.error('You must be logged in');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setPasswordLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser!, credential);
      await updatePassword(auth.currentUser!, newPassword);

      toast.success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      console.error('Error updating password:', error);
      if (error.code === 'auth/wrong-password') {
        toast.error('Current password is incorrect');
      } else if (error.code === 'auth/weak-password') {
        toast.error('The new password is too weak');
      } else if (error.code === 'auth/requires-recent-login') {
        toast.error('Please log out and log back in to perform this action');
      } else {
        toast.error(error.message || 'Failed to update password');
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'security'), {
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });

      toast.success('Security settings saved!');
    } catch (error) {
      console.error('Error saving security settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddIp = () => {
    if (!newIp.trim()) {
      toast.error('Please enter a valid IP address');
      return;
    }

    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(newIp)) {
      toast.error('Invalid IP address format');
      return;
    }

    if (settings.ipWhitelist.includes(newIp)) {
      toast.error('IP address already in whitelist');
      return;
    }

    setSettings({
      ...settings,
      ipWhitelist: [...settings.ipWhitelist, newIp],
    });
    setNewIp('');
    toast.success('IP address added');
  };

  const handleRemoveIp = (ip: string) => {
    setSettings({
      ...settings,
      ipWhitelist: settings.ipWhitelist.filter(i => i !== ip),
    });
    toast.success('IP address removed');
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-heading">
            <Shield className="h-8 w-8 text-primary" />
            Security Shield
          </h2>
          <p className="text-muted-foreground mt-1">Strengthen your account with advanced cryptographic protection</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content: Authentication & Credentials */}
        <div className="lg:col-span-2 space-y-8">
          {/* Change Password Card */}
          <Card className="shadow-lg border-border/50 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <CardTitle className="text-xl flex items-center gap-2">
                <Lock className="h-5 w-5 text-primary" />
                Credential Management
              </CardTitle>
              <CardDescription>Rotate your master pass-key periodically to maintain high security</CardDescription>
            </CardHeader>
            <CardContent className="pt-8">
              <form onSubmit={handleChangePassword} className="space-y-8">
                <div className="space-y-3">
                  <Label htmlFor="currentPassword" title="Current Password" aria-label="Current Password">Master Password</Label>
                  <div className="relative group">
                    <Input
                      id="currentPassword"
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current Security Code"
                      required
                      className="pr-12 h-12 transition-all focus:ring-4 focus:ring-primary/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label htmlFor="newPassword" title="New Password" aria-label="New Password">New Master Password</Label>
                    <div className="relative group">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min. 12 characters"
                        required
                        className="pr-12 h-12 transition-all focus:ring-4 focus:ring-primary/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="confirmPassword" title="Confirm Password" aria-label="Confirm Password">Confirm New Secret</Label>
                    <div className="relative group">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat secret code"
                        required
                        className="pr-12 h-12 transition-all focus:ring-4 focus:ring-primary/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={passwordLoading} className="h-12 px-10 rounded-full font-black tracking-wide shadow-xl shadow-primary/20">
                    {passwordLoading ? 'RECONFIGURING...' : 'UPDATE MASTER KEY'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* 2FA / MFA Management */}
          <Card className="shadow-lg border-border/50 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <CardTitle className="text-xl flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-primary" />
                Multi-Factor Authentication
              </CardTitle>
              <CardDescription>Implement secondary validation layers for critical access</CardDescription>
            </CardHeader>
            <CardContent className="pt-8 space-y-8">
              <div className={`p-6 rounded-2xl border-2 transition-all duration-500 ${twoFactorEnabled ? 'bg-green-500/5 border-green-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shadow-lg ${twoFactorEnabled ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-black text-sm uppercase tracking-widest">Protection Status</p>
                      <p className={`text-xl font-black italic ${twoFactorEnabled ? 'text-green-600' : 'text-amber-600'}`}>
                        {twoFactorEnabled ? 'SHIELD ACTIVE' : 'VULNERABLE'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={twoFactorEnabled}
                    onCheckedChange={(checked) => !checked && setShowBackupCodes(true)}
                    disabled={twoFactorLoading}
                    className="scale-125"
                  />
                </div>
              </div>

              {!twoFactorEnabled && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { id: 'app', label: 'Auth App', icon: Monitor, desc: 'TOTP sequence' },
                    { id: 'email', label: 'Email', icon: Mail, desc: 'Magic dispatch' },
                    { id: 'phone', label: 'SMS Link', icon: Smartphone, desc: 'Cellular relay' },
                  ].map((method) => (
                    <button
                      key={method.id}
                      onClick={() => handleSetup2FA(method.id as any)}
                      className="flex flex-col items-start p-6 rounded-2xl border-2 border-transparent bg-muted/50 hover:bg-primary/5 hover:border-primary/20 transition-all group text-left relative overflow-hidden"
                    >
                      <div className="absolute -top-4 -right-4 h-16 w-16 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-700" />
                      <method.icon className="h-8 w-8 mb-4 text-primary relative z-10" />
                      <p className="font-black text-sm uppercase tracking-widest relative z-10">{method.label}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-1 relative z-10">{method.desc}</p>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: Status & Environment */}
        <div className="space-y-8">
          {/* Passkeys Sidebar Card */}
          {passkeySupported && (
            <Card className="shadow-lg border-violet-500/20 bg-gradient-to-br from-violet-50/50 to-purple-50/50 dark:from-violet-900/10 dark:to-purple-900/10 overflow-hidden relative">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg flex items-center gap-2 text-violet-700 dark:text-violet-300">
                  <KeyRound className="h-5 w-5" />
                  Biometric Keys
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center bg-white/50 dark:bg-black/20 p-3 rounded-2xl border border-white/50 shadow-inner">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-50">Authorized</span>
                    <span className="text-xl font-black italic text-violet-700">{passkeys.length} KEYS</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setShowPasskeyDialog(true)} className="h-10 w-10 rounded-full bg-violet-100 text-violet-700 p-0">
                    <Plus className="h-5 w-5" />
                  </Button>
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                  {passkeys.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-4 rounded-xl bg-white/30 dark:bg-black/10 border border-white/20 text-xs backdrop-blur-sm group/key">
                      <div className="flex flex-col">
                        <span className="font-black uppercase tracking-tight truncate max-w-[140px]">{p.name}</span>
                        <span className="text-[9px] opacity-60 font-medium">Added {p.createdAt?.toDate?.().toLocaleDateString() || 'Recently'}</span>
                      </div>
                      <button onClick={() => handleDeletePasskey(p.id!)} className="h-8 w-8 rounded-lg flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover/key:opacity-100">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {passkeys.length === 0 && (
                    <div className="text-center py-6 opacity-40">
                      <KeyRound className="h-8 w-8 mx-auto mb-2 opacity-20" />
                      <p className="text-[10px] font-black uppercase tracking-widest">No Keys Found</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Environment Config Card */}
          <Card className="shadow-lg border-border/50">
            <CardHeader className="border-b bg-muted/30 py-4">
              <CardTitle className="text-lg uppercase tracking-widest font-black text-center text-muted-foreground/60">System Config</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Session Expire Cycle</Label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      type="number"
                      value={settings.sessionTimeout}
                      onChange={(e) => setSettings({ ...settings, sessionTimeout: Number(e.target.value) })}
                      className="h-10 pl-9 font-black"
                    />
                  </div>
                  <span className="text-xs font-black opacity-50 uppercase">Minutes</span>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors">
                  <div className="flex flex-col">
                    <Label className="text-xs font-black uppercase tracking-wider">Login Alerts</Label>
                    <p className="text-[9px] font-bold opacity-40 uppercase">Push/Mail Notify</p>
                  </div>
                  <Switch checked={settings.loginAlerts} onCheckedChange={(v) => setSettings({ ...settings, loginAlerts: v })} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors">
                  <div className="flex flex-col">
                    <Label className="text-xs font-black uppercase tracking-wider">Security Alerts</Label>
                    <p className="text-[9px] font-bold opacity-40 uppercase">Anomaly Detection</p>
                  </div>
                  <Switch checked={settings.suspiciousActivityAlerts} onCheckedChange={(v) => setSettings({ ...settings, suspiciousActivityAlerts: v })} />
                </div>
              </div>

              <Button onClick={handleSave} disabled={saving} className="w-full h-10 font-black tracking-widest text-[10px] uppercase rounded-xl">
                {saving ? 'UPDATING...' : 'SYNC PREFERENCES'}
              </Button>
            </CardContent>
          </Card>

          {/* Danger System Controls */}
          {(userRole === 'owner' || userRole === 'admin' || userRole === 'super_admin') && (
            <div className="pt-4 border-t-2 border-red-500/10">
              <div className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-500 ${showDangerZone ? 'bg-red-500/10 border-red-500/30' : 'bg-muted/30 border-transparent'}`}>
                <div className="flex items-center gap-3">
                  <AlertTriangle className={`h-5 w-5 ${showDangerZone ? 'text-red-500 animate-pulse' : 'text-muted-foreground'}`} />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Danger Overwrite</span>
                </div>
                <Switch
                  checked={showDangerZone}
                  onCheckedChange={setShowDangerZone}
                  className="data-[state=checked]:bg-red-600"
                />
              </div>

              {showDangerZone && (
                <div className="mt-4 p-6 rounded-2xl bg-red-600 text-white shadow-xl shadow-red-600/30 animate-in slide-in-from-top-4 duration-500">
                  <h4 className="font-black text-xs uppercase tracking-widest mb-2 flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Critical Action
                  </h4>
                  <p className="text-[10px] font-bold opacity-80 leading-relaxed mb-6 uppercase tracking-wider">
                    This will initiate account disposal and permanent data purge protocols.
                  </p>
                  <Button
                    variant="secondary"
                    className="w-full h-11 rounded-xl bg-white text-red-600 hover:bg-white/90 font-black tracking-widest text-[10px]"
                    onClick={() => setShowDeleteDialog(true)}
                  >
                    DESTROY ACCOUNT
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Re-usable Modals from existing logic */}
      <Dialog open={showPasskeyDialog} onOpenChange={setShowPasskeyDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <div className="h-16 w-16 bg-violet-100 rounded-2xl flex items-center justify-center mb-4 mx-auto">
              <KeyRound className="h-8 w-8 text-violet-700" />
            </div>
            <DialogTitle className="text-3xl font-black text-center">Register Passkey</DialogTitle>
            <DialogDescription className="text-center font-bold opacity-60">
              Activate hardware-backed biometric security.
            </DialogDescription>
          </DialogHeader>
          <div className="py-8 space-y-6">
            <div className="space-y-3">
              <Label className="text-[10px] font-black uppercase tracking-widest opacity-50 px-1">Identity Label</Label>
              <Input
                value={passkeyName}
                onChange={e => setPasskeyName(e.target.value)}
                placeholder="e.g. My Secure Workstation"
                className="h-14 rounded-2xl text-lg font-bold border-2 focus:ring-4 focus:ring-violet-500/10"
              />
            </div>
            <Button onClick={handleRegisterPasskey} className="w-full h-16 rounded-2xl text-xl font-black bg-violet-700 hover:bg-violet-800 shadow-xl shadow-violet-700/20" disabled={registeringPasskey}>
              {registeringPasskey ? 'GENERATING...' : 'GENERATE KEY'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 2FA Setup Dialog */}
      <AlertDialog open={show2FASetup} onOpenChange={setShow2FASetup}>
        <AlertDialogContent className="max-w-md rounded-3xl">
          <AlertDialogHeader>
            <div className="h-20 w-20 bg-primary/10 rounded-full flex items-center justify-center mb-4 mx-auto">
              <ShieldCheck className="h-10 w-10 text-primary" />
            </div>
            <AlertDialogTitle className="text-3xl font-black text-center">Auth Handshake</AlertDialogTitle>
            <AlertDialogDescription className="text-center font-bold px-4">
              {twoFactorMethod === 'app'
                ? 'Scan the encrypted pattern with your Authenticator application.'
                : twoFactorMethod === 'email'
                  ? `Security dispatch sent to your encrypted mailbox.`
                  : `Mobile packet dispatched to your verified terminal.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-8 flex flex-col items-center space-y-8">
            {twoFactorMethod === 'app' && qrCodeUrl && (
              <div className="p-8 bg-white rounded-3xl shadow-2xl border border-slate-100">
                <QRCodeSVG value={qrCodeUrl} size={220} />
              </div>
            )}
            {twoFactorMethod === 'app' && setupSecret && (
              <div className="w-full px-6">
                <div className="bg-muted p-4 rounded-2xl border-2 border-dashed border-primary/20 text-center">
                  <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mb-2">Manual Cipher</p>
                  <code className="text-lg font-black tracking-[0.3em] font-mono text-primary">{setupSecret}</code>
                </div>
              </div>
            )}
            <div className="w-full space-y-4 px-6">
              <Label className="text-center block text-[10px] font-black tracking-widest opacity-50">VERIFICATION HASH</Label>
              <Input
                placeholder="0 0 0 0 0 0"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="h-20 text-center text-4xl tracking-[0.2em] font-black bg-muted/50 border-2 rounded-3xl"
                maxLength={6}
              />
            </div>
          </div>
          <AlertDialogFooter className="p-6 bg-muted/30 rounded-b-3xl sm:justify-center">
            <AlertDialogCancel onClick={() => { setShow2FASetup(false); setVerificationCode(''); }} className="h-12 px-8 rounded-full border-2 font-black">ABORT</AlertDialogCancel>
            <AlertDialogAction onClick={handleVerifySetup} disabled={!verificationCode || isVerifying2FA} className="h-12 px-10 rounded-full font-black shadow-lg shadow-primary/20">
              {isVerifying2FA ? 'SYNCHRONIZING...' : 'VERIFY & ENABLE'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div id="recaptcha-container-security"></div>
    </div>
  );
}
