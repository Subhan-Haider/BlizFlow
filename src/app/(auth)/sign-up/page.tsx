'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithGoogle } from '@/firebase/auth/googleAuth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { initiateOtpFlow } from '@/services/otpService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Plus, Mail, Lock, User } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

// Animated colorful characters component (reused from sign-in)
const AnimatedCharacters = () => {
  const [particlePositions, setParticlePositions] = useState<Array<{ left: number; top: number }>>([]);
  const [mounted, setMounted] = useState(false);

  // Generate particle positions only on client side to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
    setParticlePositions(
      Array.from({ length: 40 }, () => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
      }))
    );
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Background gradient - very light pinkish-purple to subtle peach */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-50/50 via-pink-50/30 to-orange-50/20" />

      {/* Subtle purple dots (particle effect) - more and fainter */}
      {mounted && particlePositions.map((pos, i) => (
        <motion.div
          key={`dot-${i}`}
          className="absolute w-0.5 h-0.5 bg-purple-200 rounded-full"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0.1, 0.3, 0.1],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 4 + (i % 4),
            repeat: Infinity,
            delay: i * 0.15,
          }}
          style={{
            left: `${pos.left}%`,
            top: `${pos.top}%`,
          }}
        />
      ))}

      {/* Light Orange Circle (top-left) - LARGER */}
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
          {/* Two horizontal lines for eyes */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -mt-3">
            <div className="flex gap-3">
              <div className="w-1 h-1 bg-gray-700 rounded-full" />
              <div className="w-1 h-1 bg-gray-700 rounded-full" />
            </div>
          </div>
          {/* Upward-curving arc for smile */}
          <motion.div
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 mt-2 w-8 h-4 border-2 border-gray-700 rounded-full border-t-transparent border-l-transparent border-r-transparent"
            animate={{ scaleX: [1, 1.1, 1] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />
        </div>
      </motion.div>

      {/* Pale Yellow Circle (mid-right) - MUCH LARGER */}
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
          {/* Three horizontal dots (ellipsis) */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="flex gap-3">
              <div className="w-2 h-2 bg-gray-600 rounded-full" />
              <div className="w-2 h-2 bg-gray-600 rounded-full" />
              <div className="w-2 h-2 bg-gray-600 rounded-full" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Black Blob (lower-right) - LARGER */}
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
          {/* Tiny white dot and short line on upper-left edge */}
          <div className="absolute top-4 left-4">
            <div className="w-1.5 h-1.5 bg-white rounded-full mb-1" />
            <div className="w-3 h-0.5 bg-white rounded" />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

function SignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!email || !password || !name) {
        toast.error('Please fill in all fields');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        toast.error('Password must be at least 6 characters');
        setLoading(false);
        return;
      }

      try {
        const otp = await initiateOtpFlow(email);

        try {
          const response = await fetch('/api/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp }),
          });

          const data = await response.json();

          if (data.success) {
            toast.success('Verification code sent to your email!');
          } else if (data.otp) {
            toast.warning('SMTP not configured. OTP will be shown on verification page.');
            router.push(
              `/verify-otp?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}&name=${encodeURIComponent(name)}&signup=true&otp=${data.otp}`
            );
            return;
          } else {
            toast.warning('Email sending failed. Check verification page for OTP.');
            console.log(`🔑 OTP for ${email}: ${otp}`);
          }
        } catch (apiError) {
          console.error('Error checking email status:', apiError);
          console.log(`🔑 OTP for ${email}: ${otp}`);
        }

        router.push(
          `/verify-otp?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}&name=${encodeURIComponent(name)}&signup=true`
        );
      } catch (error: any) {
        console.error('OTP error:', error);
        toast.info('Please check your email or the verification page for the code');
        router.push(
          `/verify-otp?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}&name=${encodeURIComponent(name)}&signup=true`
        );
      }
    } catch (error: any) {
      console.error('Sign up error:', error);
      toast.error(error.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        await setDoc(doc(db, 'users', user.uid), {
          name: user.displayName || 'User',
          email: user.email,
          createdAt: new Date().toISOString(),
        }, { merge: true });

        try {
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
          await fetch('/api/email/send-automated', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              trigger: 'user_signup',
              email: user.email || '',
              variables: {
                name: user.displayName || user.email?.split('@')[0] || 'User',
                email: user.email || '',
                appUrl: appUrl,
              },
            }),
          });
        } catch (emailError) {
          console.log('Welcome email will be sent in background');
        }

        toast.success('Account created with Google!');
        router.push('/dashboard');
      }
    } catch (error: any) {
      console.error('Google sign up error:', error);
      toast.error(error.message || 'Failed to sign up with Google');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Left side - Illustration */}
      <motion.div
        className="hidden lg:flex lg:w-2/3 relative bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <AnimatedCharacters />
      </motion.div>

      {/* Right side - Sign Up Form */}
      <motion.div
        className="w-full lg:w-1/3 flex items-center justify-center pt-[10px] pb-[10px] pl-8 lg:pl-12 pr-[34px] bg-white"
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
            <h1 className="text-3xl font-bold text-gray-900">Create Account</h1>
            <p className="text-base text-gray-600">Enter your information to get started</p>
          </motion.div>

          {/* Form */}
          <motion.form
            onSubmit={handleEmailSignUp}
            className="space-y-5"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="space-y-2.5">
              <Label htmlFor="name" className="text-sm font-semibold text-gray-700">Name</Label>
              <div className="relative w-full">
                {/* Icon - Hidden on desktop */}
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 md:hidden">
                  <User className="w-5 h-5" />
                </span>
                {/* Input */}
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-[44px] md:pl-4 pr-[36px] md:pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="email" className="text-sm font-semibold text-gray-700">
                Email <span className="text-red-500">*</span>
              </Label>
              <div className="relative w-full">
                {/* Icon - Hidden on desktop */}
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 md:hidden">
                  <Mail className="w-5 h-5" />
                </span>
                {/* Input */}
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                  className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              <p className="text-xs text-gray-500">Email is required for account creation</p>
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="password" className="text-sm font-semibold text-gray-700">Password</Label>
              <div className="relative w-full">
                {/* Left Icon - Hidden on desktop */}
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10 md:hidden">
                  <Lock className="w-5 h-5" />
                </span>
                {/* Input */}
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  disabled={loading}
                  className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-[44px] md:pl-4 pr-[36px] md:pr-12 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
                {/* Right Icon (Eye toggle) */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors z-10"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-gray-500">Must be at least 6 characters</p>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" className="w-full h-12 text-base font-semibold bg-black hover:bg-gray-800 shadow-lg pl-8 pr-8 pt-[13px] pb-[13px]" disabled={loading}>
                {loading ? 'Creating account...' : 'Sign Up'}
              </Button>
            </motion.div>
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

          {/* Google Sign Up */}
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 text-base font-medium bg-gray-50 hover:bg-gray-100 border-gray-300 shadow-sm pl-8 pr-8 pt-[13px] pb-[13px]"
              onClick={handleGoogleSignUp}
              disabled={googleLoading || loading}
            >
              {googleLoading ? 'Signing up...' : (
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
                  G Sign up with Google
                </>
              )}
            </Button>
          </motion.div>

          {/* Sign In Link */}
          <motion.div
            className="text-center text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <span className="text-gray-600">Already have an account? </span>
            <Button
              variant="link"
              className="p-0 h-auto font-semibold text-black"
              onClick={() => router.push('/sign-in')}
            >
              Sign in
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <SignUpContent />
    </Suspense>
  );
}
