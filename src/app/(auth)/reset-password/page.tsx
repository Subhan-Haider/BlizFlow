'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ArrowLeft, Lock, Eye, EyeOff, CheckCircle2, XCircle, Loader2, ShieldCheck, Sparkles, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validating, setValidating] = useState(true);
  const [valid, setValid] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  // Calculate password strength
  useEffect(() => {
    if (!password) {
      setPasswordStrength(0);
      return;
    }

    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;

    setPasswordStrength(strength);
  }, [password]);

  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setValidating(false);
        setValid(false);
        return;
      }

      try {
        const { doc, getDoc, deleteDoc } = await import('firebase/firestore');
        const { db } = await import('@/firebase');

        const resetDocRef = doc(db, 'passwordResetTokens', token);
        const resetDoc = await getDoc(resetDocRef);

        if (!resetDoc.exists()) {
          setValid(false);
          setValidating(false);
          return;
        }

        const resetData = resetDoc.data();
        const expiresAt = resetData.expiresAt?.toDate();

        if (expiresAt && expiresAt < new Date()) {
          setValid(false);
          setValidating(false);
          await deleteDoc(resetDocRef);
          return;
        }

        setValid(true);
      } catch (error: any) {
        console.error('Token validation error:', error);
        setValid(false);
      } finally {
        setValidating(false);
      }
    };

    validateToken();
  }, [token]);

  const getPasswordStrengthLabel = () => {
    if (passwordStrength === 0) return { text: '', color: '' };
    if (passwordStrength <= 2) return { text: 'Weak', color: 'text-rose-500' };
    if (passwordStrength === 3) return { text: 'Fair', color: 'text-amber-500' };
    if (passwordStrength === 4) return { text: 'Good', color: 'text-blue-500' };
    return { text: 'Strong', color: 'text-emerald-500' };
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength <= 2) return 'bg-rose-500';
    if (passwordStrength === 3) return 'bg-amber-500';
    if (passwordStrength === 4) return 'bg-blue-500';
    return 'bg-emerald-500';
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (password !== confirmPassword) {
        toast.error('Passwords do not match');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        toast.error('Password must be at least 6 characters');
        setLoading(false);
        return;
      }

      // First verify the token
      const response = await fetch('/api/reset-password/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to verify reset token');
      }

      // Since we can't update passwords server-side without Admin SDK,
      // we'll redirect to a success page with instructions
      toast.success('Token verified! Please check your email for Firebase password reset instructions.');

      // Redirect to sign-in page after a delay
      setTimeout(() => {
        router.push('/sign-in');
      }, 3000);

    } catch (error: any) {
      console.error('Password reset error:', error);
      toast.error(error.message || 'Failed to reset password');
    } finally {
      setLoading(false);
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
        className="relative z-10 w-full max-w-[440px] px-4 py-12"
      >
        <div className="mb-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 mb-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20"
          >
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            <span className="text-[11px] font-bold tracking-wider text-indigo-300 uppercase">Secure Encryption</span>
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

          {validating ? (
            <div className="py-20 text-center space-y-4">
              <Loader2 className="h-12 w-12 animate-spin text-indigo-500 mx-auto" />
              <p className="text-slate-500 font-medium">Validating security token...</p>
            </div>
          ) : !valid ? (
            <CardContent className="pt-12 pb-10 text-center space-y-6">
              <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-rose-50 border-[3px] border-rose-100 mb-2">
                <XCircle className="h-10 w-10 text-rose-500" />
              </div>
              <div className="space-y-2">
                <CardTitle className="text-2xl font-bold text-slate-900">Link Expired</CardTitle>
                <CardDescription className="text-slate-500 font-medium">
                  This reset link is no longer valid. For your security, reset links expire after 1 hour.
                </CardDescription>
              </div>
              <div className="space-y-3">
                <Button onClick={() => router.push('/forgot-password')} className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold">
                  Request New Link
                </Button>
                <Button onClick={() => router.push('/sign-in')} variant="ghost" className="w-full h-12 text-slate-500 font-bold">
                  Back to Sign In
                </Button>
              </div>
            </CardContent>
          ) : (
            <>
              <CardHeader className="pt-10 pb-6 text-center">
                <div className="mx-auto mb-6 flex items-center justify-center h-20 w-20 rounded-full bg-slate-900 shadow-xl border-[4px] border-slate-50">
                  <KeyRound className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-900 tracking-tight">Choose new password</CardTitle>
                <CardDescription className="font-medium text-slate-500 leading-relaxed">
                  Choose a secure password to protect your account.
                </CardDescription>
              </CardHeader>

              <CardContent className="px-8 pb-10">
                <form onSubmit={handleResetPassword} className="space-y-6">
                  <div className="space-y-2 text-left">
                    <Label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">New Password</Label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-14 pl-12 pr-12 rounded-xl bg-slate-50 border-slate-100 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>

                    {/* Strength Indicator */}
                    <AnimatePresence>
                      {password && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="pt-2 space-y-2"
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Security Strength</span>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${getPasswordStrengthLabel().color}`}>
                              {getPasswordStrengthLabel().text}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              className={`h-full ${getPasswordStrengthColor()}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${(passwordStrength / 5) * 100}%` }}
                              transition={{ duration: 0.3 }}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="space-y-2 text-left">
                    <Label className="text-xs font-bold uppercase tracking-widest text-slate-400 ml-1">Confirm Identity</Label>
                    <div className="relative group">
                      <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                      <Input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="h-14 pl-12 pr-12 rounded-xl bg-slate-50 border-slate-100 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 transition-all font-medium"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      disabled={loading || password !== confirmPassword || password.length < 8}
                      className="w-full h-14 rounded-xl bg-slate-900 border-0 hover:bg-slate-800 text-white font-bold transition-all shadow-xl active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100"
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          Update Password
                        </span>
                      )}
                    </Button>
                    <p className="mt-6 text-center">
                      <Link href="/sign-in" className="text-sm font-bold text-slate-400 hover:text-indigo-500 transition-colors inline-flex items-center gap-1.5">
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to sign in
                      </Link>
                    </p>
                  </div>
                </form>
              </CardContent>
            </>
          )}
        </Card>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center text-[10px] font-bold text-slate-600 tracking-[0.3em] uppercase"
        >
          &copy; {new Date().getFullYear()} BlizFlow Intelligence
        </motion.p>
      </motion.div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0b]">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className="text-white font-black tracking-widest text-xs uppercase">Initializing Authentication Layer</p>
        </div>
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
