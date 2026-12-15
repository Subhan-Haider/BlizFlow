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
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle } from 'lucide-react';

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

  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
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
      setPhone(data?.phone ?? '');
      setCompany(data?.company ?? '');
      setAddress(data?.address ?? '');
      setBio(data?.bio ?? '');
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
        phone: phone.trim() || null,
        company: company.trim() || null,
        address: address.trim() || null,
        bio: bio.trim() || null,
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
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="phone">Phone number</Label>
                <Input id="phone" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="company">Company</Label>
                <Input id="company" autoComplete="organization" value={company} onChange={e => setCompany(e.target.value)} />
              </div>
              <div className="min-w-0 space-y-1.5 sm:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" autoComplete="street-address" value={address} onChange={e => setAddress(e.target.value)} />
              </div>
              <div className="min-w-0 space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="bio">Bio</Label>
                  <span className="text-xs tabular-nums text-muted-foreground">{bio.length}/500</span>
                </div>
                <Textarea id="bio" rows={3} maxLength={500} value={bio} onChange={e => setBio(e.target.value)} />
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

      <details className="rounded-xl border border-border/80 bg-card px-4 py-3 text-sm sm:px-5">
        <summary className="cursor-pointer font-medium">Account details</summary>
        <dl className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-6">
          <dt className="text-muted-foreground">Member since</dt>
          <dd>{user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'Unavailable'}</dd>
          <dt className="text-muted-foreground">User ID</dt>
          <dd className="break-all font-mono text-xs">{user.uid}</dd>
        </dl>
      </details>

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
        </div>
      </details>
    </div>
  );
}
