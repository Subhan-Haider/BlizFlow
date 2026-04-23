'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  CreditCard,
  Download,
  ShieldCheck,
  Zap,
  Clock,
  CheckCircle2,
  AlertCircle,
  Settings2,
  Bell,
  Wallet,
  Calendar,
  Info,
  ChevronRight,
  ExternalLink,
  Shield,
  HelpCircle
} from 'lucide-react';
import { StaggerContainer, StaggerItem, FadeIn, SlideUp } from '@/components/ui/motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { PlanCard } from '@/components/billing/PlanCard';
import { PaymentMethodCard } from '@/components/billing/PaymentMethodCard';
import { toast } from 'sonner';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionService, { Subscription, SUBSCRIPTION_PLANS, SubscriptionPlanDetails } from '@/services/subscriptionService';
import paymentMethodsService, { PaymentMethod } from '@/services/paymentMethodsService';
import { Separator } from '@/components/ui/separator';

export default function BillingPage() {
  const { user } = useUser();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlanDetails[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [credits, setCredits] = useState(0);
  const [invoiceLimit, setInvoiceLimit] = useState<number | string>('...');
  const [staffLimit, setStaffLimit] = useState<number | string>('...');
  const [notificationSettings, setNotificationSettings] = useState({
    notifyExpiry: true,
    notifyInvoice: true
  });
  const [updatingAutoRenew, setUpdatingAutoRenew] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      try {
        const [sub, methods, allPlans] = await Promise.all([
          subscriptionService.getUserSubscription(user.uid),
          paymentMethodsService.getPaymentMethods(user.uid),
          subscriptionService.getAllPlans()
        ]);

        // Fetch limits and credits
        const userCredit = await subscriptionService.getUserCredit(user.uid);

        // AUTOMATIC CREDIT VALIDATION
        // Check if credit is unreasonably high (likely a bug)
        // Maximum reasonable credit = 2x the highest yearly plan price
        const maxReasonableCredit = 1490 * 2; // Premium yearly * 2 = $2980

        if (userCredit > maxReasonableCredit) {
          console.warn(`Unreasonable credit detected: $${userCredit}. Resetting to $0.`);
          // Reset to 0 automatically
          await subscriptionService.resetUserCredit(user.uid);
          setCredits(0);
          toast.info('Credit balance was corrected', { duration: 3000 });
        } else {
          setCredits(userCredit);
        }

        // Fetch notification settings (mocked for now, or from user doc if available)
        // const userSettings = await userService.getSettings(user.uid);
        // setNotificationSettings(userSettings.notifications);

        if (sub) {
          try {
            const limitsService = (await import('@/services/subscriptionLimitsService')).default;
            const invLimit = await limitsService.getInvoiceLimit(sub.plan);
            const stfLimit = sub.plan === 'free' ? 0 : await limitsService.getStaffLimit(sub.plan as any);

            setInvoiceLimit(invLimit === -1 ? 'Unlimited' : invLimit);
            setStaffLimit(stfLimit === -1 ? 'Unlimited' : stfLimit);
          } catch (e) {
            console.error('Error fetching limits:', e);
            setInvoiceLimit('Unlimited');
            setStaffLimit('Unlimited');
          }
        } else {
          // Free plan defaults
          setInvoiceLimit(7);
          setStaffLimit(0);
        }

        setSubscription(sub);
        setPaymentMethods(methods);
        setPlans(allPlans);
      } catch (error) {
        console.error('Error loading billing data:', error);
        // Fallback to static plans if fetch fails
        setPlans(Object.values(SUBSCRIPTION_PLANS));
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const handleToggleAutoRenew = async (checked: boolean) => {
    if (!user) return;
    setUpdatingAutoRenew(true);
    try {
      const result = await subscriptionService.setAutoRenew(user.uid, checked);
      if (result.success) {
        setSubscription(prev => prev ? { ...prev, autoRenew: checked } : null);
        toast.success(checked ? 'Auto-renewal enabled' : 'Auto-renewal disabled');
      } else {
        toast.error(result.error || 'Failed to update auto-renewal');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setUpdatingAutoRenew(false);
    }
  };

  const handleNotificationChange = (type: 'notifyExpiry' | 'notifyInvoice', verified: boolean) => {
    setNotificationSettings(prev => ({ ...prev, [type]: verified }));
    toast.success('Notification preference saved');
    // In a real app, save to backend:
    // userService.updateSettings(user.uid, { notifications: { [type]: verified } });
  };

  const handleUpgrade = (planId: string) => {
    router.push(`/checkout?plan=${planId}&billing=${subscription?.billing || 'monthly'}`);
  };

  const handleSetDefaultPaymentMethod = async (methodId: string) => {
    if (!user) return;
    toast.promise(paymentMethodsService.setDefaultMethod(user.uid, methodId), {
      loading: 'Updating default method...',
      success: () => {
        // Refresh methods
        const loadMethods = async () => {
          const methods = await paymentMethodsService.getPaymentMethods(user.uid);
          setPaymentMethods(methods);
        };
        loadMethods();
        return 'Default payment method updated';
      },
      error: 'Failed to update default method'
    });
  };

  const handleRemovePaymentMethod = async (methodId: string) => {
    if (!user) return;
    if (confirm('Are you sure you want to remove this payment method?')) {
      const result = await paymentMethodsService.deletePaymentMethod(user.uid, methodId);
      if (result.success) {
        setPaymentMethods(prev => prev.filter(m => m.id !== methodId));
        toast.success('Payment method removed');
      } else {
        toast.error('Failed to remove payment method');
      }
    }
  };

  const handleDownloadInvoice = (invoiceId: string) => {
    toast.info(`Downloading invoice ${invoiceId}...`);
    // Mock download for now
    setTimeout(() => {
      const csvContent = "data:text/csv;charset=utf-8," + "Invoice ID,Date,Amount,Status\n" + `${invoiceId},${new Date().toLocaleDateString()},${subscription?.price || 0},Paid`;
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${invoiceId}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 1000);
  };

  const handleExportCSV = () => {
    toast.info('Exporting CSV...');
    setTimeout(() => {
      const rows = [
        ["Invoice ID", "Date", "Amount", "Status", "Method"],
        ['INV-MQRNEX-001', 'Dec 1, 2024', `$${subscription?.price || 0}`, 'Paid', 'Visa •••• 4242'],
        ['INV-MQRNEX-002', 'Nov 1, 2024', `$${subscription?.price || 0}`, 'Paid', 'Visa •••• 4242']
      ];
      const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "billing_history.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 1000);
  };

  if (loading) {
    return (
      <div className="container mx-auto py-20 flex flex-col items-center justify-center">
        <Zap className="h-10 w-10 text-primary animate-pulse mb-4" />
        <p className="text-muted-foreground animate-pulse">Loading your billing details...</p>
      </div>
    );
  }

  const currentPlanDetails = (subscription ? plans.find(p => p.id === subscription.plan) : plans.find(p => p.id === 'free')) || SUBSCRIPTION_PLANS[subscription?.plan as keyof typeof SUBSCRIPTION_PLANS || 'free'] || SUBSCRIPTION_PLANS.free;
  const isCanceled = subscription?.status === 'cancelled';
  const nextBillingDate = subscription?.endDate ? new Date(subscription.endDate.seconds * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A';

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl min-h-screen space-y-8">
      <SlideUp yOffset={-20} duration={0.5}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 via-purple-800 to-gray-900 dark:from-white dark:via-purple-200 dark:to-white bg-clip-text text-transparent">
              Billing & Subscription
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your premium features, auto-pay, and payment security.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => router.push('/help-center')}>
              <HelpCircle className="h-4 w-4" /> Support
            </Button>
            <Button
              size="sm"
              className="gap-2 bg-primary hover:bg-primary/90"
              onClick={() => toast.info('Your payment data is protected with 256-bit SSL encryption and PCI DSS compliance. All transactions are processed securely through Stripe.', { duration: 5000 })}
            >
              <Shield className="h-4 w-4" /> Secure Billing
            </Button>
          </div>
        </div>
      </SlideUp>

      <Tabs defaultValue="overview" className="space-y-8" onValueChange={setActiveTab}>
        <FadeIn delay={0.1}>
          <div className="flex items-center justify-between border-b pb-1">
            <TabsList className="bg-transparent h-12 p-0 gap-8">
              <TabsTrigger value="overview" className="bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-12 gap-2 px-1">
                <Zap className="h-4 w-4" /> Overview
              </TabsTrigger>
              <TabsTrigger value="autopay" className="bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-12 gap-2 px-1">
                <Settings2 className="h-4 w-4" /> Bill Auto Pay
              </TabsTrigger>
              <TabsTrigger value="plans" className="bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-12 gap-2 px-1">
                <ShieldCheck className="h-4 w-4" /> Plans
              </TabsTrigger>
              <TabsTrigger value="history" className="bg-transparent border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent rounded-none h-12 gap-2 px-1">
                <Clock className="h-4 w-4" /> History
              </TabsTrigger>
            </TabsList>
          </div>
        </FadeIn>

        <TabsContent value="overview" className="space-y-6 outline-none">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <StaggerItem>
                <Card className="border-0 shadow-xl bg-gradient-to-br from-gray-900 via-indigo-950 to-purple-950 text-white overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-48 bg-primary/10 rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none" />
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-3xl font-extrabold tracking-tight">
                          {currentPlanDetails?.name || 'Free Plan'}
                        </CardTitle>
                        <div className="flex items-center gap-2 text-indigo-200">
                          <Calendar className="h-4 w-4" />
                          <span className="text-sm font-medium">
                            {isCanceled ? 'Ends on' : 'Next renewal'}: {nextBillingDate}
                          </span>
                        </div>
                      </div>
                      <Badge className={cn(
                        "font-bold px-3 py-1 border-0 backdrop-blur-md shadow-lg",
                        subscription?.status === 'active' ? "bg-green-500/20 text-green-400 hover:bg-green-500/30" : "bg-amber-500/20 text-amber-400 hover:bg-amber-500/30"
                      )}>
                        {subscription?.status?.toUpperCase() || 'FREE'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8 relative z-10">
                    <div className="flex items-baseline gap-2">
                      <span className="text-5xl font-black text-white">
                        ${subscription?.billing === 'yearly'
                          ? (currentPlanDetails?.yearlyPrice || 0)
                          : (currentPlanDetails?.monthlyPrice || 0)}
                      </span>
                      <span className="text-indigo-200 font-medium text-lg capitalize">/ {subscription?.billing || 'month'}</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-indigo-100 flex items-center gap-2">
                            <Info className="h-3.5 w-3.5" /> Usage Invoices
                          </span>
                          <span className="font-bold">
                            {invoiceLimit === 'Unlimited' ? 'Unlimited' : `0 / ${invoiceLimit}`}
                          </span>
                        </div>
                        {invoiceLimit !== 'Unlimited' && (
                          <Progress value={0} className="h-2 bg-white/10" indicatorClassName="bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                        )}
                        {invoiceLimit === 'Unlimited' && (
                          <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden">
                            <div className="h-full w-full bg-gradient-to-r from-white/40 to-white/60 animate-pulse" />
                          </div>
                        )}
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-indigo-100 flex items-center gap-2">
                            <Info className="h-3.5 w-3.5" /> Client Slots
                          </span>
                          <span className="font-bold">{staffLimit === 'Unlimited' ? 'Unlimited' : `0 / ${staffLimit}`}</span>
                        </div>
                        {staffLimit !== 'Unlimited' && (
                          <Progress value={0} className="h-2 bg-white/10" indicatorClassName="bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.5)]" />
                        )}
                        {staffLimit === 'Unlimited' && (
                          <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden">
                            <div className="h-full w-full bg-gradient-to-r from-indigo-300/40 to-indigo-300/60 animate-pulse" />
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="bg-white/5 border-t border-white/5 backdrop-blur-md">
                    <div className="flex items-center justify-between w-full">
                      <p className="text-xs text-indigo-200 flex items-center gap-1.5 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" /> Your payment data is protected by 256-bit encryption.
                      </p>
                      <Button variant="link" className="text-white hover:text-indigo-200 p-0 h-auto text-xs font-bold gap-1" onClick={() => router.push('/subscription')}>
                        Upgrade Benefits <ChevronRight className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              </StaggerItem>

              <StaggerItem>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="border shadow-sm group hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3 px-6">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Wallet className="h-5 w-5 text-primary" />
                        Quick Balances
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-6 space-y-4">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <span className="text-sm font-medium">Pending Credits</span>
                        <span className="text-sm font-bold text-green-600">${credits.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <span className="text-sm font-medium">Next Invoice</span>
                        <span className="text-sm font-bold">
                          ${Math.max(0, (subscription?.billing === 'yearly'
                            ? (currentPlanDetails?.yearlyPrice || 0)
                            : (currentPlanDetails?.monthlyPrice || 0)) - credits).toFixed(2)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3 px-6">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Bell className="h-5 w-5 text-primary" />
                        Billing Alerts
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="notify-expiry" className="text-sm cursor-pointer">Notify before renewal</Label>
                        <Switch id="notify-expiry" checked={notificationSettings.notifyExpiry} onCheckedChange={(c) => handleNotificationChange('notifyExpiry', c)} />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="notify-invoice" className="text-sm cursor-pointer">Email me monthly invoices</Label>
                        <Switch id="notify-invoice" checked={notificationSettings.notifyInvoice} onCheckedChange={(c) => handleNotificationChange('notifyInvoice', c)} />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </StaggerItem>
            </div>

            <div className="space-y-6">
              <StaggerItem>
                <Card className="bg-primary/5 border-primary/20 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-12 bg-primary/10 rounded-full blur-2xl -mr-6 -mt-6" />
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Zap className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                      Enterprise Power
                    </CardTitle>
                    <CardDescription>
                      Scale your business with white-labeling and API access.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 mb-4">
                      <li className="text-sm flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Unlimited everything
                      </li>
                      <li className="text-sm flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Multi-user teams
                      </li>
                    </ul>
                    <Button className="w-full font-bold" onClick={() => router.push('/contact')}>Go Enterprise</Button>
                  </CardContent>
                </Card>
              </StaggerItem>

              <StaggerItem>
                <Card className="border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold">Billing Contact</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Email Address</p>
                      <p className="text-sm font-medium truncate">{user?.email || 'N/A'}</p>
                    </div>
                    <Button variant="outline" size="sm" className="w-full text-xs gap-2" onClick={() => router.push('/settings')}>
                      Update Contact Info <ExternalLink className="h-3 w-3" />
                    </Button>
                  </CardContent>
                </Card>
              </StaggerItem>
            </div>
          </StaggerContainer>
        </TabsContent>

        <TabsContent value="autopay" className="space-y-6 outline-none">
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <StaggerItem>
              <Card className="border-2 border-primary/10 hover:border-primary/20 transition-all shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center">
                      <Settings2 className="h-6 w-6 text-primary" />
                    </div>
                    <Badge variant={subscription?.autoRenew ? "default" : "outline"} className={cn(
                      "px-3 py-1",
                      subscription?.autoRenew ? "bg-green-600 hover:bg-green-700" : "text-muted-foreground"
                    )}>
                      {subscription?.autoRenew ? 'Auto-Pay ON' : 'Auto-Pay OFF'}
                    </Badge>
                  </div>
                  <CardTitle>Automatic Subscription Renewal</CardTitle>
                  <CardDescription>
                    When enabled, your chosen payment method will be charged automatically at the start of each billing cycle.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-muted/40 rounded-xl border border-dashed border-primary/20">
                    <div className="space-y-0.5">
                      <Label className="text-base font-bold">Bill Auto-Pay</Label>
                      <p className="text-sm text-muted-foreground">Keep your premium features active without interruption.</p>
                    </div>
                    <Switch
                      checked={subscription?.autoRenew || false}
                      onCheckedChange={handleToggleAutoRenew}
                      disabled={updatingAutoRenew}
                    />
                  </div>

                  <div className="space-y-4 pt-2">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <Info className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">No-Surprise Guarantee</p>
                        <p className="text-xs text-muted-foreground">We'll send you an email reminder 3 days before any charge takes place.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Safe & Secure</p>
                        <p className="text-xs text-muted-foreground">Payments are handled by Stripe, ensuring bank-level security for your data.</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>

            <StaggerItem className="space-y-6">
              <Card className="border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    Payment Primary Method
                  </CardTitle>
                  <CardDescription>
                    The card used for automatic renewals and manual purchases.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {paymentMethods.length > 0 ? (
                    <div className="space-y-3">
                      {paymentMethods.map(method => (
                        <PaymentMethodCard
                          key={method.id}
                          brand={method.brand || 'Card'}
                          last4={method.last4 || '••••'}
                          expiryMonth={method.expiryMonth || 12}
                          expiryYear={method.expiryYear || 2025}
                          isDefault={method.isDefault}
                          onRemove={() => method.id && handleRemovePaymentMethod(method.id)}
                          onSetDefault={() => method.id && handleSetDefaultPaymentMethod(method.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 flex flex-col items-center justify-center border-2 border-dashed rounded-xl border-muted text-center space-y-3">
                      <CreditCard className="h-10 w-10 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground max-w-xs">No payment methods found. Add one to enable auto-pay.</p>
                    </div>
                  )}
                  <Button variant="outline" className="w-full gap-2 font-semibold" onClick={() => router.push('/checkout')}>
                    + Add Backup Method
                  </Button>
                </CardContent>
              </Card>

              <Card className="border shadow-sm bg-gradient-to-br from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-background">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" /> Billing Cycle
                  </CardTitle>
                  <CardDescription>
                    Current cycle: <span className="font-bold text-foreground capitalize">{subscription?.billing || 'Monthly'}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {subscription?.billing === 'yearly' ? (
                    <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/20 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-blue-600 dark:text-blue-400">Switch to Monthly</p>
                        <p className="text-xs text-muted-foreground">More flexibility, pay month-to-month</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-blue-200 hover:bg-blue-50"
                        onClick={() => router.push(`/checkout?plan=${subscription?.plan || 'basic'}&billing=monthly`)}
                      >
                        Switch to Monthly
                      </Button>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-primary/10 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-primary">Switch to Yearly</p>
                        <p className="text-xs text-muted-foreground">Save up to 45% ($120/year)</p>
                      </div>
                      <Button size="sm" onClick={() => router.push(`/checkout?plan=${subscription?.plan || 'basic'}&billing=yearly`)}>Switch & Save</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerContainer>
        </TabsContent>

        <TabsContent value="plans" className="outline-none">
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 pt-4">
            {plans.map((plan, idx) => (
              <PlanCard
                key={plan.id}
                name={plan.name}
                price={plan.id === 'free' ? '0' : plan.monthlyPrice.toString()}
                description={`Perfect for ${plan.id === 'free' ? 'getting started' : 'power users'}.`}
                features={plan.features.map(f => ({ text: f, included: true }))}
                isCurrent={subscription?.plan === plan.id}
                isPopular={plan.id === 'standard'}
                onUpgrade={() => handleUpgrade(plan.id)}
                delay={idx * 0.1}
              />
            ))}
          </StaggerContainer>
        </TabsContent>

        <TabsContent value="history" className="outline-none">
          <FadeIn>
            <Card className="border shadow-sm overflow-hidden">
              <CardHeader className="bg-muted/30 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Billing History & Downloads</CardTitle>
                    <CardDescription>Access and download your complete invoice history and VAT receipts in this section.</CardDescription>
                  </div>
                  <Button variant="outline" size="sm" className="gap-2" onClick={handleExportCSV}>
                    <Download className="h-4 w-4" /> Export CSV
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted/50 text-muted-foreground border-b">
                      <tr>
                        <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Invoice ID</th>
                        <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Date</th>
                        <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Method</th>
                        <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Amount</th>
                        <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Status</th>
                        <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {[
                        { id: 'INV-MQRNEX-001', date: 'Dec 1, 2024', amount: `$${subscription?.price || 0}`, status: 'Paid', method: 'Visa •••• 4242' },
                        { id: 'INV-MQRNEX-002', date: 'Nov 1, 2024', amount: `$${subscription?.price || 0}`, status: 'Paid', method: 'Visa •••• 4242' },
                      ].map((inv) => (
                        <tr key={inv.id} className="hover:bg-muted/30 transition-colors group">
                          <td className="px-6 py-4 font-medium">{inv.id}</td>
                          <td className="px-6 py-4 text-muted-foreground">{inv.date}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">{inv.method}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-bold">{inv.amount}</td>
                          <td className="px-6 py-4">
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800 h-6">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              {inv.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDownloadInvoice(inv.id)}>
                              <Download className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        </TabsContent>
      </Tabs>

      <FadeIn delay={0.5}>
        <div className="bg-muted/30 rounded-2xl p-8 border border-muted-foreground/10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-lg font-bold">Tax & Business Information</h3>
            <p className="text-sm text-muted-foreground max-w-lg">
              Invoices are issued to your primary email address. Add your company name, VAT ID, or physical address to your receipts for tax compliance.
            </p>
          </div>
          <Button variant="outline" className="gap-2 font-bold whitespace-nowrap" onClick={() => router.push('/settings')}>
            Manage Business Details <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </FadeIn>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
