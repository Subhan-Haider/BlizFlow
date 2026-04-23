'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { updateProfile, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { User, Mail, Phone, MapPin, Calendar, Save, Camera, Lock, Eye, EyeOff, Shield, CreditCard, AlertCircle, Monitor, MessageSquare, Bell, Megaphone, LogOut, Wallet, Cloud, DollarSign, Users, Archive, Trash2, AlertTriangle } from 'lucide-react';
import subscriptionService from '@/services/subscriptionService';
import loginActivityService, { LoginActivity } from '@/services/loginActivityService';


import announcementService, { Announcement } from '@/services/announcementService';
import pushNotificationService from '@/services/pushNotificationService';
import roleService from '@/services/roleService';
import passkeyService, { PasskeyCredential } from '@/services/passkeyService';
import { requestAccountDeletion, cancelAccountDeletion, getAccountDeletionStatus, AccountDeletionRequest } from '@/services/accountDeletionService';
import Link from 'next/link';
import Image from 'next/image';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

export default function ProfilePage() {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userRole, setUserRole] = useState<string>('customer');

  // Profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [company, setCompany] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');

  // Subscription & Payment
  const [subscription, setSubscription] = useState<any>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [trialExpired, setTrialExpired] = useState(false);

  // Account Deletion
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletionRequest | null>(null);
  const [loadingDeletionStatus, setLoadingDeletionStatus] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletionReason, setDeletionReason] = useState('');
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Login Activity
  const [loginActivities, setLoginActivities] = useState<LoginActivity[]>([]);
  const [activeSessions, setActiveSessions] = useState<LoginActivity[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);





  // Announcements
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);

  // Push Notifications
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');


  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/sign-in');
      return;
    }

    if (user) {
      loadUserProfile();
      loadUserRole();
      loadSubscription();
      loadLoginActivities();
      loadAnnouncements();
      checkNotificationPermission();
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
        setAddress(userData.address || '');
        setCompany(userData.company || '');
        setBio(userData.bio || '');
        setAvatar(userData.avatar || user.photoURL || '');
      } else {
        // Use auth data if Firestore doc doesn't exist
        setName(user.displayName || '');
        setEmail(user.email || '');
        setAvatar(user.photoURL || '');
      }
    } catch (error: any) {
      // Handle permission errors gracefully - suppress console errors for expected cases
      if (error.code === 'permission-denied' || error.code === 'permissions-denied') {
        // Silently use auth data as fallback - this is expected for new users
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

  const loadUserRole = async () => {
    if (!user) return;

    try {
      const role = await roleService.getUserRole(user.uid);
      setUserRole(role || 'customer');
    } catch (error) {
      console.error('Error loading user role:', error);
      setUserRole('customer'); // Default fallback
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

      // Update or create Firestore user document
      try {
        // Try to update first (will work if document exists)
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          // Document exists - update it
          await updateDoc(userDocRef, {
            name,
            email: user.email || email,
            phone: phone || null,
            address: address || null,
            company: company || null,
            bio: bio || null,
            avatar: avatar || null,
            updatedAt: new Date().toISOString(),
          });
        } else {
          // Document doesn't exist - create it
          const { setDoc } = await import('firebase/firestore');
          await setDoc(userDocRef, {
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
        }
      } catch (updateError: any) {
        // Handle permission errors gracefully
        if (updateError.code === 'permission-denied' || updateError.code === 'permissions-denied') {
          // Try to create the document instead (might work if create permission exists)
          try {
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
            toast.success('Profile created successfully!');
          } catch (createError: any) {
            // If create also fails, show warning but don't throw
            console.warn('Could not create/update user document:', createError);
            toast.warning('Profile saved locally, but some data may not sync to server.');
          }
        } else {
          throw updateError;
        }
      }

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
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
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    // Optimize image before upload for faster upload
    setSaving(true);
    try {
      const { optimizeImage, formatFileSize } = await import('@/lib/utils/imageOptimizer');

      if (file.size > 500 * 1024) {
        toast.info('Optimizing avatar image...', { duration: 1500 });
      }

      // Optimize avatar (aggressive compression for profile pictures)
      const optimizedFile = await optimizeImage(file, {
        maxWidth: 600, // Reduced for faster uploads
        maxHeight: 600,
        quality: 0.6, // More aggressive compression
        maxSizeKB: 100, // Target 100KB max (reduced from 200KB)
        aggressiveCompression: true,
      });

      // Create preview from optimized file
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(optimizedFile);

      // Upload optimized image to Lootops Storage
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      
      const result = await lootopsStorageService.uploadImage(optimizedFile);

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
      e.target.value = '';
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
        if (userDoc.exists()) {
          userRole = userDoc.data()?.role || 'customer';
        }
      } catch (error: any) {
        // Handle permission errors gracefully - use default role
        if (error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
          console.error('Error getting user role:', error);
        }
        // Silently use default role 'customer' if permission denied
      }
      const anns = await announcementService.getAnnouncements(user.uid, userRole);
      setAnnouncements(anns);
      const unread = await announcementService.getUnreadCount(user.uid, userRole);
      setUnreadAnnouncements(unread);
    } catch (error) {
      console.error('Error loading announcements:', error);
    } finally {
      setLoadingAnnouncements(false);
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
      const permission = await pushNotificationService.requestPermission();
      if (permission === 'granted') {
        // Initialize push notifications for this user
        const initialized = await pushNotificationService.initialize(user.uid);
        if (initialized) {
          setPushNotificationsEnabled(true);
          setNotificationPermission('granted');
          toast.success('Push notifications enabled!');
        } else {
          toast.error('Failed to initialize push notifications');
        }
      } else {
        toast.error('Notification permission denied');
      }
    } catch (error: any) {
      console.error('Error enabling push notifications:', error);
      toast.error(error.message || 'Failed to enable push notifications');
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
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <User className="h-8 w-8" />
            My Profile
          </h1>
          <p className="text-gray-600 mt-2">Manage your profile information and account settings</p>
        </div>

        {/* Profile Picture Section */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Picture</CardTitle>
            <CardDescription>Update your profile picture</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="relative">
                {avatar ? (
                  <Image
                    src={avatar}
                    alt="Profile"
                    width={96}
                    height={96}
                    className="rounded-full object-cover border-4 border-gray-200"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-200">
                    <User className="h-12 w-12 text-gray-400" />
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="avatar-upload" className="cursor-pointer">
                  <Button variant="outline" type="button" disabled={saving}>
                    <Camera className="h-4 w-4 mr-2" />
                    {saving ? 'Uploading...' : 'Change Photo'}
                  </Button>
                </Label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                  disabled={saving}
                  aria-label="Upload profile picture"
                  title="Upload profile picture"
                />
                <p className="text-sm text-gray-500 mt-2">JPG, PNG or GIF. Max size 5MB</p>
                {saving && (
                  <p className="text-sm text-blue-500 mt-1 animate-pulse">Uploading your profile picture...</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Information */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>Update your personal information</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10 md:hidden" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      className="pl-11 md:pl-4"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10 md:hidden" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      disabled
                      className="pl-11 md:pl-4 bg-gray-50"
                    />
                  </div>
                  <p className="text-xs text-gray-500">Email cannot be changed</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10 md:hidden" />
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 234 567 8900"
                      className="pl-12 md:pl-4"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company Name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10 md:hidden" />
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="123 Main St, City, State, ZIP"
                    className="pl-12 md:pl-4"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  className="w-full px-3 py-2 border rounded-md min-h-[100px]"
                  maxLength={500}
                />
                <p className="text-xs text-gray-500">{bio.length}/500 characters</p>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Quick Links to Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Account Settings</CardTitle>
            <CardDescription>Manage your account settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/profile/permissions" className="block">
              <Button variant="outline" className="w-full justify-start">
                <Shield className="h-4 w-4 mr-2" />
                My Permissions
              </Button>
            </Link>
            {/* Show subscription link only for owners/admins */}
            {(userRole === 'owner' || userRole === 'admin') && (
              <Link href="/settings/subscription" className="block">
                <Button variant="outline" className="w-full justify-start">
                  <Wallet className="h-4 w-4 mr-2" />
                  Subscription
                </Button>
              </Link>
            )}
            {/* Show business settings only for owners/admins */}
            {(userRole === 'owner' || userRole === 'admin') && (
              <>
                <Link href="/settings/backup-restore" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Archive className="h-4 w-4 mr-2" />
                    Backup & Restore
                  </Button>
                </Link>
                <Link href="/settings/invitations" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="h-4 w-4 mr-2" />
                    Manage Team
                  </Button>
                </Link>
              </>
            )}
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Your account details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium">Member Since</span>
              </div>
              <span className="text-sm text-gray-600">
                {user.metadata.creationTime
                  ? new Date(user.metadata.creationTime).toLocaleDateString()
                  : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium">Email Verified</span>
              </div>
              <span className={`text-sm ${user.emailVerified ? 'text-green-600' : 'text-orange-600'}`}>
                {user.emailVerified ? 'Verified' : 'Not Verified'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium">User ID</span>
              </div>
              <span className="text-sm text-gray-600 font-mono text-xs">{user.uid}</span>
            </div>
          </CardContent>
        </Card>

        {/* Account Deletion */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              Delete Account
            </CardTitle>
            <CardDescription>
              Permanently delete your account and all associated data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadingDeletionStatus ? (
              <p className="text-sm text-gray-600">Loading...</p>
            ) : deletionStatus && deletionStatus.status === 'pending' ? (
              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-yellow-900 mb-1">Account Deletion Scheduled</h3>
                      <p className="text-sm text-yellow-800 mb-2">
                        Your account is scheduled to be deleted on{' '}
                        <strong>
                          {deletionStatus.scheduledDeletionDate
                            ? new Date(deletionStatus.scheduledDeletionDate).toLocaleDateString()
                            : 'N/A'}
                        </strong>
                        .
                      </p>
                      <p className="text-sm text-yellow-700">
                        You can cancel this request anytime before the deletion date. After deletion, you cannot recover your account or data.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleCancelDeletion}
                    disabled={deletingAccount}
                    className="flex-1"
                  >
                    {deletingAccount ? 'Cancelling...' : 'Cancel Deletion Request'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-red-900 mb-1">Warning: This action cannot be undone</h3>
                      <p className="text-sm text-red-800 mb-2">
                        Deleting your account will permanently remove:
                      </p>
                      <ul className="text-sm text-red-700 list-disc list-inside space-y-1 mb-2">
                        <li>All your data and files</li>
                        <li>Your subscription and billing information</li>
                        <li>Your account history and activity</li>
                        <li>Access to all features and services</li>
                      </ul>
                      <p className="text-sm text-red-800 font-semibold">
                        Account deletion takes up to 15 days. You can cancel the request anytime during this period.
                      </p>
                      <p className="text-sm text-red-700 mt-2">
                        <strong>Note:</strong> If you create a new account with the same email after deletion, you will not be eligible for a free trial.
                      </p>
                    </div>
                  </div>
                </div>

                <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Request Account Deletion
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirm Account Deletion</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete your account? This action will schedule your account for deletion in 15 days. You can cancel this request anytime before the deletion date.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-3">
                        <Label>Reason for leaving</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {[
                            'High price / Too expensive',
                            'Missing specific features',
                            'Difficult to use / Poor UX',
                            'Found a better alternative',
                            'No longer need the service',
                            'Switching to a competitor',
                            'Other'
                          ].map((reason) => (
                            <div key={reason} className="flex items-center space-x-2">
                              <Checkbox
                                id={`reason-${reason}`}
                                checked={selectedReasons.includes(reason)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedReasons([...selectedReasons, reason]);
                                  } else {
                                    setSelectedReasons(selectedReasons.filter((r) => r !== reason));
                                  }
                                }}
                              />
                              <label
                                htmlFor={`reason-${reason}`}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                              >
                                {reason}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="deletion-reason">More details (optional)</Label>
                        <Textarea
                          id="deletion-reason"
                          value={deletionReason}
                          onChange={(e) => setDeletionReason(e.target.value)}
                          placeholder="Help us improve by telling us why you&apos;re leaving..."
                          rows={3}
                          className="mt-2"
                        />
                      </div>
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                        <p className="text-sm text-yellow-800">
                          <strong>Important:</strong> Your account will be deleted on{' '}
                          {new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toLocaleDateString()}.
                          You can cancel this request anytime before then.
                        </p>
                      </div>
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleRequestDeletion}
                        className={`bg-red-600 hover:bg-red-700 ${deletingAccount ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {deletingAccount ? 'Processing...' : 'Yes, Delete My Account'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

