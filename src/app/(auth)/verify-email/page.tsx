'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/firebase';
import { applyActionCode } from 'firebase/auth';
import { Loader2, CheckCircle, XCircle, Mail, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { useUser } from '@/firebase/auth/use-user';
import { motion, AnimatePresence } from 'framer-motion';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'expired' | 'code-entry'>('loading');
  const [message, setMessage] = useState('We are verifying your email address. Please wait a moment...');
  const [verificationCode, setVerificationCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const oobCode = searchParams.get('oobCode');
  const mode = searchParams.get('mode');
  const email = searchParams.get('email');
  const userId = searchParams.get('userId');

  useEffect(() => {
    // If we have email and userId, show code entry form
    if (email && userId && !oobCode) {
      setStatus('code-entry');
      setMessage('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    // Otherwise, proceed with link-based verification
    const verifyEmail = async () => {
      if (!oobCode || mode !== 'verifyEmail') {
        setStatus('error');
        setMessage('Invalid verification link. Please request a new verification email.');
        return;
      }

      try {
        // Apply the email verification code
        await applyActionCode(auth, oobCode);

        // Update user document in Firestore (try to get user from auth if not already loaded)
        try {
          const currentUser = auth.currentUser;
          const userId = user?.uid || currentUser?.uid;

          if (userId) {
            const { doc, updateDoc } = await import('firebase/firestore');
            const { db } = await import('@/firebase');
            await updateDoc(doc(db, 'users', userId), {
              emailVerified: true,
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (firestoreError) {
          console.warn('Could not update Firestore:', firestoreError);
        }

        setStatus('success');
        setMessage('Your email has been successfully verified! You can now access all features of BlizFlow.');
        toast.success('Email verified successfully!');

        // Redirect to dashboard after 3 seconds
        setTimeout(() => {
          router.push('/dashboard');
        }, 3000);
      } catch (error: any) {
        console.error('Email verification error:', error);

        if (error.code === 'auth/expired-action-code') {
          setStatus('expired');
          setMessage('This verification link has expired. For security reasons, please request a new link.');
        } else if (error.code === 'auth/invalid-action-code') {
          setStatus('error');
          setMessage('This link is invalid or has already been used. Please try requesting a new one.');
        } else {
          setStatus('error');
          setMessage(error.message || 'We encountered an error while verifying your email. Please try again.');
        }
      }
    };

    verifyEmail();
  }, [oobCode, mode, email, userId, router, user]);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();

    if (verificationCode.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          code: verificationCode,
          userId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setStatus('success');
        setMessage('Your email has been successfully verified! Redirecting to sign in...');
        toast.success('Email verified successfully!');

        setTimeout(() => {
          router.push('/sign-in');
        }, 2000);
      } else {
        toast.error(data.message || 'Invalid verification code');
        setVerificationCode('');
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast.error('Failed to verify code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('New verification code sent!');

        // In development, show the code
        if (process.env.NODE_ENV === 'development' && data.otp) {
          console.log('🔐 Verification Code (Dev Mode):', data.otp);
          toast.info(`Dev Mode: Your code is ${data.otp}`, { duration: 10000 });
        }
      } else {
        toast.error('Failed to send code. Please try again.');
      }
    } catch (error) {
      console.error('Resend error:', error);
      toast.error('Failed to send code. Please try again.');
    }
  };

  const handleResendVerification = async () => {
    const currentUser = auth.currentUser;
    const userEmail = user?.email || currentUser?.email;

    if (!userEmail) {
      toast.error('Session expired. Please sign in again.');
      router.push('/sign-in');
      return;
    }

    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Verification code sent! Check your inbox.');
        setStatus('code-entry'); // Switch to code entry mode
        setMessage('Please enter the 6-digit verification code sent to your email.');

        if (process.env.NODE_ENV === 'development' && data.otp) {
          console.log('🔐 Verification Code (Dev Mode):', data.otp);
          toast.info(`Dev Mode: Your code is ${data.otp}`, { duration: 10000 });
        }
      } else {
        toast.error(data.error || 'Failed to send code');
      }
    } catch (error) {
      console.error('Error sending code:', error);
      toast.error('Network error. Please try again.');
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen overflow-hidden bg-[#0a0a0b]">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full animate-pulse delay-700" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-[440px] px-4"
      >
        <div className="mb-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 mb-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20"
          >
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            <span className="text-[11px] font-bold tracking-wider text-indigo-300 uppercase">Secure Verification</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-3xl font-black text-white tracking-tight"
          >
            Bliz<span className="text-indigo-500">Flow</span>
          </motion.h1>
        </div>

        <Card className="border-0 bg-white shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] overflow-hidden rounded-[24px]">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />

          <CardHeader className="pt-10 pb-4 text-center">
            <AnimatePresence mode="wait">
              {status === 'loading' && (
                <motion.div
                  key="loading-icon"
                  initial={{ opacity: 0, rotate: -180, scale: 0.5 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.5 }}
                  className="mx-auto mb-6 flex items-center justify-center h-20 w-20 rounded-full bg-indigo-50 border-[3px] border-indigo-100"
                >
                  <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
                </motion.div>
              )}
              {status === 'success' && (
                <motion.div
                  key="success-icon"
                  initial={{ opacity: 0, rotate: -180, scale: 0.5 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  className="mx-auto mb-6 flex items-center justify-center h-20 w-20 rounded-full bg-emerald-50 border-[3px] border-emerald-100 shadow-[0_0_40px_rgba(16,185,129,0.2)]"
                >
                  <CheckCircle className="h-10 w-10 text-emerald-500" />
                </motion.div>
              )}
              {(status === 'error' || status === 'expired') && (
                <motion.div
                  key="error-icon"
                  initial={{ opacity: 0, rotate: -180, scale: 0.5 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  className="mx-auto mb-6 flex items-center justify-center h-20 w-20 rounded-full bg-rose-50 border-[3px] border-rose-100"
                >
                  <XCircle className="h-10 w-10 text-rose-500" />
                </motion.div>
              )}
              {status === 'code-entry' && (
                <motion.div
                  key="code-icon"
                  initial={{ opacity: 0, rotate: -180, scale: 0.5 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  className="mx-auto mb-6 flex items-center justify-center h-20 w-20 rounded-full bg-indigo-50 border-[3px] border-indigo-100"
                >
                  <ShieldCheck className="h-10 w-10 text-indigo-500" />
                </motion.div>
              )}
            </AnimatePresence>

            <CardTitle className="text-2xl font-bold text-slate-900 tracking-tight">
              {status === 'loading' && 'Authenticating URL'}
              {status === 'success' && 'Welcome to the Flow'}
              {status === 'code-entry' && 'Verification Required'}
              {(status === 'error' || status === 'expired') && 'Something went wrong'}
            </CardTitle>
            <CardDescription className="px-4 text-slate-500 font-medium leading-relaxed mt-2">
              {message}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-8 pb-10 space-y-6">
            <AnimatePresence mode="wait">
              {status === 'success' ? (
                <motion.div
                  key="success-action"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center"
                >
                  <div className="flex items-center justify-center gap-2 text-sm text-slate-400 mb-6">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <span>Redirecting to your dashboard...</span>
                  </div>
                  <Button
                    onClick={() => router.push('/dashboard')}
                    className="w-full h-12 rounded-xl bg-slate-900 border-0 hover:bg-slate-800 text-white font-bold transition-all shadow-[0_8px_16px_rgba(0,0,0,0.1)] group"
                  >
                    Enter Dashboard
                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
              ) : status === 'code-entry' ? (
                <motion.div
                  key="code-action"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <form onSubmit={handleVerifyCode} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                        6-Digit Code
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full h-14 bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 text-2xl font-black tracking-[0.5em] text-center focus:outline-none focus:border-indigo-500/30 focus:bg-white transition-all placeholder:text-slate-200"
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting || verificationCode.length !== 6}
                      className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-[0_12px_24px_-8px_rgba(79,70,229,0.4)] active:scale-[0.98] disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        'Verify Account'
                      )}
                    </Button>
                  </form>

                  <div className="pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      className="w-full text-[13px] font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
                    >
                      Didn&apos;t receive a code? Resend
                    </button>
                  </div>
                </motion.div>
              ) : (status === 'error' || status === 'expired') ? (
                <motion.div
                  key="error-action"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-3 text-left">
                    <div className="h-10 w-10 flex-shrink-0 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                      <ShieldCheck className="h-5 w-5 text-indigo-500" />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-slate-800">New Verification Code</p>
                      <p className="text-[12px] text-slate-500 leading-tight mt-0.5">We&apos;ll send a fresh 6-digit code to your email address.</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <Button
                      onClick={handleResendVerification}
                      className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all active:scale-[0.98]"
                    >
                      Resend Code
                    </Button>
                    <Button
                      onClick={() => router.push('/sign-in')}
                      variant="ghost"
                      className="w-full h-12 rounded-xl text-slate-500 font-bold hover:bg-slate-50 hover:text-slate-900"
                    >
                      Return to Sign In
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-indigo-500"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 10, ease: "linear" }}
                    />
                  </div>
                  <p className="text-[11px] text-center text-slate-400 font-bold tracking-widest uppercase">Security Protocol Initializing</p>
                </div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center text-[11px] font-bold text-slate-600 tracking-[0.2em] uppercase"
        >
          &copy; {new Date().getFullYear()} BlizFlow Intelligence Systems
        </motion.p>
      </motion.div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0b]">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className="text-white font-black tracking-widest text-xs uppercase">Loading BlizFlow Environment</p>
        </div>
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
