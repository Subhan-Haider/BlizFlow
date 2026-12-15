'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { updateProfile } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle, Camera, Save, Trash2, CalendarDays, Fingerprint, Link2 } from 'lucide-react';

import { requestAccountDeletion, cancelAccountDeletion, getAccountDeletionStatus, AccountDeletionRequest } from '@/services/accountDeletionService';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

export default function ProfilePage() {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [failedAvatar, setFailedAvatar] = useState('');
  const [avatarUrlInput, setAvatarUrlInput] = useState('');

  const [profileReady, setProfileReady] = useState(false);

  // Account Deletion
  const [deletionStatus, setDeletionStatus] = useState<AccountDeletionRequest | null>(null);
  const [loadingDeletionStatus, setLoadingDeletionStatus] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletionReason, setDeletionReason] = useState('');
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/sign-in');
      return;
    }

    if (user) {
      loadUserProfile();
      loadDeletionStatus();
    }
  }, [user, userLoading, router]);

  const loadUserProfile = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const data = (await getDoc(doc(db, 'users', user.uid))).data();
      setName(data?.name ?? user.displayName ?? '');
      setEmail(user.email || data?.email || '');
      const photo = data?.avatar || user.photoURL || '';
      setAvatar(photo);
      setAvatarUrlInput(photo);
      setProfileReady(true);
    } catch {
      toast.error('Could not load your profile. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !profileReady || saving || loading) return;
    const displayName = name.trim();
    if (!displayName) {
      toast.error('Enter your full name.');
      return;
    }

    setSaving(true);
    try {
      if (displayName !== user.displayName) await updateProfile(user, { displayName });
      await setDoc(doc(db, 'users', user.uid), {
        name: displayName,
        email: user.email || email,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setName(displayName);
      toast.success('Profile saved.');
    } catch {
      toast.error('Could not save your profile. Please try again.');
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

      await savePhoto(result.url);
      toast.success('Profile picture updated successfully!');
    } catch (error: any) {
      console.error('Error uploading avatar:', error);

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
      await savePhoto(trimmedUrl);
      toast.success('Profile picture updated successfully!');
    } catch (error: any) {
      console.error('Error applying avatar URL:', error);
      setAvatarUrlInput(avatar);
      toast.error(error.message || 'Failed to update profile picture');
    } finally {
      setSaving(false);
    }
  };

  async function savePhoto(url: string) {
    if (!user) return;
    await updateProfile(user, { photoURL: url });
    await setDoc(doc(db, 'users', user.uid), {
      avatar: url,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    setFailedAvatar('');
    setAvatar(url);
    setAvatarUrlInput(url);
  }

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

  if (!user) return null;
  if (!profileReady) {
    return loading ? <p role="status">Loading profile…</p> : (
      <Button type="button" variant="outline" onClick={loadUserProfile}>Retry loading profile</Button>
    );
  }

  return (
    <div className="w-full max-w-3xl space-y-5 pb-8">
      <h2 className="sr-only">Profile</h2>

      <Card className="overflow-hidden rounded-2xl shadow-sm">
        <CardContent className="bg-gradient-to-br from-emerald-500/10 via-transparent to-teal-500/5 pt-5 sm:pt-7">
          <div>
            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-teal-600 to-emerald-900 text-2xl font-semibold text-white shadow-md ring-4 ring-card sm:size-20">
                {avatar && avatar !== failedAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatar} alt="" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailedAvatar(avatar)} />
                ) : (
                  (name.trim() || email || 'U').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <CardTitle className="max-w-full break-words text-xl tracking-tight sm:text-2xl">{name.trim() || 'Profile'}</CardTitle>
                <CardDescription className="mt-1 break-all">{email}</CardDescription>
              </div>
              <div className="sm:ml-auto">
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" disabled={saving} ref={fileInputRef} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={saving} className="rounded-lg bg-card shadow-sm">
                  <Camera className="mr-2 size-4" /> Change photo
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">JPG, PNG or GIF. Max size 5 MB.</p>
              </div>
            </div>
            <details className="mt-5 border-t pt-4 text-sm">
              <summary className="flex w-fit cursor-pointer list-none items-center gap-2 font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"><Link2 aria-hidden="true" className="size-4" />Use an image URL</summary>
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

        </CardContent>
        <CardHeader className="border-t pb-3 sm:pb-3">
          <CardTitle className="text-lg tracking-tight sm:text-lg">Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="sm:pt-0">
          <form onSubmit={handleUpdateProfile}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" type="email" value={email} readOnly className="bg-muted/50 text-muted-foreground" />
                {user.emailVerified ? (
                  <p className="flex w-fit items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    <CheckCircle aria-hidden="true" className="size-3.5" /> Verified
                  </p>
                ) : (
                  <button type="button" onClick={handleResendVerification} className="text-sm font-medium text-emerald-800 hover:underline dark:text-emerald-300">
                    Verify email
                  </button>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end border-t pt-5">
              <Button type="submit" disabled={saving || loading} className="w-full rounded-lg bg-emerald-700 px-5 text-white shadow-sm hover:bg-emerald-800 sm:w-auto">
                <Save className="mr-2 size-4" /> {saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="pb-4 sm:pb-4">
          <CardTitle className="text-lg tracking-tight sm:text-lg">Account Information</CardTitle>
        </CardHeader>
        <CardContent className="sm:pt-0">
        <dl className="grid items-center gap-x-5 gap-y-2 text-sm sm:gap-y-4 sm:grid-cols-[auto_1fr] sm:[&>dd]:text-right">
          <dt className="flex items-center gap-2 text-muted-foreground"><CalendarDays aria-hidden="true" className="size-4" />Member since</dt>
          <dd>{user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'Unavailable'}</dd>
          <dt className="flex items-center gap-2 text-muted-foreground"><Fingerprint aria-hidden="true" className="size-4" />User ID</dt>
          <dd className="break-all font-mono text-xs">{user.uid}</dd>
        </dl>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-destructive/20 bg-destructive/[0.025] shadow-none sm:flex sm:items-center sm:justify-between">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-destructive sm:text-base"><Trash2 className="size-5" /> Delete Account</CardTitle>
          <CardDescription>Deleting your account permanently removes your data after 15 days.</CardDescription>
        </CardHeader>
        <CardContent className="shrink-0 text-sm sm:max-w-[45%] sm:pl-0 sm:pt-6">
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
                          {['Hard to use', 'Missing Features', 'Competitor', 'Business Closed', 'Other'].map(r => (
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
        </CardContent>
      </Card>
    </div>
  );
}
