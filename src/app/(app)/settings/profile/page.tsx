'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { updateProfile, reauthenticateWithCredential, EmailAuthProvider, RecaptchaVerifier, linkWithPhoneNumber, PhoneAuthProvider } from 'firebase/auth';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { User, Mail, Phone, MapPin, Calendar, Save, Camera, Lock, Eye, EyeOff, CreditCard, AlertCircle, Monitor, MessageSquare, Bell, Megaphone, LogOut, Wallet, Cloud, DollarSign, Trash2, AlertTriangle, KeyRound, Plus, CheckCircle, Sparkles, Building2, Shield } from 'lucide-react';
import subscriptionService from '@/services/subscriptionService';
import loginActivityService, { LoginActivity } from '@/services/loginActivityService';


import announcementService, { Announcement } from '@/services/announcementService';
import { requestNotificationPermission, saveFCMTokenToFirestore } from '@/services/pushNotificationService';
import { requestAccountDeletion, cancelAccountDeletion, getAccountDeletionStatus, AccountDeletionRequest } from '@/services/accountDeletionService';
import Link from 'next/link';
import Image from 'next/image';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';


export default function ProfilePage() {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [company, setCompany] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
  const [showCodeDialog, setShowCodeDialog] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<any>(null);


  const [verificationSent, setVerificationSent] = useState(false);

  // Subscription & Payment
  const [subscription, setSubscription] = useState<any>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [trialExpired, setTrialExpired] = useState(false);

  // Login Activity
  const [loginActivities, setLoginActivities] = useState<LoginActivity[]>([]);
  const [activeSessions, setActiveSessions] = useState<LoginActivity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);





  // Account Deletion
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletionRequest | null>(null);
  const [loadingDeletionStatus, setLoadingDeletionStatus] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletionReason, setDeletionReason] = useState('');
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);


  // Announcements
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);

  // Push Notifications
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/sign-in');
      return;
    }

    if (user) {
      loadUserProfile();
      loadSubscription();
      loadAnnouncements();
      loadDeletionStatus();
    }
  }, [user, userLoading, router]);

  const loadUserProfile = async () => {
    if (!user) return;

    try {
      // Get user data from Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));

      if (userDoc.exists()) {
        const userData = userDoc.data();
        setName(userData.name || user.displayName || '');
        setEmail(userData.email || user.email || '');
        setPhone(userData.phone || '');
        
        // Handle address if it's an object (common in some Firebase schemas)
        const addr = userData.address;
        if (addr && typeof addr === 'object') {
          setAddress(Object.values(addr).filter(Boolean).join(', '));
        } else {
          setAddress(addr || '');
        }

        setCompany(userData.company || '');
        setBio(userData.bio || '');
        setAvatar(userData.avatar || user.photoURL || '');
        setAvatarUrlInput(userData.avatar || user.photoURL || '');
        setPhoneVerified(userData.phoneVerified || false);
        setTwoFactorEnabled(userData.twoFactorEnabled || false);

      } else {
        // Use auth data if Firestore doc doesn't exist
        setName(user.displayName || '');
        setEmail(user.email || '');
        setAvatar(user.photoURL || '');
        setAvatarUrlInput(user.photoURL || '');
      }
    } catch (error: any) {
      // Handle permission errors gracefully - suppress console errors for expected cases
      if (error.code === 'permission-denied' || error.code === 'permissions-denied') {
        // Silently use auth data as fallback - this is expected for new users or when rules aren't deployed
        setName(user.displayName || '');
        setEmail(user.email || '');
        setAvatar(user.photoURL || '');
        // Don't log to console to avoid noise
      } else {
        console.error('Error loading profile:', error);
        // Only show toast for unexpected errors
        if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
          toast.error('Failed to load profile');
        }
      }
    }
  };

  const handleVerifyPhone = async () => {
    if (!phone) {
      toast.error('Please enter a phone number in international format (e.g., +1234567890)');
      return;
    }

    if (!phone.startsWith('+')) {
      toast.error('Phone number must include country code (e.g., +1)');
      return;
    }

    setIsVerifyingPhone(true);
    try {
      try {
        // Clear previous verifier if any, ensuring DOM is fresh
        if (recaptchaVerifier) {
          try { recaptchaVerifier.clear(); } catch (e) { }
        }

        const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
          callback: () => {
            console.log('reCAPTCHA verified');
          }
        });
        setRecaptchaVerifier(verifier);

        const result = await linkWithPhoneNumber(auth.currentUser!, phone, verifier);
        setConfirmationResult(result);
        setShowCodeDialog(true);
      } catch (err: any) {
        console.error('Recaptcha Setup Error:', err);
        throw err;
      }
      toast.success('Verification code sent to ' + phone);
    } catch (error: any) {

      console.error('Raw Phone Verification Error:', error); // Added for debugging
      console.error('Phone Verification Details:', {
        errorCode: error.code,
        message: error.message,
        phone: phone
      });

      if (error.code === 'auth/invalid-phone-number') {
        toast.error('Invalid phone number format. Please use international format (e.g., +1234567890).');
      } else if (error.code === 'auth/too-many-requests') {
        toast.error('Too many requests. SMS services might be temporarily restricted for this number.');
      } else if (error.code === 'auth/operation-not-allowed') {
        toast.error('Phone authentication is not enabled or its SMS region is restricted. Please enable "Phone" in Firebase Console > Auth > Sign-in Method, and check "SMS Region Policy".');
      } else if (error.code === 'auth/billing-not-enabled') {
        toast.error('Firebase SMS services require a billing plan. Please upgrade to the Blaze plan in the Firebase Console to enable phone verification.');
      } else if (error.code === 'auth/provider-already-linked') {
        // If already linked in auth but not in Firestore
        setPhoneVerified(true);
        if (user) await updateDoc(doc(db, 'users', user.uid), { phoneVerified: true });
        toast.success('Phone number is already verified');
      } else {
        toast.error(error.message || 'Failed to send verification code. Ensure your number is correct.');
      }
    } finally {
      setIsVerifyingPhone(false);
    }

  };

  const handleConfirmCode = async () => {
    if (!verificationCode || !confirmationResult) return;

    setIsVerifyingPhone(true);
    try {
      await confirmationResult.confirm(verificationCode);

      // Update Firestore
      if (user) {
        await updateDoc(doc(db, 'users', user.uid), {
          phone: phone,
          phoneVerified: true,
          updatedAt: new Date().toISOString(),
        });
        setPhoneVerified(true);
        setShowCodeDialog(false);
        setVerificationCode('');
        toast.success('Phone number verified successfully!');
      }
    } catch (error: any) {
      console.error('Error confirming code:', error);
      if (error.code === 'auth/invalid-verification-code') {
        toast.error('Invalid code. Please check and try again.');
      } else {
        toast.error('Verification failed. Please try sending a new code.');
      }
    } finally {
      setIsVerifyingPhone(false);
    }
  };

  const handleToggleTwoFactor = async (checked: boolean) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        twoFactorEnabled: checked,
        updatedAt: new Date().toISOString(),
      });
      setTwoFactorEnabled(checked);
      toast.success(`Two-step verification ${checked ? 'enabled' : 'disabled'}`);
    } catch (error: any) {
      console.error('Error updating 2FA:', error);
      toast.error('Failed to update security settings');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {


    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      // Update Firebase Auth profile
      const updates: any = {};
      if (name && name !== user.displayName) {
        updates.displayName = name;
      }
      if (avatar && avatar !== user.photoURL) {
        updates.photoURL = avatar;
      }

      if (Object.keys(updates).length > 0) {
        await updateProfile(auth.currentUser!, updates);
      }

      // Update Firestore user document
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          name,
          email: user.email || email,
          phone: phone || null,
          address: address || null,
          company: company || null,
          bio: bio || null,
          avatar: avatar || null,
          updatedAt: new Date().toISOString(),
        });
      } catch (firestoreError: any) {
        // If update fails due to missing document, try to create it
        if (firestoreError.code === 'not-found' || firestoreError.code === 5) {
          const { setDoc } = await import('firebase/firestore');
          await setDoc(doc(db, 'users', user.uid), {
            name,
            email: user.email || email,
            phone: phone || null,
            address: address || null,
            company: company || null,
            bio: bio || null,
            avatar: avatar || null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else if (firestoreError.code === 'permission-denied' || firestoreError.code === 'permissions-denied') {
          // Suppress permission errors - user might not have document yet or rules not deployed
          // Auth profile was already updated, so we can still show success
          console.warn('Firestore permission denied, but Auth profile was updated');
        } else {
          throw firestoreError;
        }
      }

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      console.error('Error updating profile:', error);
      // Only show error if it's not a permission issue
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        toast.error(error.message || 'Failed to update profile');
      } else {
        // For permission errors, still show success if Auth was updated
        toast.success('Profile picture updated (some settings may require permissions)');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, name: name || user.displayName || 'User' }),
      });

      const data = await response.json();
      if (data.success) {
        setVerificationSent(true);
        toast.success('Verification code sent! Redirecting to verification page...');
        setTimeout(() => {
          router.push(`/verify-email?email=${encodeURIComponent(user.email || '')}&userId=${user.uid}`);
        }, 1500);
      } else {
        toast.error(data.error || 'Failed to send verification code');
      }
    } catch (error: any) {
      console.error('Error sending verification code:', error);
      toast.error('Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const loadSubscription = async () => {
    if (!user) return;

    setSubscriptionLoading(true);
    try {
      const sub = await subscriptionService.getUserSubscription(user.uid);
      setSubscription(sub);

      // Check if trial expired
      if (sub?.status === 'trial' && sub?.trialEndDate) {
        const trialEnd = sub.trialEndDate.toDate();
        const now = new Date();
        if (trialEnd <= now) {
          setTrialExpired(true);
        }
      } else if (sub?.status === 'expired') {
        setTrialExpired(true);
      }
    } catch (error) {
      console.error('Error loading subscription:', error);
    } finally {
      setSubscriptionLoading(false);
    }
  };

  const handlePayNow = () => {
    if (subscription) {
      router.push(`/checkout?plan=${subscription.plan}&billing=${subscription.billing}`);
    } else {
      router.push('/subscription');
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!user) {
      toast.error('Please sign in to upload a profile picture');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      e.target.value = '';
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      e.target.value = '';
      return;
    }

    setSaving(true);

    try {
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      
      const result = await lootopsStorageService.uploadImage(file);

      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload profile picture');
      }

      const downloadURL = result.url;

      // Update avatar state immediately
      setAvatar(downloadURL);

      // Update Firebase Auth profile
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: downloadURL });
      }
      // Update Firestore user document
      try {
        if (!user?.uid) return;
        await updateDoc(doc(db, 'users', user.uid), {
          avatar: downloadURL,
          updatedAt: new Date().toISOString(),
        });
      } catch (firestoreError: any) {
        // If update fails, try to create the document
        if (firestoreError.code === 'not-found' || firestoreError.code === 5) {
          const { setDoc } = await import('firebase/firestore');
          await setDoc(doc(db, 'users', user.uid), {
            name: name || user.displayName || '',
            email: user.email || email || '',
            avatar: downloadURL,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else {
          throw firestoreError;
        }
      }

      // Reload user profile to ensure UI is updated
      await loadUserProfile();

      toast.success('Profile picture updated successfully!');
    } catch (error: any) {
      console.error('Error uploading avatar:', error);

      // Reset avatar to previous value on error
      if (user.photoURL) {
        setAvatar(user.photoURL);
      }

      // Provide more specific error messages
      let errorMessage = 'Failed to upload profile picture';
      if (error.code === 'storage/unauthorized') {
        errorMessage = 'You do not have permission to upload files. Please check your account permissions.';
      } else if (error.code === 'storage/quota-exceeded') {
        errorMessage = 'Storage quota exceeded. Please contact support.';
      } else if (error.code === 'storage/canceled') {
        errorMessage = 'Upload was canceled. Please try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setSaving(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAvatarUrlApply = async (url: string) => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;
    if (!user) {
      toast.error('Please sign in to update your profile picture');
      return;
    }

    setSaving(true);
    try {
      setAvatar(trimmedUrl);

      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: trimmedUrl });
      }

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          avatar: trimmedUrl,
          updatedAt: new Date().toISOString(),
        });
      } catch (firestoreError: any) {
        if (firestoreError.code === 'not-found' || firestoreError.code === 5) {
          const { setDoc } = await import('firebase/firestore');
          await setDoc(doc(db, 'users', user.uid), {
            name: name || user.displayName || '',
            email: user.email || email || '',
            avatar: trimmedUrl,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } else if (firestoreError.code !== 'permission-denied' && firestoreError.code !== 'permissions-denied') {
          throw firestoreError;
        }
      }

      toast.success('Profile picture updated successfully!');
    } catch (error: any) {
      console.error('Error applying avatar URL:', error);
      setAvatar(user.photoURL || '');
      setAvatarUrlInput(user.photoURL || '');
      toast.error(error.message || 'Failed to update profile picture');
    } finally {
      setSaving(false);
    }
  };

  const loadLoginActivities = async () => {
    if (!user) return;
    setLoadingActivities(true);
    try {
      const [activities, sessions] = await Promise.all([
        loginActivityService.getLoginActivities(user.uid),
        loginActivityService.getActiveSessions(user.uid),
      ]);
      setLoginActivities(activities);
      setActiveSessions(sessions);
    } catch (error) {
      console.error('Error loading login activities:', error);
    } finally {
      setLoadingActivities(false);
    }
  };

  const handleEndSession = async (sessionId: string) => {
    if (!user) return;
    try {
      const result = await loginActivityService.endSession(user.uid, sessionId);
      if (result.success) {
        toast.success('Session ended successfully');
        loadLoginActivities();
      } else {
        toast.error(result.error || 'Failed to end session');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to end session');
    }
  };





  const loadAnnouncements = async () => {
    if (!user) return;
    setLoadingAnnouncements(true);
    try {
      let userRole = 'customer';
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        userRole = userDoc.data()?.role || 'customer';
      } catch (error: any) {
        // Handle permission errors gracefully - use default role
        if (error.code === 'permission-denied' || error.code === 'permissions-denied') {
          // Silently use default role - don't log to console
          userRole = 'customer';
        } else {
          throw error;
        }
      }
      const anns = await announcementService.getAnnouncements(user.uid, userRole);
      setAnnouncements(anns);
      const unread = await announcementService.getUnreadCount(user.uid, userRole);
      setUnreadAnnouncements(unread);
    } catch (error: any) {
      // Only log unexpected errors
      if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
        console.error('Error loading announcements:', error);
      }
    } finally {
      setLoadingAnnouncements(false);
    }
  };

  const handleMarkAnnouncementRead = async (announcementId: string) => {
    if (!user) return;
    try {
      await announcementService.markAsRead(announcementId, user.uid);
      loadAnnouncements();
    } catch (error) {
      console.error('Error marking announcement as read:', error);
    }
  };

  const checkNotificationPermission = () => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
      setPushNotificationsEnabled(Notification.permission === 'granted');
    }
  };

  const handleEnablePushNotifications = async () => {
    if (!user) return;
    try {
      const token = await requestNotificationPermission();
      if (token) {
        await saveFCMTokenToFirestore(user.uid, token);
        setPushNotificationsEnabled(true);
        setNotificationPermission('granted');
        toast.success('Push notifications enabled!');
      } else {
        toast.error('Notification permission denied');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to enable push notifications');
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

    setDeletingAccount(true);
    try {
      const result = await cancelAccountDeletion(user.uid);

      if (result.success) {
        toast.success('Account deletion cancelled successfully');
        setDeletionStatus(null);
      } else {
        toast.error(result.error || 'Failed to cancel account deletion');
      }
    } catch (error: any) {
      console.error('Error cancelling account deletion:', error);
      toast.error('Failed to cancel account deletion');
    } finally {
      setDeletingAccount(false);
    }
  };

  if (userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2 font-heading">
            <User className="h-8 w-8 text-primary" />
            My Profile
          </h2>
          <p className="text-muted-foreground mt-1">Manage your identity, contact info, and account status</p>
        </div>
        {user?.emailVerified === false && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleResendVerification}
            className="w-fit text-xs font-bold border-yellow-200 bg-yellow-50 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-900/50 rounded-full"
          >
            <AlertCircle className="h-3.5 w-3.5 mr-2" />
            Verify Email
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Security Settings */}
          <Card className="shadow-lg border-border/50 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <CardTitle className="text-xl">Security & Sign In</CardTitle>
              </div>
              <CardDescription>Manage your account security and authentication preferences</CardDescription>
            </CardHeader>
            <CardContent className="pt-8 space-y-6">
              <div className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/50">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Label className="text-base font-semibold">Two-Step Verification</Label>
                    <Badge variant={twoFactorEnabled ? 'default' : 'outline'} className={twoFactorEnabled ? 'bg-green-600' : ''}>
                      {twoFactorEnabled ? 'ENABLED' : 'DISABLED'}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Protect your account by requiring an additional email verification code when signing in.
                  </p>
                </div>
                <Switch
                  checked={twoFactorEnabled}
                  onCheckedChange={handleToggleTwoFactor}
                />
              </div>
              <div className="text-xs text-muted-foreground bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg flex gap-2">
                <Lock className="h-4 w-4 flex-shrink-0 text-blue-600" />
                <p>When enabled, you will need to verify your identity via email each time you sign in to a new session.</p>
              </div>
            </CardContent>
          </Card>

          {/* Personal Information */}
          <Card className="shadow-lg border-border/50 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <CardTitle className="text-xl">Personal Information</CardTitle>
              <CardDescription>Update your basic account details and contact information</CardDescription>
            </CardHeader>
            <CardContent className="pt-8">
              <form onSubmit={handleUpdateProfile} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label htmlFor="name" className="text-sm font-semibold">Full Name</Label>
                    <div className="relative group">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        className="pl-12 h-11 transition-all focus:ring-2 focus:ring-primary/20"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="email" className="text-sm font-semibold">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground opacity-50" />
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        disabled
                        className="pl-12 h-11 bg-muted/50 cursor-not-allowed opacity-70"
                      />
                    </div>
                    {user?.emailVerified && (
                      <div className="flex items-center gap-1 text-[10px] text-green-600 font-bold px-1">
                        <CheckCircle className="h-3 w-3" />
                        VERIFIED
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label htmlFor="phone" className="text-sm font-semibold">Phone Number</Label>
                      {phoneVerified && (
                        <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200 text-[10px] h-5 px-2">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="relative group">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (phoneVerified) setPhoneVerified(false);
                        }}
                        placeholder="+1 234 567 8900"
                        className={`pl-12 h-11 transition-all ${phoneVerified ? 'border-green-200 bg-green-50/10' : ''}`}
                      />
                      {!phoneVerified && phone && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleVerifyPhone}
                          disabled={isVerifyingPhone}
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-9 px-3 text-xs text-primary hover:bg-primary/5 font-bold"
                        >
                          {isVerifyingPhone ? (
                            <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <div className="flex items-center gap-1">
                              <Sparkles className="h-3.5 w-3.5" />
                              Verify Now
                            </div>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="company" className="text-sm font-semibold">Company / Organization</Label>
                    <div className="relative group">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="company"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Acme Inc."
                        className="pl-12 h-11"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="address" className="text-sm font-semibold">Full Address</Label>
                  <div className="relative group">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Textarea
                      id="address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Main St, City, Country"
                      className="pl-12 min-h-[100px] transition-all focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="bio" className="text-sm font-semibold">Bio</Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us a bit about yourself..."
                    className="min-h-[120px] transition-all focus:ring-2 focus:ring-primary/20"
                  />
                  <div className="flex justify-end">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">{bio.length} / 500 characters</span>
                  </div>
                </div>

                <div className="pt-6 border-t flex justify-end gap-4">
                  <Button variant="outline" type="button" onClick={() => loadUserProfile()} disabled={saving || loading}>
                    Reset
                  </Button>
                  <Button type="submit" disabled={saving} className="min-w-[160px] h-11 rounded-full shadow-lg shadow-primary/20 gap-2 font-bold">
                    {saving ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-r-transparent" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {saving ? 'Saving Changes...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-8">
          {/* Enhanced Avatar Section */}
          <Card className="shadow-lg border-border/50 overflow-hidden group">
            <CardHeader className="bg-primary pt-10 pb-16 relative">
              <div className="absolute top-4 right-4 text-primary-foreground/40 font-black text-4xl opacity-10">USER</div>
              <CardTitle className="text-primary-foreground">Identity</CardTitle>
            </CardHeader>
            <CardContent className="-mt-12 relative flex flex-col items-center">
              <div className="relative group/avatar">
                {avatar ? (
                  <Image
                    src={avatar}
                    alt="Profile"
                    width={128}
                    height={128}
                    className="rounded-full object-cover border-8 border-background shadow-2xl ring-1 ring-primary/5 group-hover/avatar:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-muted flex items-center justify-center border-8 border-background shadow-2xl ring-1 ring-primary/5 group-hover/avatar:scale-105 transition-transform duration-500">
                    <User className="h-16 w-16 text-muted-foreground" />
                  </div>
                )}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-2 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-all duration-300 text-white scale-90 group-hover/avatar:scale-100 backdrop-blur-[2px]"
                >
                  <Camera className="h-7 w-7 mb-1" />
                  <span className="text-[10px] font-black tracking-widest uppercase">Update</span>
                </button>
              </div>

              <div className="mt-4 text-center space-y-4 w-full px-4">
                <div>
                  <h3 className="font-bold text-lg truncate px-2">{name || 'Nameless User'}</h3>
                  <p className="text-xs text-muted-foreground truncate px-2">{email}</p>
                </div>

                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                  disabled={saving}
                  ref={fileInputRef}
                />

                {/* Avatar URL Input */}
                <div className="w-full pt-3 border-t">
                  <label className="text-[10px] font-black tracking-[0.2em] text-muted-foreground uppercase block mb-2">
                    Image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={avatarUrlInput}
                      onChange={(e) => setAvatarUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAvatarUrlApply(avatarUrlInput);
                        }
                      }}
                      placeholder="Paste URL & press Enter"
                      disabled={saving}
                      className="flex-1 h-9 px-3 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => handleAvatarUrlApply(avatarUrlInput)}
                      disabled={saving || !avatarUrlInput.trim()}
                      className="h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-40 transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                  <p className="text-[9px] text-muted-foreground mt-1.5 opacity-60">Enter a URL and press Enter or click Apply</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] w-full pt-4 border-t">
                  <div className="flex flex-col items-center p-2 rounded-lg bg-muted/50">
                    <span className="text-muted-foreground uppercase font-black mb-1 opacity-50">Role</span>
                    <span className="font-black text-primary">OWNER</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-lg bg-muted/50">
                    <span className="text-muted-foreground uppercase font-black mb-1 opacity-50">Status</span>
                    <span className="font-black text-green-600">ACTIVE</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Premium Subscription Card */}
          <Card className="shadow-lg border-blue-500/20 bg-gradient-to-br from-blue-50/50 to-indigo-50/50 dark:from-blue-900/10 dark:to-indigo-900/10 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-2">
              <Sparkles className="h-5 w-5 text-blue-500/20" />
            </div>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Wallet className="h-5 w-5" />
                Plan Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {subscriptionLoading ? (
                <div className="space-y-3">
                  <div className="h-6 w-full bg-blue-200/20 animate-pulse rounded-full" />
                  <div className="h-10 w-full bg-blue-200/20 animate-pulse rounded-full" />
                </div>
              ) : subscription ? (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-white/80 dark:bg-black/20 shadow-inner border border-white/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase">Current Tier</span>
                      <Badge className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 font-black italic">
                        {subscription.plan.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase">Cycle Status</span>
                      <span className={`text-[10px] font-black uppercase ${subscription.status === 'active' ? 'text-green-600' :
                        subscription.status === 'trial' ? 'text-blue-600' : 'text-orange-600'
                        }`}>
                        {subscription.status}
                      </span>
                    </div>
                  </div>
                  <Button onClick={handlePayNow} className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-600/25 h-11 rounded-full font-bold">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Manage Billing
                  </Button>
                </div>
              ) : (
                <div className="text-center py-2 space-y-4">
                  <p className="text-sm text-muted-foreground">Unlock professional features today.</p>
                  <Button onClick={() => router.push('/subscription')} className="w-full h-11 rounded-full shadow-lg">
                    Upgrade Account
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Account Meta & Danger Zone */}
          <Card className="shadow-lg border-red-500/10 overflow-hidden">
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-lg">Platform Meta</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-3 bg-muted/30 p-4 rounded-xl border border-border/50">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-muted-foreground uppercase tracking-widest">Client Path</span>
                  <span className="font-mono bg-background px-2 py-0.5 rounded border">ID-{user.uid.slice(0, 8)}...</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-muted-foreground uppercase tracking-widest">Member Since</span>
                  <span className="font-bold">{user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'N/A'}</span>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-red-100 dark:border-red-900/20">
                <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                  <AlertDialogTrigger asChild>
                    <button className="w-full text-[10px] font-black tracking-[0.2em] text-red-500/60 hover:text-red-600 transition-colors uppercase py-2">
                      Request Account Termination
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="sm:max-w-[500px]">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-2xl text-red-600 font-black">Account Termination</AlertDialogTitle>
                      <AlertDialogDescription className="text-base">
                        This action will initiate the 15-day account disposal cycle. All platform data will be purged.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-6 space-y-6">
                      <div className="space-y-4">
                        <Label className="text-xs font-black uppercase tracking-widest opacity-50">Exit Reason</Label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {['Expensive', 'UI/UX', 'Missing Features', 'Competitor', 'Business Closed', 'Other'].map(r => (
                            <div key={r} className="flex items-center space-x-3 p-3 rounded-xl border hover:bg-muted/50 cursor-pointer transition-colors group">
                              <Checkbox
                                id={r}
                                checked={selectedReasons.includes(r)}
                                onCheckedChange={(c) => c ? setSelectedReasons([...selectedReasons, r]) : setSelectedReasons(selectedReasons.filter(x => x !== r))}
                              />
                              <label htmlFor={r} className="text-sm font-bold cursor-pointer flex-1">{r}</label>
                            </div>
                          ))}
                        </div>
                      </div>
                      <Textarea
                        placeholder="Optional feedback..."
                        value={deletionReason}
                        onChange={e => setDeletionReason(e.target.value)}
                        className="min-h-[100px]"
                      />
                      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 flex gap-3">
                        <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                        <p className="text-xs text-amber-900 dark:text-amber-400 leading-relaxed">
                          After confirmation, your data remains accessible for **15 days**. You can reverse this request anytime from your dashboard.
                        </p>
                      </div>
                    </div>
                    <AlertDialogFooter className="sm:justify-between sm:gap-4 gap-2 flex-col-reverse sm:flex-row">
                      <AlertDialogCancel className="w-full sm:w-auto h-11 rounded-full px-8">Discard</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleRequestDeletion}
                        className="w-full sm:w-auto bg-red-600 hover:bg-red-700 h-11 rounded-full px-8 font-black shadow-lg shadow-red-600/20 border-0"
                        disabled={deletingAccount}
                      >
                        {deletingAccount ? 'Processing System Purge...' : 'Confirm Termination'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div id="recaptcha-container"></div>

      {/* Verification Code Dialog */}
      <Dialog open={showCodeDialog} onOpenChange={setShowCodeDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <DialogTitle className="text-2xl font-black">Security Challenge</DialogTitle>
            <DialogDescription className="text-base">
              Verification sequence initiated. Check SMS on {phone}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-8">
            <div className="space-y-4">
              <Label className="text-center block text-[10px] font-black tracking-[0.5em] text-muted-foreground uppercase mb-2">ACCESS PINCODE</Label>
              <Input
                id="code"
                type="text"
                placeholder="0 0 0 0 0 0"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                className="text-center text-4xl tracking-[0.2em] font-black h-20 bg-muted/30 border-2 focus:ring-4 focus:ring-primary/10 rounded-2xl"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <Button onClick={handleConfirmCode} disabled={isVerifyingPhone || verificationCode.length !== 6} className="h-14 rounded-2xl text-lg font-black shadow-xl shadow-primary/20">
              {isVerifyingPhone ? (
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 border-2 border-background border-t-transparent rounded-full animate-spin" />
                  AUTHENTICATING...
                </div>
              ) : 'CONFIRM ACCESS'}
            </Button>
            <Button variant="ghost" onClick={() => setShowCodeDialog(false)} disabled={isVerifyingPhone} className="rounded-xl h-11 opacity-50 hover:opacity-100">
              ABORT SEQUENCE
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


