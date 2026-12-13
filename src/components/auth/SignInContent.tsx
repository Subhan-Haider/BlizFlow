'use client';

import { emailRequest } from '@/lib/email-request';
import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '@/firebase';
import { applyRememberMePreference, readRememberMePreference, saveRememberMePreference } from '@/firebase/auth/remember-me';
import { signInWithGoogle } from '@/firebase/auth/googleAuth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { initiateOtpFlow } from '@/services/otpService';


import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';

export default function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [rememberMe, setRememberMe] = useState(readRememberMePreference);
  const [resendVerificationLoading, setResendVerificationLoading] = useState(false);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Fetch security settings to check if email verification is required
      let requireEmailVerification = true; // Default to true
      try {
        const securitySettingsDoc = await getDoc(doc(db, 'systemSettings', 'security'));
        if (securitySettingsDoc.exists()) {
          const securityData = securitySettingsDoc.data();
          if (securityData.requireEmailVerification === false) {
            requireEmailVerification = false;
          }
        }
      } catch (settingsError) {
        console.warn('Error fetching security settings, defaulting to required verification:', settingsError);
      }

      if (!email || !password) {
        toast.error('Please fill in all fields');
        setLoading(false);
        return;
      }

      if (isNewUser && !name.trim()) {
        toast.error('Please enter your name to create an account');
        setLoading(false);
        return;
      }

      await applyRememberMePreference(auth, rememberMe);
      saveRememberMePreference(rememberMe);

      // If new user, create account instead of signing in
      if (isNewUser) {
        if (password.length < 6) {
          toast.error('Password must be at least 6 characters');
          setLoading(false);
          return;
        }

        // Create new account with error handling
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const user = userCredential.user;

          // Create user document in Firestore
          await setDoc(doc(db, 'users', user.uid), {
            name: name.trim(),
            email: user.email,
            emailVerified: false, // Track verification status
            createdAt: new Date().toISOString(),
          }, { merge: true });

          // Send verification code via email
          try {
            const response = await fetch('/api/auth/send-verification-code', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: user.email,
                name: name.trim()
              }),
            });

            const data = await response.json();

            if (data.success) {
              toast.success(`Welcome ${name.trim()}! A verification code has been sent to your email.`);

              // In development, show the code in console
              if (process.env.NODE_ENV === 'development' && data.otp) {
                console.log('🔐 Verification Code (Dev Mode):', data.otp);
                toast.info(`Dev Mode: Your code is ${data.otp}`, { duration: 10000 });
              }
            } else {
              toast.warning('Account created, but verification code could not be sent. Please try again.');
            }
          } catch (codeError) {
            console.error('Error sending verification code:', codeError);
            toast.warning('Account created, but verification code could not be sent.');
          }

          // Send welcome email (optional)
          try {
            const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
            await emailRequest('/api/email/send-automated', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                trigger: 'user_signup',
                email: user.email || '',
                variables: {
                  name: name.trim(),
                  email: user.email || '',
                  appUrl: appUrl,
                },
              }),
            });
          } catch (emailError) {
            console.log('Welcome email will be sent in background');
          }

          // Sign out and redirect to verification page if required
          if (requireEmailVerification) {
            await auth.signOut();
            router.push(`/verify-email?email=${encodeURIComponent(user.email || '')}&userId=${user.uid}`);
            return;
          }

          // If verification not required, show success and continue to dashboard
          toast.success('Successfully created your account!');
          router.push(redirect);
          return;
        } catch (createError: any) {
          // Handle case where user actually existed but check failed previously
          if (createError.code === 'auth/email-already-in-use') {
            toast.error('Account already exists. The password you entered is incorrect.');
            setIsNewUser(false); // Switch back to login mode (reset UI)
            setLoading(false);
            return;
          }
          throw createError; // Re-throw other errors to be handled by outer catch
        }
      }

      // Existing user - sign in
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Check if email is verified
      if (requireEmailVerification && !user.emailVerified) {
        toast.info('Please verify your email address to continue.');

        // Sign out the user since they haven't verified their email
        await auth.signOut();

        // Send verification code via email
        try {
          const response = await fetch('/api/auth/send-verification-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: user.email,
              name: user.displayName || user.email?.split('@')[0] || 'User'
            }),
          });

          const data = await response.json();

          if (data.success) {
            toast.success('A new verification code has been sent to your email.');
            // In development, show the code in console
            if (process.env.NODE_ENV === 'development' && data.otp) {
              console.log('🔐 Verification Code (Dev Mode):', data.otp);
            }
          }
        } catch (codeError) {
          console.error('Error sending verification code:', codeError);
        }

        // Redirect to verification page
        router.push(`/verify-email?email=${encodeURIComponent(user.email || '')}&userId=${user.uid}`);
        setLoading(false);
        return;
      }

      // Check if user document exists
      const userDoc = await getDoc(doc(db, 'users', user.uid));

      // Check for 2FA
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.twoFactorEnabled) {
          try {
            // Generate and send OTP
            const otp = await initiateOtpFlow(user.email!);

            // Sign out temporarily to enforce 2FA verification
            await auth.signOut();

            toast.info('Two-step verification enabled. Please enter the code sent to your email.');

            // Redirect to OTP verification
            // Note: We pass creds in URL to allow re-login. In a production app, use useIdToken or similar.
            const params = new URLSearchParams();
            params.set('email', email);
            params.set('password', password);
            if (process.env.NODE_ENV === 'development') params.set('otp', otp);
            params.set('redirect', redirect);

            router.push(`/verify-otp?${params.toString()}`);
            setLoading(false);
            return;
          } catch (otpError) {
            console.error('Error initiating 2FA:', otpError);
            toast.error('Failed to initiate two-step verification');
            // Allow login to proceed if 2FA fails? No, that defeats the purpose.
            setLoading(false);
            return;
          }
        }
      }

      if (!userDoc.exists()) {
        // User doesn't have a profile, create one
        await setDoc(doc(db, 'users', user.uid), {
          name: user.displayName || user.email?.split('@')[0] || 'User',
          email: user.email,
          emailVerified: user.emailVerified,
          createdAt: new Date().toISOString(),
        }, { merge: true });
      } else {
        // Update email verification status
        const userData = userDoc.data();
        if (userData && userData.emailVerified !== user.emailVerified) {
          await setDoc(doc(db, 'users', user.uid), {
            emailVerified: user.emailVerified,
          }, { merge: true });
        }
      }

      toast.success('Successfully signed in!');
      router.push(redirect);
    } catch (error: any) {
      // Suppress console error for expected auth failures to keep console clean
      if (!['auth/user-not-found', 'auth/invalid-credential', 'auth/wrong-password', 'auth/invalid-email', 'auth/too-many-requests'].includes(error.code)) {
        console.error('Sign in error:', error);
      }

      let isExistingUser = false;

      // Distinguish between new user and wrong password
      if (error.code === 'auth/user-not-found') {
        setIsNewUser(true);
        toast.info('Account not found. Please enter your name to create a new account.', { duration: 5000 });
        setLoading(false);
        return;
      }

      // Handle the generic invalid-credential error (distinguish between new user and bad pass)
      if (error.code === 'auth/invalid-credential') {
        // Only attempt auto-detection if we're not already in signup mode
        if (!isNewUser) {
          let userExists: boolean | null = null;

          // 1. Try API Check (Secure & Preferred)
          try {
            const response = await fetch('/api/invitations/check-user', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email }),
            });
            const data = await response.json();
            if (data.success) {
              userExists = data.exists;
            }
          } catch (checkError) {
            console.error('API check failed, attempting fallback...', checkError);
          }

          // 2. Fallback to "Probe Create" if API failed or returned uncertain result
          if (userExists === null) {
            try {
              // Attempt to create user with current credentials
              const cred = await createUserWithEmailAndPassword(auth, email, password);
              // If successful, user didn't exist! Clean up immediately.
              await cred.user.delete();
              userExists = false;
            } catch (probeError: any) {
              if (probeError.code === 'auth/email-already-in-use') {
                userExists = true;
              } else if (probeError.code === 'auth/weak-password') {
                userExists = false; // New user, but password too weak (will be caught in signup flow)
              }
              // Other errors? Assume indeterminate
            }
          }

          // 3. Act on confirmed status
          if (userExists === true) {
            toast.error('Incorrect password. Please try again.');
            setLoading(false);
            return;
          } else if (userExists === false) {
            setIsNewUser(true);
            toast.info('Account not found. Please enter your name to create a new account.', { duration: 5000 });
            setLoading(false);
            return;
          }
        }
      }

      // Provide user-friendly error messages
      let errorMessage = 'Failed to sign in';

      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMessage = 'Incorrect password. Please try again.';
      } else if (error.code === 'auth/invalid-email') {

        errorMessage = 'Invalid email address format.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled. Please contact support.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Please try again later.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);

    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      await applyRememberMePreference(auth, rememberMe);
      saveRememberMePreference(rememberMe);

      const user = await signInWithGoogle();
      if (user) {
        toast.success('Successfully signed in with Google!');
        router.push(redirect);
      }
    } catch (error: any) {
      console.error('Google sign in error:', error);

      // Provide user-friendly error messages
      let errorMessage = 'Failed to sign in with Google';

      if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = 'Sign-in popup was closed. Please try again.';
      } else if (error.code === 'auth/popup-blocked') {
        errorMessage = 'Popup was blocked. Please allow popups for this site.';
      } else if (error.code === 'auth/cancelled-popup-request') {
        errorMessage = 'Only one popup request is allowed at a time.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setGoogleLoading(false);
    }
  };

  const inputClass = 'h-12 rounded-lg border-stone-300 bg-white text-base text-stone-950 focus-visible:ring-emerald-700';

  return (
    <AuthShell title={isNewUser ? 'Create your account' : 'Sign in'}>
      <form onSubmit={handleEmailSignIn} className="mt-7 space-y-5">
        {isNewUser && (
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)}
              autoComplete="name" required disabled={loading} className={inputClass} />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="name@example.com" value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (isNewUser) {
                setIsNewUser(false);
                setName('');
              }
            }}
            autoComplete="email" required disabled={loading} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input id="password" type={showPassword ? 'text' : 'password'} value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isNewUser ? 'new-password' : 'current-password'}
              required disabled={loading} className={inputClass + ' pr-12'} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-stone-600 hover:text-stone-950">
              {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-stone-700">
            <input type="checkbox" checked={rememberMe}
              onChange={(e) => {
                setRememberMe(e.target.checked);
                saveRememberMePreference(e.target.checked);
              }}
              className="h-4 w-4 accent-emerald-800" />
            Remember me
          </label>
          <Link href="/forgot-password" prefetch={false} className="font-medium text-emerald-800 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={loading || googleLoading}
          className="h-12 w-full rounded-lg bg-emerald-800 text-base text-white hover:bg-emerald-900">
          {loading ? (isNewUser ? 'Creating account…' : 'Signing in…') : (isNewUser ? 'Create account' : 'Sign in')}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-stone-600">
        <span className="h-px flex-1 bg-stone-200" />
        Or continue with
        <span className="h-px flex-1 bg-stone-200" />
      </div>

      <Button type="button" variant="outline" onClick={handleGoogleSignIn} disabled={googleLoading || loading}
        className="h-12 w-full rounded-lg border-stone-300 bg-white text-stone-950 hover:bg-stone-50">
        <svg aria-hidden="true" className="mr-2 h-5 w-5" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        {googleLoading ? 'Signing in…' : 'Sign in with Google'}
      </Button>

      <div className="mt-6 text-center text-sm text-stone-700">
        {isNewUser ? (
          <button type="button" onClick={() => { setIsNewUser(false); setName(''); }}
            className="font-semibold text-emerald-800 hover:underline">
            Already have an account? Sign in
          </button>
        ) : (
          <>New to BlizFlow? <Link href="/sign-up" prefetch={false} className="font-semibold text-emerald-800 hover:underline">Create an account</Link></>
        )}
      </div>
    </AuthShell>
  );
}
