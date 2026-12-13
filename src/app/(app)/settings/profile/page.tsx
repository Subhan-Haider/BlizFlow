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
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { User, Mail, Phone, MapPin, Calendar, Save, Camera, Lock, Eye, EyeOff, CreditCard, AlertCircle, Monitor, MessageSquare, Bell, Megaphone, LogOut, Wallet, Cloud, DollarSign, Trash2, AlertTriangle, KeyRound, Plus, CheckCircle, Sparkles, Building2, Shield } from 'lucide-react';
import loginActivityService, { LoginActivity } from '@/services/loginActivityService';


import announcementService, { Announcement } from '@/services/announcementService';
import { requestNotificationPermission, saveFCMTokenToFirestore } from '@/services/pushNotificationService';
import { requestAccountDeletion, cancelAccountDeletion, getAccountDeletionStatus, AccountDeletionRequest } from '@/services/accountDeletionService';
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
  const [avatar, setAvatar] = useState('');
  const [failedAvatar, setFailedAvatar] = useState('');
  const [avatarUrlInput, setAvatarUrlInput] = useState('');


  const [verificationSent, setVerificationSent] = useState(false);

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
        setAvatar(userData.avatar || user.photoURL || '');
        setAvatarUrlInput(userData.avatar || user.photoURL || '');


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
    <div className="w-full max-w-3xl space-y-5 pb-8">
      <h2 className="text-xl font-semibold tracking-tight">Profile</h2>

      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardContent className="p-0">
          <div className="border-b border-border/70 p-4 sm:p-5">
            <div className="flex items-center gap-4">
              <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-lg font-semibold text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
                {avatar && avatar !== failedAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatar} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailedAvatar(avatar)} />
                ) : (
                  (name.trim() || email || 'U').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Profile photo</p>
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" disabled={saving} ref={fileInputRef} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={saving} className="mt-1">
                  Change photo
                </Button>
              </div>
            </div>
            <details className="mt-3 text-sm">
              <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Use an image URL</summary>
              <form className="mt-2 flex items-end gap-2" onSubmit={(event) => {
                event.preventDefault();
                if (!saving) void handleAvatarUrlApply(avatarUrlInput);
              }}>
                <div className="min-w-0 flex-1">
                  <Label htmlFor="avatar-url" className="sr-only">Image URL</Label>
                  <Input id="avatar-url" type="url" value={avatarUrlInput} onChange={(event) => setAvatarUrlInput(event.target.value)}
                    placeholder="https://example.com/photo.jpg" required disabled={saving} />
                </div>
                <Button type="submit" variant="outline" disabled={saving || !avatarUrlInput.trim()}>Apply</Button>
              </form>
            </details>
          </div>

          <form onSubmit={handleUpdateProfile}>
            <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" type="email" value={email} readOnly className="bg-muted/40" />
                {user.emailVerified ? (
                  <p className="flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    <CheckCircle aria-hidden="true" className="size-3.5" /> Verified
                  </p>
                ) : (
                  <button type="button" onClick={handleResendVerification} className="text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-300">
                    Verify email
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-5">
              <Button variant="outline" type="button" onClick={loadUserProfile} disabled={saving || loading}>Reset</Button>
              <Button type="submit" disabled={saving || loading} className="rounded-lg bg-emerald-800 text-white hover:bg-emerald-900">
                {saving ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <details className="rounded-xl border border-border/80 bg-card px-4 py-3 text-sm sm:px-5" open={deletionStatus?.status === 'pending' ? true : undefined}>
        <summary className="cursor-pointer font-medium">Account deletion</summary>
        <div className="mt-3">
          {loadingDeletionStatus ? (
            <p role="status" className="text-muted-foreground">Checking deletion status…</p>
          ) : deletionStatus?.status === 'pending' ? (
            <div className="space-y-2">
              <p className="text-muted-foreground">Deletion scheduled for {deletionStatus.scheduledDeletionDate.toLocaleDateString()}.</p>
              <Button type="button" variant="outline" onClick={handleCancelDeletion} disabled={deletingAccount}>Cancel deletion request</Button>
            </div>
          ) : (
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                  <AlertDialogTrigger asChild>
                    <button className="rounded-lg border border-destructive/30 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10">
                      Request account deletion
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="sm:max-w-[500px]">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-xl font-semibold">Delete account</AlertDialogTitle>
                      <AlertDialogDescription className="text-base">
                        Your account and data are scheduled for deletion 15 days after you confirm.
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
                          You can cancel the request during the 15-day waiting period.
                        </p>
                      </div>
                    </div>
                    <AlertDialogFooter className="sm:justify-between sm:gap-4 gap-2 flex-col-reverse sm:flex-row">
                      <AlertDialogCancel className="w-full sm:w-auto h-11 rounded-full px-8">Keep account</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleRequestDeletion}
                        className="w-full sm:w-auto bg-red-600 hover:bg-red-700 h-11 rounded-full px-8 font-black shadow-lg shadow-red-600/20 border-0"
                        disabled={deletingAccount}
                      >
                        {deletingAccount ? 'Scheduling…' : 'Schedule deletion'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
          )}
        </div>
      </details>
      <div id="recaptcha-container" />
    </div>
  );
}
