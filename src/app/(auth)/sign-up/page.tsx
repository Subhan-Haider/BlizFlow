'use client';

import { emailRequest } from '@/lib/email-request';
import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { useRouter } from 'next/navigation';
import { signInWithGoogle } from '@/firebase/auth/googleAuth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { initiateOtpFlow } from '@/services/otpService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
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
          await emailRequest('/api/email/send-automated', {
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

  const inputClass = 'h-12 rounded-lg border-stone-300 bg-white text-base text-stone-950 focus-visible:ring-emerald-700';

  return (
    <AuthShell title="Create your account">
      <form onSubmit={handleEmailSignUp} className="mt-7 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)}
            autoComplete="name" required disabled={loading} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="name@example.com" value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email" required disabled={loading} className={inputClass} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input id="password" type={showPassword ? 'text' : 'password'} value={password}
              onChange={(e) => setPassword(e.target.value)} autoComplete="new-password"
              aria-describedby="password-help" minLength={6} required disabled={loading}
              className={inputClass + ' pr-12'} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-stone-600 hover:text-stone-950">
              {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </button>
          </div>
          <p id="password-help" className="text-xs text-stone-600">Use at least 6 characters.</p>
        </div>

        <Button type="submit" disabled={loading || googleLoading}
          className="h-12 w-full rounded-lg bg-emerald-800 text-base text-white hover:bg-emerald-900">
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-stone-600">
        <span className="h-px flex-1 bg-stone-200" />
        Or continue with
        <span className="h-px flex-1 bg-stone-200" />
      </div>

      <Button type="button" variant="outline" onClick={handleGoogleSignUp} disabled={googleLoading || loading}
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
        {googleLoading ? 'Signing up…' : 'Sign up with Google'}
      </Button>

      <p className="mt-6 text-center text-sm text-stone-700">
        Already have an account? <Link href="/sign-in" prefetch={false} className="font-semibold text-emerald-800 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
