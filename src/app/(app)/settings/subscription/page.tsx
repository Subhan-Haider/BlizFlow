'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import {
  Wallet,
  CreditCard,
  AlertCircle,
  Repeat,
  ShieldCheck,
  Zap,
  Calendar,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  Lock,
  ChevronRight,
  Trophy
} from 'lucide-react';
import subscriptionService from '@/services/subscriptionService';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export default function SubscriptionSettingsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [subscription, setSubscription] = useState<any>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [updatingAutoPay, setUpdatingAutoPay] = useState(false);

  useEffect(() => {
    if (user) {
      loadSubscription();
    }
  }, [user]);

  const loadSubscription = async () => {
    if (!user) return;
    setSubscriptionLoading(true);
    try {
      const sub = await subscriptionService.getUserSubscription(user.uid);
      setSubscription(sub);
    } catch (error) {
      console.error('Error loading subscription:', error);
    } finally {
      setSubscriptionLoading(false);
    }
  };

  const handleAutoPayToggle = async (enabled: boolean) => {
    if (!user || !subscription?.id) return;
    setUpdatingAutoPay(true);
    try {
      const result = await subscriptionService.setAutoRenew(user.uid, enabled);
      if (result.success) {
        setSubscription({ ...subscription, autoRenew: enabled });
        toast.success(`Auto-pay ${enabled ? 'enabled' : 'disabled'}`);
      } else {
        toast.error(result.error || 'Failed to update auto-pay');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setUpdatingAutoPay(false);
    }
  };

  if (subscriptionLoading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="flex flex-col items-center gap-2">
          <Zap className="h-8 w-8 text-primary animate-pulse" />
          <p className="text-sm text-muted-foreground animate-pulse">Checking your status...</p>
        </div>
      </div>
    );
  }

  const isTrial = subscription?.status === 'trial';
  const isActive = subscription?.status === 'active';
  const isExpired = subscription?.status === 'expired' || subscription?.status === 'past_due';

  const nextBillingDate = subscription?.endDate ? new Date(subscription.endDate.seconds * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : (subscription?.trialEndDate ? new Date(subscription.trialEndDate.seconds * 1000).toLocaleDateString() : 'N/A');

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Subscription Management</h2>
          <p className="text-muted-foreground mt-1">
            Control your access, auto-renewal settings, and loyalty perks.
          </p>
        </div>
        <Link href="/billing">
          <Button variant="outline" className="gap-2 group">
            <Clock className="h-4 w-4" /> Billing History <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Button>
        </Link>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-primary/10 shadow-lg overflow-hidden relative">
          <div className="absolute top-0 right-0 p-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
          <CardHeader className="pb-4">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  {subscription?.plan?.charAt(0).toUpperCase() + subscription?.plan?.slice(1) || 'Free'} Plan
                  {isActive && <Badge className="bg-green-500 hover:bg-green-600 border-0 h-5 px-1.5 uppercase tracking-tighter text-[10px]">Active</Badge>}
                </CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5" />
                  {isTrial ? 'Trial period ends' : (isActive ? 'Renews on' : 'Plan ended')}: {nextBillingDate}
                </CardDescription>
              </div>
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 rounded-2xl bg-muted/30 border border-muted-foreground/10 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
                    <Repeat className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Bill Auto-Pay</p>
                    <p className="text-[11px] text-muted-foreground">Keep your service running without interruptions</p>
                  </div>
                </div>
                <Switch
                  checked={subscription?.autoRenew ?? false}
                  onCheckedChange={handleAutoPayToggle}
                  disabled={updatingAutoPay || !subscription}
                />
              </div>

              {subscription?.autoRenew && (
                <div className="flex items-center gap-2 px-2 py-1 bg-green-500/10 rounded-lg">
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                  <span className="text-[10px] font-bold text-green-700 uppercase tracking-wider">Automatic renewal is active</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Current Usage</p>
                  <p className="text-xs font-bold">75%</p>
                </div>
                <Progress value={75} className="h-1.5" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Feature Access</p>
                  <p className="text-xs font-bold">FULL</p>
                </div>
                <Progress value={100} className="h-1.5 bg-muted" indicatorClassName="bg-green-500" />
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-muted/30 border-t flex flex-col items-start gap-4 p-6">
            <div className="flex items-center gap-6 w-full">
              <div className="flex -space-x-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-8 w-8 rounded-full border-2 border-background bg-muted flex items-center justify-center overflow-hidden relative">
                    <Image
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 10}`}
                      alt="avatar"
                      fill
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Join <span className="text-foreground font-bold">2,400+ members</span> using premium features today.</p>
            </div>
            <div className="flex gap-3 w-full">
              <Link href="/subscription" className="flex-1">
                <Button className="w-full font-bold shadow-lg shadow-primary/20">Upgrade My Plan</Button>
              </Link>
              <Link href="/billing" className="flex-1">
                <Button variant="outline" className="w-full font-bold">View Invoices</Button>
              </Link>
            </div>
          </CardFooter>
        </Card>

        <div className="space-y-6">
          <Card className="bg-indigo-600 text-white border-0 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-20 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:scale-110 transition-transform duration-500" />
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Savings Check
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 relative z-10">
              <p className="text-sm text-indigo-100 italic">"Switch to yearly and save up to $120/year compared to monthly billing."</p>
              <div className="h-px bg-white/20 w-full" />
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span>Yearly Value</span>
                <span className="text-green-300">+ $45 SAVED</span>
              </div>
            </CardContent>
            <CardFooter>
              <Button size="sm" className="w-full bg-white text-indigo-600 hover:bg-white/90 font-black">SAVE NOW</Button>
            </CardFooter>
          </Card>

          <Card className="border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Safe Billing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Lock className="h-3 w-3 text-muted-foreground" />
                  <p className="text-[10px] text-muted-foreground font-medium uppercase">PCI Compliance</p>
                </div>
                <p className="text-xs">Your payment information is tokenized and stored on encrypted Stripe servers.</p>
              </div>
              <Separator />
              <div className="space-y-2">
                <p className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">Support</p>
                <Button variant="link" className="p-0 h-auto text-xs font-bold gap-1 text-primary">Email Support <ChevronRight className="h-3 w-3" /></Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {isExpired && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6"
        >
          <div className="h-14 w-14 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h4 className="text-lg font-black text-red-900 dark:text-red-400 uppercase tracking-tighter">Plan Inactive / Payment Required</h4>
            <p className="text-sm text-red-700 dark:text-red-300 mt-1 max-w-xl">
              Your recent payment attempt failed or your trial has expired. To restore full access to all your tools and data, please update your payment method.
            </p>
          </div>
          <Button onClick={() => router.push('/subscription')} className="bg-red-600 hover:bg-red-700 text-white font-black px-8 h-12 shadow-xl shadow-red-500/20 shrink-0">
            RESTORE ACCESS
          </Button>
        </motion.div>
      )}
    </div>
  );
}
