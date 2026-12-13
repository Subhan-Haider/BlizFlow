'use client';

import { emailRequest } from '@/lib/email-request';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { applyRememberMePreference, readRememberMePreference } from '@/firebase/auth/remember-me';
import { auth } from '@/firebase';
import { verifyOtp, initiateOtpFlow } from '@/services/otpService';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  Mail,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Loader2,
  Lock,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [error, setError] = useState('');
  const [otpFromServer, setOtpFromServer] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const email = searchParams.get('email') || '';
  const password = searchParams.get('password') || '';
  const redirect = searchParams.get('redirect') || '/dashboard';

  useEffect(() => {
    if (!email) {
      toast.error('Session expired. Please sign in again.');
      router.push('/sign-in');
      return;
    }

    // Check if OTP was returned in URL params (dev)
    const urlOtp = searchParams.get('otp');
    if (urlOtp) {
      setOtpFromServer(urlOtp);
    }

    // Start timer for resend
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [email, router, searchParams, password, redirect]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      // Handle paste-like behavior if value is longer
      const digits = value.slice(0, 6).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        if (index + i < 6) newOtp[index + i] = d;
      });
      setOtp(newOtp);
      return;
    }

    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const otpCodeToVerify = otp.join('');

    if (otpCodeToVerify.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Verify OTP
      const result = await verifyOtp(email, otpCodeToVerify);

      if (!result.success) {
        setError(result.message || 'Invalid verification code');
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
        setLoading(false);
        return;
      }

      // OTP verified - complete sign in
      try {
        await applyRememberMePreference(auth, readRememberMePreference());
        await signInWithEmailAndPassword(auth, email, password);
        const currentUser = auth.currentUser;

        if (currentUser) {
          const isSuperAdmin = await superAdminService.isSuperAdminEmail(email);
          if (isSuperAdmin) {
            toast.success('Signed in as Super Admin!');
            router.push('/admin');
          } else {
            toast.success('Verification successful!');
            router.push(redirect);
          }
        }
      } catch (signInErr: any) {
        console.error('Sign in error after OTP:', signInErr);
        setError('Authentication failed. Please try again.');
        setLoading(false);
      }
    } catch (err: any) {
      console.error('OTP verify error:', err);
      setError('System error. Please try again later.');
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email || !canResend) return;

    setResendLoading(true);
    setCanResend(false);
    setTimer(60);
    setOtp(['', '', '', '', '', '']);

    try {
      const otpCode = await initiateOtpFlow(email);

      // Send code via generic email trigger
      await emailRequest('/api/email/send-automated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: '2fa_verification',
          email: email,
          variables: {
            email: email,
            verificationCode: otpCode,
          },
        }),
      });

      toast.success('A new security code has been sent.');
      if (process.env.NODE_ENV === 'development') {
        setOtpFromServer(otpCode);
      }
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      toast.error('Failed to resend code');
      setCanResend(true);
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen overflow-hidden bg-[#0a0a0b]">
      {/* Background Ambience */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-emerald-500/10 blur-[120px] rounded-full" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-[460px] px-6"
      >
        <div className="mb-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20"
          >
            <ShieldCheck className="h-4 w-4 text-blue-400" />
            <span className="text-[10px] font-bold tracking-[0.2em] text-blue-300 uppercase">Multi-Factor Auth</span>
          </motion.div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            Security <span className="text-blue-500">Check</span>
          </h1>
          <p className="mt-2 text-slate-400 text-sm font-medium">Verify your identity to continue</p>
        </div>

        <Card className="border-0 bg-white/100 shadow-[0_40px_80px_-16px_rgba(0,0,0,0.5)] overflow-hidden rounded-[32px]">
          <CardHeader className="pt-10 pb-4 text-center">
            <div className="mx-auto mb-6 flex items-center justify-center h-20 w-20 rounded-full bg-blue-50 border-[3px] border-blue-100 shadow-sm">
              <Lock className="h-9 w-9 text-blue-500" />
            </div>
            <CardTitle className="text-2xl font-extrabold text-slate-900 tracking-tight">Two-Step Verification</CardTitle>
            <CardDescription className="px-6 text-slate-500 font-medium leading-relaxed mt-2">
              We&apos;ve sent a 6-digit security code to <span className="text-blue-600 font-bold">{email}</span>. Please enter it below.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-8 pb-10">
            {otpFromServer && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 p-4 rounded-2xl bg-amber-50 border border-amber-100 text-center"
              >
                <p className="text-[11px] font-bold text-amber-600 uppercase tracking-widest mb-1">Dev Environment</p>
                <p className="text-2xl font-black text-amber-700 tracking-[0.3em] font-mono">{otpFromServer}</p>
              </motion.div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-8">
              <div className="flex justify-between gap-2 sm:gap-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-full aspect-square text-center text-2xl font-black rounded-2xl border-2 border-slate-100 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all outline-none"
                  />
                ))}
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center text-sm font-bold text-rose-500"
                >
                  {error}
                </motion.p>
              )}

              <Button
                type="submit"
                disabled={loading || otp.some(d => !d)}
                className="w-full h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-lg transition-all shadow-xl active:scale-[0.98] group"
              >
                {loading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Verify and Continue
                    <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </span>
                )}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-50 text-center">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={!canResend || resendLoading}
                className="inline-flex items-center justify-center gap-2 text-[13px] font-bold text-blue-600 hover:text-blue-700 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${resendLoading ? 'animate-spin' : ''}`} />
                {resendLoading ? 'Resending Code...' : canResend ? 'Resend Security Code' : `Resend in ${timer}s`}
              </button>
            </div>
          </CardContent>
        </Card>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-10"
        >
          <button
            onClick={() => router.push('/sign-in')}
            className="w-full flex items-center justify-center gap-2 text-slate-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0b]">
        <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
      </div>
    }>
      <VerifyOtpContent />
    </Suspense>
  );
}

