'use client';

import { emailRequest } from '@/lib/email-request';
import { useState } from 'react';
import { db, auth } from '@/firebase';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { LogIn, UserPlus, Loader2, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import { signInWithGoogle } from '@/firebase/auth/googleAuth';
import { motion, AnimatePresence } from 'framer-motion';
import { BrandLogo } from '@/components/BrandLogo';

interface CustomerLoginDialogProps {
    ownerId: string;
    onLoginSuccess?: () => void;
    trigger?: React.ReactNode;
}

export default function CustomerLoginDialog({ ownerId, onLoginSuccess, trigger }: CustomerLoginDialogProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<'login' | 'signup'>('login');
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const sendWelcomeEmail = async (userEmail: string | null, userName: string) => {
        if (!userEmail) return;
        try {
            const welcomeHtml = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; background-color: #f9f9f9;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <h1 style="color: #000; margin: 0;">Welcome to our Store! 🎉</h1>
                    </div>
                    <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                        <p style="font-size: 16px;">Hi <strong>${userName}</strong>,</p>
                        <p style="font-size: 16px; line-height: 1.6;">We're absolutely thrilled to have you here. Your account has been successfully created.</p>
                        <p style="font-size: 16px; line-height: 1.6;">You can now log in to view your orders, save your favorite products, and experience faster checkouts.</p>
                        <p style="font-size: 16px; line-height: 1.6;">If you have any questions, feel free to reply to this email.</p>
                        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                            <p style="margin: 0; color: #666;">Best regards,</p>
                            <p style="margin: 5px 0 0 0;"><strong>The Store Team</strong></p>
                        </div>
                    </div>
                </div>
            `;

            await emailRequest('/api/email/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    purpose: 'transactional',
                    to: userEmail,
                    subject: 'Welcome to our Store! 🎉',
                    html: welcomeHtml,
                    text: `Hi ${userName},\n\nWelcome to our store! We're absolutely thrilled to have you here. You can now log in to view your orders, save your favorite products, and experience faster checkouts.\n\nBest regards,\nThe Store Team`
                })
            });
        } catch (error) {
            console.error('Failed to send welcome email:', error);
        }
    };

    const handleGoogleAuth = async () => {
        setGoogleLoading(true);
        try {
            const user = await signInWithGoogle();
            if (user) {
                // Check if user exists
                const userDocRef = doc(db, 'users', user.uid);
                const userDoc = await getDoc(userDocRef);
                const isNewUser = !userDoc.exists();

                // Ensure customer profile exists
                await setDoc(userDocRef, {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName || user.email?.split('@')[0],
                    role: 'customer',
                    ownerId: ownerId,
                    lastLogin: Timestamp.now(),
                    updatedAt: Timestamp.now()
                }, { merge: true });

                if (isNewUser) {
                    await sendWelcomeEmail(user.email, user.displayName || user.email?.split('@')[0] || 'Customer');
                }

                toast.success('Signed in with Google');
                setIsOpen(false);
                if (onLoginSuccess) onLoginSuccess();
            }
        } catch (error: any) {
            console.error('Google Auth error:', error);
            toast.error(error.message || 'Google authentication failed');
        } finally {
            setGoogleLoading(false);
        }
    };

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (mode === 'login') {
                await signInWithEmailAndPassword(auth, email, password);
                toast.success('Logged in successfully');
            } else {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                const user = userCredential.user;

                if (name) {
                    await updateProfile(user, { displayName: name });
                }

                // Create user document with customer role
                await setDoc(doc(db, 'users', user.uid), {
                    uid: user.uid,
                    email: user.email,
                    displayName: name || user.email?.split('@')[0],
                    role: 'customer',
                    ownerId: ownerId, // Linked to this store
                    createdAt: Timestamp.now(),
                    updatedAt: Timestamp.now()
                }, { merge: true });

                toast.success('Account created successfully');
                await sendWelcomeEmail(user.email, name || user.email?.split('@')[0] || 'Customer');
            }

            setIsOpen(false);
            if (onLoginSuccess) onLoginSuccess();
        } catch (error: any) {
            console.error('Auth error:', error);
            let message = 'Authentication failed. Please try again.';
            
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
                message = 'Incorrect email or password. Please try again.';
            } else if (error.code === 'auth/email-already-in-use') {
                message = 'This email is already registered. Please sign in instead.';
            } else if (error.code === 'auth/weak-password') {
                message = 'Password should be at least 6 characters.';
            } else if (error.code === 'auth/too-many-requests') {
                message = 'Too many failed attempts. Please try again later.';
            }
            
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="ghost" size="sm" className="gap-2 font-medium">
                        <User className="h-4 w-4" />
                        Sign In
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px] border-none shadow-2xl bg-white rounded-2xl p-6 sm:p-8">
                <DialogHeader className="flex flex-col items-center text-center space-y-3 mb-2">
                    <div className="mb-1">
                        <BrandLogo size="lg" />
                    </div>
                    <DialogTitle className="text-lg sm:text-xl font-bold text-gray-900">
                        {mode === 'login' ? 'Welcome Back' : 'Create Account'}
                    </DialogTitle>
                    <div className="text-gray-500 text-xs sm:text-sm">
                        {mode === 'login' ? 'Sign in to your account' : 'Enter your information to get started'}
                    </div>
                </DialogHeader>

                <div className="space-y-4">
                    <form onSubmit={handleAuth} className="space-y-4">
                        <AnimatePresence mode="wait">
                            {mode === 'signup' && (
                                <motion.div 
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-2"
                                >
                                    <Label htmlFor="name" className="text-sm font-semibold text-gray-700">Full Name</Label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            id="name"
                                            placeholder="John Doe"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required={mode === 'signup'}
                                            disabled={loading}
                                            className="pl-10 h-11 border-gray-200 bg-background focus:ring-black transition-all"
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-sm font-semibold text-gray-700">Email Address</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="name@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled={loading}
                                    className="pl-10 h-11 border-gray-200 bg-background focus:ring-black transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-sm font-semibold text-gray-700">Password</Label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    disabled={loading}
                                    className="pl-10 h-11 pr-10 border-gray-200 bg-background focus:ring-black transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>

                        <Button 
                            type="submit" 
                            className="w-full h-11 bg-black hover:bg-gray-800 text-white shadow-xl transition-all font-semibold mt-2" 
                            disabled={loading || googleLoading}
                        >
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : mode === 'login' ? (
                                <LogIn className="h-4 w-4 mr-2" />
                            ) : (
                                <UserPlus className="h-4 w-4 mr-2" />
                            )}
                            {mode === 'login' ? 'Sign In' : 'Sign Up'}
                        </Button>
                    </form>

                    <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-gray-100" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-white px-3 text-gray-400 font-medium">Or continue with</span>
                        </div>
                    </div>

                    <Button 
                        variant="outline" 
                        className="w-full h-11 border-gray-100 bg-gray-50/50 hover:bg-gray-100 transition-all font-medium gap-3"
                        onClick={handleGoogleAuth}
                        disabled={googleLoading || loading}
                    >
                        {googleLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <svg className="h-5 w-5" viewBox="0 0 24 24">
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
                        )}
                        Sign in with Google
                    </Button>

                    <div className="text-center">
                        <p className="text-sm text-gray-500">
                            {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
                            <button
                                type="button"
                                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                                className="text-black font-semibold hover:underline transition-all"
                            >
                                {mode === 'login' ? "Sign Up" : 'Sign In'}
                            </button>
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
