'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { auth, db } from '@/firebase';
import { signInWithGoogle } from '@/firebase/auth/googleAuth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { initiateOtpFlow } from '@/services/otpService';


import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Eye, EyeOff, LogIn, Mail, Lock, User } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';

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
  const [rememberMe, setRememberMe] = useState(() => {
    // Load remember me preference from localStorage
    if (typeof window !== 'undefined') {
      return localStorage.getItem('rememberMe') === 'true';
    }
    return true; // Default to true (remember login)
  });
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

      // Set persistence based on "Remember Me" checkbox
      if (rememberMe) {
        await setPersistence(auth, browserLocalPersistence);
        localStorage.setItem('rememberMe', 'true');
      } else {
        await setPersistence(auth, browserSessionPersistence);
        localStorage.setItem('rememberMe', 'false');
      }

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
            await fetch('/api/email/send-automated', {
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
      // Set persistence based on "Remember Me" checkbox
      if (rememberMe) {
        await setPersistence(auth, browserLocalPersistence);
        localStorage.setItem('rememberMe', 'true');
      } else {
        await setPersistence(auth, browserSessionPersistence);
        localStorage.setItem('rememberMe', 'false');
      }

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

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left side - Illustration */}
      <motion.div
        className="hidden lg:flex lg:w-2/3 relative bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-50/50 via-pink-50/30 to-orange-50/20" />

          {/* Animated elements */}
          <motion.div
            className="absolute"
            initial={{ x: -100, y: 100, opacity: 0, scale: 0.8 }}
            animate={{
              x: [0, 20, 0],
              y: [0, -20, 0],
              opacity: 1,
              scale: [1, 1.05, 1],
              rotate: [0, 5, 0]
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            style={{ left: '8%', top: '20%' }}
          >
            <div className="w-32 h-32 bg-gradient-to-br from-orange-200 to-orange-300 rounded-full relative shadow-lg">
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -mt-3">
                <div className="flex gap-3">
                  <div className="w-1 h-1 bg-gray-700 rounded-full" />
                  <div className="w-1 h-1 bg-gray-700 rounded-full" />
                </div>
              </div>
              <motion.div
                className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 mt-2 w-8 h-4 border-2 border-gray-700 rounded-full border-t-transparent border-l-transparent border-r-transparent"
                animate={{ scaleX: [1, 1.1, 1] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              />
            </div>
          </motion.div>

          <motion.div
            className="absolute"
            initial={{ x: -50, y: 50, opacity: 0, scale: 0.8 }}
            animate={{
              x: [0, -15, 0],
              y: [0, 15, 0],
              opacity: 1,
              scale: [1, 1.08, 1],
              rotate: [0, -3, 0]
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.8
            }}
            style={{ left: '58%', top: '35%' }}
          >
            <div className="w-48 h-48 bg-gradient-to-br from-yellow-200 to-yellow-100 rounded-full relative shadow-lg">
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="flex gap-3">
                  <div className="w-2 h-2 bg-gray-600 rounded-full" />
                  <div className="w-2 h-2 bg-gray-600 rounded-full" />
                  <div className="w-2 h-2 bg-gray-600 rounded-full" />
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="absolute"
            initial={{ x: 50, y: -50, opacity: 0, scale: 0.8 }}
            animate={{
              x: [0, -18, 0],
              y: [0, 18, 0],
              opacity: 1,
              scale: [1, 1.06, 1],
              rotate: [0, -4, 0]
            }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1.5
            }}
            style={{ left: '68%', top: '60%' }}
          >
            <div className="w-28 h-36 bg-black rounded-tl-[60px] rounded-tr-[40px] rounded-bl-[40px] rounded-br-[20px] relative shadow-xl">
              <div className="absolute top-4 left-4">
                <div className="w-1.5 h-1.5 bg-white rounded-full mb-1" />
                <div className="w-3 h-0.5 bg-white rounded" />
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Right side - Sign In Form */}
      <motion.div
        className="w-full lg:w-1/3 flex items-center justify-center pt-[10px] pb-[10px] pl-8 lg:pl-12 pr-[34px] bg-background lg:bg-card border-l border-border/50 shadow-2xl"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="w-full max-w-md space-y-7">
          {/* Header */}
          <motion.div
            className="text-center space-y-4"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <motion.div
              className="flex justify-center mb-3"
            >
              <BrandLogo size="lg" href="/" />
            </motion.div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome Back</h1>
            <p className="text-base text-gray-600">Sign in to your account</p>
          </motion.div>

          {/* Form */}
          <motion.form
            onSubmit={handleEmailSignIn}
            className="space-y-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            {/* Name field - shown when creating new account */}
            {isNewUser && (
              <motion.div
                className="space-y-2.5"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Label htmlFor="name" className="text-sm font-semibold text-gray-700">
                  Name <span className="text-red-500">*</span>
                </Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 md:hidden">
                    <User className="w-5 h-5" />
                  </span>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={isNewUser}
                    disabled={loading}
                    autoComplete="name"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  ✨ We&apos;ll create a new account for you!
                </p>
              </motion.div>
            )}

            <div className="space-y-2.5">
              <Label htmlFor="email" className="text-sm font-semibold text-gray-700">
                Email <span className="text-red-500">*</span>
              </Label>
              <div className="relative w-full">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 md:hidden">
                  <Mail className="w-5 h-5" />
                </span>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    // Reset new user state when email changes
                    if (isNewUser) {
                      setIsNewUser(false);
                      setName('');
                    }
                  }}
                  required
                  disabled={loading}
                  autoComplete="email"
                  className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="password" className="text-sm font-semibold text-gray-700">Password</Label>
              <div className="relative w-full">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 md:hidden">
                  <Lock className="w-5 h-5" />
                </span>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-[44px] md:pl-4 pr-[36px] md:pr-12 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors z-10"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="remember-me"
                  checked={rememberMe}
                  onChange={(e) => {
                    setRememberMe(e.target.checked);
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('rememberMe', e.target.checked ? 'true' : 'false');
                    }
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black focus:ring-offset-0 cursor-pointer"
                />
                <Label
                  htmlFor="remember-me"
                  className="text-sm font-normal text-gray-700 cursor-pointer select-none"
                >
                  Remember me
                </Label>
              </div>
              <Button
                type="button"
                variant="link"
                className="p-0 h-auto text-sm text-gray-600 hover:text-black"
                onClick={() => router.push('/forgot-password')}
              >
                Forgot password?
              </Button>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" className="w-full h-12 text-base font-semibold bg-black hover:bg-gray-800 shadow-lg pl-8 pr-8 pt-[13px] pb-[13px]" disabled={loading}>
                {loading ? (isNewUser ? 'Creating account...' : 'Signing in...') : (isNewUser ? 'Create Account' : 'Sign In')}
              </Button>
            </motion.div>

            {isNewUser && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center"
              >
                <Button
                  type="button"
                  variant="link"
                  className="text-sm text-gray-600 hover:text-black"
                  onClick={() => {
                    setIsNewUser(false);
                    setName('');
                  }}
                >
                  Already have an account? Sign in instead
                </Button>
              </motion.div>
            )}
          </motion.form>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-500">Or continue with</span>
            </div>
          </div>

          {/* Google Sign In */}
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 text-base font-medium bg-gray-50 hover:bg-gray-100 border-gray-300 shadow-sm pl-8 pr-8 pt-[13px] pb-[13px]"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
            >
              {googleLoading ? 'Signing in...' : (
                <>
                  <svg className="mr-4 h-5 w-5" viewBox="0 0 24 24">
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
                  Sign in with Google
                </>
              )}
            </Button>
          </motion.div>

          {/* Sign Up Link */}
          <motion.div
            className="text-center text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <span className="text-gray-600">Don&apos;t have an account? </span>
            <Button
              variant="link"
              className="p-0 h-auto font-semibold text-black"
              onClick={() => router.push('/sign-up')}
            >
              Sign up
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
