'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Crown, Eye, EyeOff, Save, Key, Mail } from 'lucide-react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { updateEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth, db } from '@/firebase';
import Link from 'next/link';

export default function SuperAdminSettingsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  
  const [superAdminData, setSuperAdminData] = useState({
    email: 'info@santabox.shop',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    checkSuperAdmin();
    loadSuperAdminData();
  }, [user]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    setIsSuperAdmin(isSuper);

    if (!isSuper) {
      router.push('/dashboard');
    } else {
      setLoading(false);
    }
  };

  const loadSuperAdminData = async () => {
    try {
      // Get super admin email from Firestore
      const superAdminDoc = await getDoc(doc(db, 'systemSettings', 'superAdmin'));
      if (superAdminDoc.exists()) {
        const data = superAdminDoc.data();
        setSuperAdminData(prev => ({
          ...prev,
          email: data.email || 'info@santabox.shop',
        }));
      }
    } catch (error) {
      console.error('Error loading super admin data:', error);
    }
  };

  const handleUpdateEmail = async () => {
    if (!superAdminData.email || !superAdminData.currentPassword) {
      toast.error('Please enter email and current password');
      return;
    }

    if (!superAdminData.email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSaving(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        toast.error('User not authenticated');
        setSaving(false);
        return;
      }

      // Re-authenticate user
      const credential = EmailAuthProvider.credential(
        currentUser.email!,
        superAdminData.currentPassword
      );
      await reauthenticateWithCredential(currentUser, credential);

      // Update email in Firebase Auth
      await updateEmail(currentUser, superAdminData.email);

      // Update email in Firestore
      await updateDoc(doc(db, 'systemSettings', 'superAdmin'), {
        email: superAdminData.email,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
      });

      // Update user document
      await updateDoc(doc(db, 'users', currentUser.uid), {
        email: superAdminData.email,
        updatedAt: new Date().toISOString(),
      });

      toast.success('Super admin email updated successfully!');
      setSuperAdminData(prev => ({ ...prev, currentPassword: '' }));
    } catch (error: any) {
      console.error('Error updating email:', error);
      if (error.code === 'auth/wrong-password') {
        toast.error('Current password is incorrect');
      } else if (error.code === 'auth/email-already-in-use') {
        toast.error('This email is already in use');
      } else {
        toast.error(error.message || 'Failed to update email');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!superAdminData.currentPassword || !superAdminData.newPassword) {
      toast.error('Please fill in all password fields');
      return;
    }

    if (superAdminData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }

    if (superAdminData.newPassword !== superAdminData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setSaving(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        toast.error('User not authenticated');
        setSaving(false);
        return;
      }

      // Re-authenticate user
      const credential = EmailAuthProvider.credential(
        currentUser.email!,
        superAdminData.currentPassword
      );
      await reauthenticateWithCredential(currentUser, credential);

      // Update password
      await updatePassword(currentUser, superAdminData.newPassword);

      // Update in Firestore
      await updateDoc(doc(db, 'systemSettings', 'superAdmin'), {
        passwordUpdatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
      });

      toast.success('Super admin password updated successfully!');
      setSuperAdminData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
    } catch (error: any) {
      console.error('Error updating password:', error);
      if (error.code === 'auth/wrong-password') {
        toast.error('Current password is incorrect');
      } else {
        toast.error(error.message || 'Failed to update password');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Crown className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            ← Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Crown className="h-8 w-8 text-yellow-500" />
          Super Admin Settings
        </h1>
        <p className="text-gray-600">Manage super admin email and password</p>
      </div>

      <div className="space-y-6">
        {/* Update Email */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Update Email
            </CardTitle>
            <CardDescription>
              Change the super admin email address
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">New Email Address</Label>
              <Input
                id="email"
                type="email"
                value={superAdminData.email}
                onChange={(e) => setSuperAdminData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="info@santabox.shop"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currentPasswordForEmail">Current Password</Label>
              <div className="flex gap-2">
                <Input
                  id="currentPasswordForEmail"
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={superAdminData.currentPassword}
                  onChange={(e) => setSuperAdminData(prev => ({ ...prev, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                You need to enter your current password to change your email
              </p>
            </div>
            <Button
              onClick={handleUpdateEmail}
              disabled={saving}
              className="w-full"
            >
              {saving ? (
                <>
                  <Save className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Update Email
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Update Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Update Password
            </CardTitle>
            <CardDescription>
              Change the super admin password
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <div className="flex gap-2">
                <Input
                  id="currentPassword"
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={superAdminData.currentPassword}
                  onChange={(e) => setSuperAdminData(prev => ({ ...prev, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <div className="flex gap-2">
                <Input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={superAdminData.newPassword}
                  onChange={(e) => setSuperAdminData(prev => ({ ...prev, newPassword: e.target.value }))}
                  placeholder="Enter new password (min 6 characters)"
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="flex gap-2">
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={superAdminData.confirmPassword}
                  onChange={(e) => setSuperAdminData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  placeholder="Confirm new password"
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button
              onClick={handleUpdatePassword}
              disabled={saving}
              className="w-full"
            >
              {saving ? (
                <>
                  <Save className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Key className="h-4 w-4 mr-2" />
                  Update Password
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

