'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, query, where, orderBy, limit, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { CreditCard, TestTube, RefreshCw, DollarSign, Globe, XCircle, CheckCircle, AlertCircle, Plus, Trash2, Save, Search } from 'lucide-react';

interface Payment {
  id: string;
  userId: string;
  userEmail?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  provider: 'stripe' | 'paypal';
  paymentIntentId?: string;
  transactionId?: string;
  timestamp: any;
  refunded?: boolean;
  refundAmount?: number;
}

interface Subscription {
  id: string;
  userId: string;
  userEmail?: string;
  planId: string;
  planName: string;
  status: 'active' | 'cancelled' | 'expired' | 'trial';
  price: number;
  currency: string;
  createdAt: any;
  expiresAt?: any;
}

export default function PaymentControlsPage() {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState('test');
  const [loading, setLoading] = useState(true);
  
  const [testPayment, setTestPayment] = useState({
    amount: 10.00,
    currency: 'USD',
    description: 'Test Payment',
  });

  const [refundData, setRefundData] = useState({
    paymentId: '',
    amount: 0,
    reason: '',
  });

  const [subscriptionAction, setSubscriptionAction] = useState({
    subscriptionId: '',
    action: 'cancel' as 'cancel' | 'upgrade' | 'downgrade',
    newPlanId: '',
  });

  const [pricing, setPricing] = useState({
    basePrice: 0,
    currency: 'USD',
    countryPricing: [] as Array<{ country: string; price: number; currency: string }>,
  });

  const [paymentProviders, setPaymentProviders] = useState({
    stripe: { enabled: true, sandboxMode: true },
    paypal: { enabled: true, sandboxMode: true },
  });

  const [payments, setPayments] = useState<Payment[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [failedPayments, setFailedPayments] = useState<Payment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadPayments();
    loadSubscriptions();
    loadSettings();
  }, []);

  const loadPayments = async () => {
    try {
      const paymentsRef = collection(db, 'payments');
      const q = query(paymentsRef, orderBy('timestamp', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      
      const paymentsData: Payment[] = [];
      snapshot.forEach((doc) => {
        paymentsData.push({
          id: doc.id,
          ...doc.data(),
        } as Payment);
      });
      
      setPayments(paymentsData);
      setFailedPayments(paymentsData.filter(p => p.status === 'failed'));
    } catch (error: any) {
      console.error('Error loading payments:', error);
      toast.error('Failed to load payments');
    }
  };

  const loadSubscriptions = async () => {
    try {
      const subscriptionsRef = collection(db, 'subscriptions');
      const q = query(subscriptionsRef, orderBy('createdAt', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      
      const subscriptionsData: Subscription[] = [];
      snapshot.forEach((doc) => {
        subscriptionsData.push({
          id: doc.id,
          ...doc.data(),
        } as Subscription);
      });
      
      setSubscriptions(subscriptionsData);
    } catch (error: any) {
      console.error('Error loading subscriptions:', error);
      toast.error('Failed to load subscriptions');
    }
  };

  const loadSettings = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'paymentControls');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        if (data.pricing) setPricing(data.pricing);
        if (data.paymentProviders) setPaymentProviders(data.paymentProviders);
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const testPaymentSystem = async () => {
    try {
      toast.info('Processing test payment...');
      const response = await fetch('/api/admin/test-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testPayment),
      });

      if (response.ok) {
        toast.success('Test payment successful!');
      } else {
        toast.error('Test payment failed');
      }
    } catch (error: any) {
      toast.error('Failed to process test payment');
    }
  };

  const processRefund = async () => {
    if (!refundData.paymentId || !refundData.amount) {
      toast.error('Please enter payment ID and refund amount');
      return;
    }

    try {
      toast.info('Processing refund...');
      const response = await fetch('/api/admin/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refundData),
      });

      if (response.ok) {
        toast.success('Refund processed successfully');
        setRefundData({ paymentId: '', amount: 0, reason: '' });
        loadPayments();
      } else {
        toast.error('Failed to process refund');
      }
    } catch (error: any) {
      toast.error('Failed to process refund');
    }
  };

  const handleSubscriptionAction = async () => {
    if (!subscriptionAction.subscriptionId) {
      toast.error('Please select a subscription');
      return;
    }

    try {
      toast.info(`Processing ${subscriptionAction.action}...`);
      const response = await fetch('/api/admin/subscription-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscriptionAction),
      });

      if (response.ok) {
        toast.success(`Subscription ${subscriptionAction.action} successful`);
        setSubscriptionAction({ subscriptionId: '', action: 'cancel', newPlanId: '' });
        loadSubscriptions();
      } else {
        toast.error(`Failed to ${subscriptionAction.action} subscription`);
      }
    } catch (error: any) {
      toast.error(`Failed to ${subscriptionAction.action} subscription`);
    }
  };

  const savePricing = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'paymentControls');
      await updateDoc(settingsRef, {
        pricing,
        updatedAt: new Date().toISOString(),
      });
      toast.success('Pricing saved successfully');
    } catch (error: any) {
      toast.error('Failed to save pricing');
    }
  };

  const saveProviders = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'paymentControls');
      await updateDoc(settingsRef, {
        paymentProviders,
        updatedAt: new Date().toISOString(),
      });
      toast.success('Payment providers saved successfully');
    } catch (error: any) {
      toast.error('Failed to save payment providers');
    }
  };

  const addCountryPricing = () => {
    setPricing(prev => ({
      ...prev,
      countryPricing: [...prev.countryPricing, { country: '', price: 0, currency: 'USD' }],
    }));
  };

  const removeCountryPricing = (index: number) => {
    setPricing(prev => ({
      ...prev,
      countryPricing: prev.countryPricing.filter((_, i) => i !== index),
    }));
  };

  const updateCountryPricing = (index: number, field: string, value: any) => {
    setPricing(prev => ({
      ...prev,
      countryPricing: prev.countryPricing.map((cp, i) =>
        i === index ? { ...cp, [field]: value } : cp
      ),
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'succeeded':
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'failed':
      case 'cancelled':
      case 'expired':
        return 'bg-red-100 text-red-800';
      case 'pending':
      case 'trial':
        return 'bg-yellow-100 text-yellow-800';
      case 'refunded':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredPayments = payments.filter(p =>
    !searchTerm ||
    p.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.paymentIntentId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSubscriptions = subscriptions.filter(s =>
    !searchTerm ||
    s.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.planName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tabs = [
    { id: 'test', label: 'Test Payment', icon: TestTube },
    { id: 'refund', label: 'Refunds', icon: RefreshCw },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
    { id: 'pricing', label: 'Pricing', icon: DollarSign },
    { id: 'providers', label: 'Payment Providers', icon: CreditCard },
    { id: 'failed', label: 'Failed Payments', icon: XCircle },
    { id: 'all', label: 'All Payments', icon: CheckCircle },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <CreditCard className="h-10 w-10 text-green-600" />
            Payment & Subscription Controls
          </h1>
          <p className="text-gray-600 mt-2">Manage payments, subscriptions, and pricing</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-green-600 text-green-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Test Payment Tab */}
        {activeTab === 'test' && (
          <Card>
            <CardHeader>
              <CardTitle>Test Payment System</CardTitle>
              <CardDescription>Test payment processing in sandbox mode</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    value={testPayment.amount}
                    onChange={(e) => setTestPayment({ ...testPayment, amount: parseFloat(e.target.value) || 0 })}
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <Label>Currency</Label>
                  <select
                    value={testPayment.currency}
                    onChange={(e) => setTestPayment({ ...testPayment, currency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="PKR">PKR</option>
                  </select>
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={testPayment.description}
                  onChange={(e) => setTestPayment({ ...testPayment, description: e.target.value })}
                />
              </div>
              <Button onClick={testPaymentSystem}>
                <TestTube className="h-4 w-4 mr-2" />
                Process Test Payment
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Refunds Tab */}
        {activeTab === 'refund' && (
          <Card>
            <CardHeader>
              <CardTitle>Process Refund</CardTitle>
              <CardDescription>Refund payments to users</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Payment ID *</Label>
                <Input
                  value={refundData.paymentId}
                  onChange={(e) => setRefundData({ ...refundData, paymentId: e.target.value })}
                  placeholder="Payment ID or Transaction ID"
                />
              </div>
              <div>
                <Label>Refund Amount *</Label>
                <Input
                  type="number"
                  value={refundData.amount}
                  onChange={(e) => setRefundData({ ...refundData, amount: parseFloat(e.target.value) || 0 })}
                  min="0"
                  step="0.01"
                />
              </div>
              <div>
                <Label>Reason (optional)</Label>
                <Textarea
                  value={refundData.reason}
                  onChange={(e) => setRefundData({ ...refundData, reason: e.target.value })}
                  rows={3}
                  placeholder="Reason for refund..."
                />
              </div>
              <Button onClick={processRefund}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Process Refund
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Subscriptions Tab */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Subscription Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Subscription ID *</Label>
                  <Input
                    value={subscriptionAction.subscriptionId}
                    onChange={(e) => setSubscriptionAction({ ...subscriptionAction, subscriptionId: e.target.value })}
                    placeholder="Subscription ID"
                  />
                </div>
                <div>
                  <Label>Action</Label>
                  <select
                    value={subscriptionAction.action}
                    onChange={(e) => setSubscriptionAction({ ...subscriptionAction, action: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="cancel">Force Cancel</option>
                    <option value="upgrade">Upgrade</option>
                    <option value="downgrade">Downgrade</option>
                  </select>
                </div>
                {(subscriptionAction.action === 'upgrade' || subscriptionAction.action === 'downgrade') && (
                  <div>
                    <Label>New Plan ID</Label>
                    <Input
                      value={subscriptionAction.newPlanId}
                      onChange={(e) => setSubscriptionAction({ ...subscriptionAction, newPlanId: e.target.value })}
                      placeholder="Plan ID"
                    />
                  </div>
                )}
                <Button onClick={handleSubscriptionAction}>
                  Execute Action
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>All Subscriptions ({subscriptions.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <Input
                    placeholder="Search subscriptions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-md"
                  />
                </div>
                <div className="space-y-2">
                  {filteredSubscriptions.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{sub.planName}</p>
                        <p className="text-sm text-gray-500">{sub.userEmail || sub.userId}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${getStatusColor(sub.status)}`}>
                          {sub.status}
                        </span>
                        <span className="font-semibold">${sub.price}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Pricing Tab */}
        {activeTab === 'pricing' && (
          <Card>
            <CardHeader>
              <CardTitle>Pricing Configuration</CardTitle>
              <CardDescription>Set base pricing and country-specific pricing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Base Price</Label>
                  <Input
                    type="number"
                    value={pricing.basePrice}
                    onChange={(e) => setPricing({ ...pricing, basePrice: parseFloat(e.target.value) || 0 })}
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <Label>Base Currency</Label>
                  <select
                    value={pricing.currency}
                    onChange={(e) => setPricing({ ...pricing, currency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="PKR">PKR</option>
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Country-Specific Pricing</Label>
                  <Button variant="outline" size="sm" onClick={addCountryPricing}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Country
                  </Button>
                </div>
                <div className="space-y-2">
                  {pricing.countryPricing.map((cp, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        placeholder="Country code (e.g., US)"
                        value={cp.country}
                        onChange={(e) => updateCountryPricing(index, 'country', e.target.value)}
                        className="w-32"
                      />
                      <Input
                        type="number"
                        placeholder="Price"
                        value={cp.price}
                        onChange={(e) => updateCountryPricing(index, 'price', parseFloat(e.target.value) || 0)}
                        className="flex-1"
                        min="0"
                        step="0.01"
                      />
                      <select
                        value={cp.currency}
                        onChange={(e) => updateCountryPricing(index, 'currency', e.target.value)}
                        className="px-3 py-2 border rounded-md"
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                        <option value="PKR">PKR</option>
                      </select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeCountryPricing(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
              <Button onClick={savePricing}>
                <Save className="h-4 w-4 mr-2" />
                Save Pricing
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Payment Providers Tab */}
        {activeTab === 'providers' && (
          <Card>
            <CardHeader>
              <CardTitle>Payment Providers</CardTitle>
              <CardDescription>Enable/disable payment providers and configure sandbox mode</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h3 className="font-semibold">Stripe</h3>
                    <p className="text-sm text-gray-500">Credit card payments via Stripe</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Label className="text-sm">Sandbox Mode</Label>
                      <Switch
                        checked={paymentProviders.stripe.sandboxMode}
                        onCheckedChange={(checked) => setPaymentProviders({
                          ...paymentProviders,
                          stripe: { ...paymentProviders.stripe, sandboxMode: checked },
                        })}
                      />
                    </div>
                    <Switch
                      checked={paymentProviders.stripe.enabled}
                      onCheckedChange={(checked) => setPaymentProviders({
                        ...paymentProviders,
                        stripe: { ...paymentProviders.stripe, enabled: checked },
                      })}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h3 className="font-semibold">PayPal</h3>
                    <p className="text-sm text-gray-500">PayPal payments</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Label className="text-sm">Sandbox Mode</Label>
                      <Switch
                        checked={paymentProviders.paypal.sandboxMode}
                        onCheckedChange={(checked) => setPaymentProviders({
                          ...paymentProviders,
                          paypal: { ...paymentProviders.paypal, sandboxMode: checked },
                        })}
                      />
                    </div>
                    <Switch
                      checked={paymentProviders.paypal.enabled}
                      onCheckedChange={(checked) => setPaymentProviders({
                        ...paymentProviders,
                        paypal: { ...paymentProviders.paypal, enabled: checked },
                      })}
                    />
                  </div>
                </div>
              </div>
              <Button onClick={saveProviders}>
                <Save className="h-4 w-4 mr-2" />
                Save Providers
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Failed Payments Tab */}
        {activeTab === 'failed' && (
          <Card>
            <CardHeader>
              <CardTitle>Failed Payments ({failedPayments.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {failedPayments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No failed payments found</div>
              ) : (
                <div className="space-y-2">
                  {failedPayments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{payment.userEmail || payment.userId}</p>
                        <p className="text-sm text-gray-500">{payment.paymentIntentId || payment.transactionId}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${getStatusColor(payment.status)}`}>
                          {payment.status}
                        </span>
                        <span className="font-semibold">${payment.amount} {payment.currency}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* All Payments Tab */}
        {activeTab === 'all' && (
          <Card>
            <CardHeader>
              <CardTitle>All Payments ({payments.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <Input
                  placeholder="Search payments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-md"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">User</th>
                      <th className="text-left p-2">Amount</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Provider</th>
                      <th className="text-left p-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((payment) => (
                      <tr key={payment.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">{payment.userEmail || payment.userId}</td>
                        <td className="p-2 font-semibold">${payment.amount} {payment.currency}</td>
                        <td className="p-2">
                          <span className={`px-2 py-1 rounded text-xs ${getStatusColor(payment.status)}`}>
                            {payment.status}
                          </span>
                        </td>
                        <td className="p-2 text-sm">{payment.provider}</td>
                        <td className="p-2 text-sm text-gray-600">
                          {payment.timestamp?.toDate?.()?.toLocaleString() || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

