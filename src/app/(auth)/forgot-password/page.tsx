'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ArrowLeft, Mail, CheckCircle2, Loader2, Send, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        toast.error('Please enter a valid email address');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send reset email');
      }

      setSent(true);
      toast.success('Reset email sent! Check your inbox.');
    } catch (error: any) {
      console.error('Password reset error:', error);
      toast.error(error.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Left side - Illustration */}
      <motion.div
        className="hidden lg:flex lg:w-2/3 relative bg-gradient-to-br from-blue-50 via-emerald-50 to-pink-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/50 via-pink-50/30 to-orange-50/20" />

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

      {/* Right side - Forgot Password Form */}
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
              whileHover={{ scale: 1.15, rotate: 90 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <div className="w-14 h-14 bg-black rounded-full flex items-center justify-center shadow-lg">
                <KeyRound className="w-7 h-7 text-white" />
              </div>
            </motion.div>
            <h1 className="text-3xl font-bold text-gray-900">Forgot Password?</h1>
            <p className="text-base text-gray-600">
              {sent 
                ? "We've sent you a reset link"
                : "Enter your email and we'll send you a reset link"
              }
            </p>
          </motion.div>

          <AnimatePresence mode="wait">
            {!sent ? (
              <motion.form
                key="form"
                onSubmit={handleResetPassword}
                className="space-y-5"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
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
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                      autoComplete="email"
                      className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>

                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button 
                    type="submit" 
                    className="w-full h-12 text-base font-semibold bg-black hover:bg-gray-800 shadow-lg pl-8 pr-8 pt-[13px] pb-[13px]" 
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Reset Link
                      </>
                    )}
                  </Button>
                </motion.div>

                <motion.div
                  className="text-center text-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.6 }}
                >
                  <Link href="/sign-in">
                    <Button
                      variant="link"
                      className="p-0 h-auto font-semibold text-black inline-flex items-center gap-2"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back to sign in
                    </Button>
                  </Link>
                </motion.div>
              </motion.form>
            ) : (
              <motion.div
                key="success"
                className="space-y-5"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5 }}
              >
                <div className="flex justify-center mb-4">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center"
                  >
                    <CheckCircle2 className="h-10 w-10 text-green-600" />
                  </motion.div>
                </div>

                <div className="text-center space-y-3">
                  <h3 className="text-xl font-bold text-gray-900">Check your inbox</h3>
                  <p className="text-sm text-gray-600">
                    We've sent a password reset link to{' '}
                    <span className="font-semibold text-gray-900">{email}</span>
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    Didn't receive the email? Check your spam folder or try again in a few minutes.
                  </p>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <div className="text-blue-600 mt-0.5">
                        💡
                      </div>
                      <div>
                        <p className="text-sm font-medium text-blue-900 mb-1">Tips for finding your reset email:</p>
                        <ul className="text-sm text-blue-800 space-y-1">
                          <li>• Check your spam/junk folder</li>
                          <li>• Look for emails from "BlizFlow"</li>
                          <li>• The email may take 2-3 minutes to arrive</li>
                          <li>• Add the sender’s email address to your contacts</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4">
                  <Button
                    onClick={() => setSent(false)}
                    variant="outline"
                    className="w-full h-12 text-base font-medium"
                  >
                    Try another email
                  </Button>

                  <Link href="/sign-in">
                    <Button
                      variant="link"
                      className="w-full h-auto font-semibold text-black"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back to sign in
                    </Button>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
