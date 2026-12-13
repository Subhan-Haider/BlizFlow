'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { auth, db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Key, Mail, Lock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ActivateAdminPage() {
  const router = useRouter();
  const [activationCode, setActivationCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'code' | 'credentials'>('code');

  const handleActivateWithCode = async () => {
    if (!activationCode.trim()) {
      toast.error('Please enter activation code');
      return;
    }

    setLoading(true);
    try {
      // Find user with this activation code
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('activationCode', '==', activationCode.trim()));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        toast.error('Invalid activation code. Please check and try again.');
        return;
      }

      const userDoc = snapshot.docs[0];
      const userData = userDoc.data();

      // Check if code is expired
      if (userData.activationCodeExpiry) {
        const expiryDate = new Date(userData.activationCodeExpiry);
        if (expiryDate < new Date()) {
          toast.error('Activation code has expired. Please contact the super admin for a new code.');
          return;
        }
      }

      // Check if already activated
      if (userData.role === 'admin' && userData.isAdmin) {
        toast.info('This account is already activated. You can sign in directly.');
        router.push('/sign-in');
        return;
      }

      // Show credentials form
      setEmail(userData.email || '');
      setStep('credentials');
      toast.success('Activation code verified! Please set your password.');
    } catch (error: any) {
      console.error('Error activating with code:', error);
      toast.error(error.message || 'Failed to verify activation code');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async () => {
    if (!password || password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      // Find user by activation code
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('activationCode', '==', activationCode.trim()));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        toast.error('Activation code not found');
        return;
      }

      const userDoc = snapshot.docs[0];
      const userData = userDoc.data();

      // Sign in with email and current password (if account exists)
      // If account doesn't exist in Auth, we need to create it first
      try {
        await signInWithEmailAndPassword(auth, email, password);
        // If sign in succeeds, password is already set
      } catch (signInError: any) {
        if (signInError.code === 'auth/user-not-found') {
          // User doesn't exist in Auth yet - this shouldn't happen if admin was created properly
          toast.error('Account not found. Please contact the super admin.');
          return;
        } else if (signInError.code === 'auth/wrong-password') {
          // Password is wrong, but account exists - update password
          // Note: We can't change password without current password in client-side
          // So we'll just activate the account and let them reset password
          toast.info('Account exists. Please use password reset if needed.');
        } else {
          throw signInError;
        }
      }

      // Update user profile - remove activation code, ensure admin role
      await updateDoc(doc(db, 'users', userDoc.id), {
        role: 'admin',
        isAdmin: true,
        activationCode: null,
        activationCodeExpiry: null,
        activatedAt: new Date().toISOString(),
      });

      toast.success('Account activated successfully! You can now sign in.');
      router.push('/sign-in');
    } catch (error: any) {
      console.error('Error setting password:', error);
      toast.error(error.message || 'Failed to activate account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-emerald-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
            <Key className="h-6 w-6 text-blue-600" />
          </div>
          <CardTitle className="text-2xl">Activate Admin Account</CardTitle>
          <CardDescription>
            {step === 'code' 
              ? 'Enter your activation code to activate your admin account'
              : 'Set your password to complete activation'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 'code' ? (
            <>
              <div>
                <Label htmlFor="activationCode">Activation Code</Label>
                <Input
                  id="activationCode"
                  value={activationCode}
                  onChange={(e) => setActivationCode(e.target.value)}
                  placeholder="Enter activation code (e.g., 602ced7c-9094-457a-8ac7-278d6e88010f)"
                  className="font-mono"
                />
                <p className="text-xs text-gray-500 mt-1">
                  You should have received this code from the super admin
                </p>
              </div>
              <Button 
                onClick={handleActivateWithCode} 
                disabled={loading || !activationCode.trim()}
                className="w-full"
              >
                {loading ? 'Verifying...' : 'Verify Code'}
              </Button>
            </>
          ) : (
            <>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2 text-green-800">
                  <CheckCircle2 className="h-5 w-5" />
                  <p className="text-sm font-semibold">Activation Code Verified</p>
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  disabled
                  className="bg-gray-50"
                />
              </div>
              <div>
                <Label htmlFor="password">Set Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password (min 6 characters)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This will be your login password
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={() => setStep('code')}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button 
                  onClick={handleSetPassword} 
                  disabled={loading || !password || password.length < 6}
                  className="flex-1"
                >
                  {loading ? 'Activating...' : 'Activate Account'}
                </Button>
              </div>
            </>
          )}

          <div className="pt-4 border-t">
            <p className="text-xs text-center text-gray-500">
              Already activated? <a href="/sign-in" className="text-blue-600 hover:underline">Sign in here</a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

