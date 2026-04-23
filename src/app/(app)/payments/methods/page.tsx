'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import paymentMethodsService, { PaymentMethod } from '@/services/paymentMethodsService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, CreditCard, Trash2, Star, StarOff } from 'lucide-react';

export default function PaymentMethodsPage() {
  const { user } = useUser();
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    type: 'credit_card' as 'credit_card' | 'debit_card' | 'bank_account' | 'paypal',
    provider: 'stripe' as 'stripe' | 'paypal' | 'bank',
    last4: '',
    brand: '',
    expiryMonth: '',
    expiryYear: '',
    bankName: '',
    accountHolderName: '',
    isDefault: false,
  });

  useEffect(() => {
    if (user) {
      loadMethods();
    }
  }, [user]);

  const loadMethods = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const paymentMethods = await paymentMethodsService.getPaymentMethods(user.uid);
      setMethods(paymentMethods);
    } catch (error) {
      console.error('Error loading payment methods:', error);
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMethod = async () => {
    if (!user) return;
    
    if (!formData.accountHolderName) {
      toast.error('Account holder name is required');
      return;
    }

    if (formData.type === 'credit_card' || formData.type === 'debit_card') {
      if (!formData.last4 || !formData.brand) {
        toast.error('Card details are required');
        return;
      }
    }

    try {
      const result = await paymentMethodsService.addPaymentMethod(user.uid, {
        type: formData.type,
        provider: formData.provider,
        last4: formData.last4 || undefined,
        brand: formData.brand || undefined,
        expiryMonth: formData.expiryMonth ? parseInt(formData.expiryMonth) : undefined,
        expiryYear: formData.expiryYear ? parseInt(formData.expiryYear) : undefined,
        bankName: formData.bankName || undefined,
        accountHolderName: formData.accountHolderName,
        isDefault: formData.isDefault,
        isActive: true,
      });

      if (result.success) {
        toast.success('Payment method added successfully');
        setShowAddForm(false);
        setFormData({
          type: 'credit_card',
          provider: 'stripe',
          last4: '',
          brand: '',
          expiryMonth: '',
          expiryYear: '',
          bankName: '',
          accountHolderName: '',
          isDefault: false,
        });
        loadMethods();
      } else {
        toast.error(result.error || 'Failed to add payment method');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to add payment method');
    }
  };

  const handleSetDefault = async (methodId: string) => {
    if (!user) return;
    try {
      const result = await paymentMethodsService.setDefaultMethod(user.uid, methodId);
      if (result.success) {
        toast.success('Default payment method updated');
        loadMethods();
      } else {
        toast.error(result.error || 'Failed to update default method');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update default method');
    }
  };

  const handleDelete = async (methodId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to remove this payment method?')) return;

    try {
      const result = await paymentMethodsService.deletePaymentMethod(user.uid, methodId);
      if (result.success) {
        toast.success('Payment method removed');
        loadMethods();
      } else {
        toast.error(result.error || 'Failed to remove payment method');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove payment method');
    }
  };

  const getMethodIcon = (type: string) => {
    switch (type) {
      case 'credit_card':
      case 'debit_card':
        return <CreditCard className="h-5 w-5" />;
      case 'paypal':
        return <span className="text-blue-600 font-bold">PP</span>;
      case 'bank_account':
        return <span className="text-green-600 font-bold">B</span>;
      default:
        return <CreditCard className="h-5 w-5" />;
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Payment Methods</h1>
            <p className="text-gray-600 mt-1">Manage your payment methods</p>
          </div>
          <Button onClick={() => setShowAddForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Payment Method
          </Button>
        </div>

        {showAddForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Add Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Payment Method Type</Label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-3 py-2 border rounded-lg mt-1"
                >
                  <option value="credit_card">Credit Card</option>
                  <option value="debit_card">Debit Card</option>
                  <option value="bank_account">Bank Account</option>
                  <option value="paypal">PayPal</option>
                </select>
              </div>

              <div>
                <Label>Account Holder Name</Label>
                <Input
                  value={formData.accountHolderName}
                  onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
                  placeholder="John Doe"
                />
              </div>

              {(formData.type === 'credit_card' || formData.type === 'debit_card') && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Last 4 Digits</Label>
                      <Input
                        value={formData.last4}
                        onChange={(e) => setFormData({ ...formData, last4: e.target.value })}
                        placeholder="1234"
                        maxLength={4}
                      />
                    </div>
                    <div>
                      <Label>Brand</Label>
                      <select
                        value={formData.brand}
                        onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg mt-1"
                      >
                        <option value="">Select brand</option>
                        <option value="visa">Visa</option>
                        <option value="mastercard">Mastercard</option>
                        <option value="amex">American Express</option>
                        <option value="discover">Discover</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Expiry Month</Label>
                      <Input
                        type="number"
                        min="1"
                        max="12"
                        value={formData.expiryMonth}
                        onChange={(e) => setFormData({ ...formData, expiryMonth: e.target.value })}
                        placeholder="12"
                      />
                    </div>
                    <div>
                      <Label>Expiry Year</Label>
                      <Input
                        type="number"
                        min={new Date().getFullYear()}
                        value={formData.expiryYear}
                        onChange={(e) => setFormData({ ...formData, expiryYear: e.target.value })}
                        placeholder="2025"
                      />
                    </div>
                  </div>
                </>
              )}

              {formData.type === 'bank_account' && (
                <div>
                  <Label>Bank Name</Label>
                  <Input
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    placeholder="Bank of America"
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="isDefault">Set as default payment method</Label>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleAddMethod}>Add Method</Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {methods.map((method) => (
            <Card key={method.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {getMethodIcon(method.type)}
                    <div>
                      <p className="font-semibold capitalize">{method.type.replace('_', ' ')}</p>
                      {method.last4 && (
                        <p className="text-sm text-gray-500">**** **** **** {method.last4}</p>
                      )}
                      {method.brand && (
                        <p className="text-sm text-gray-500 capitalize">{method.brand}</p>
                      )}
                      {method.bankName && (
                        <p className="text-sm text-gray-500">{method.bankName}</p>
                      )}
                      <p className="text-sm text-gray-500">{method.accountHolderName}</p>
                    </div>
                    {method.isDefault && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                        Default
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {!method.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetDefault(method.id!)}
                      >
                        <Star className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(method.id!)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {methods.length === 0 && !loading && (
            <Card>
              <CardContent className="pt-6 text-center text-gray-500">
                <p>No payment methods added yet</p>
                <Button onClick={() => setShowAddForm(true)} className="mt-4" variant="outline">
                  Add Your First Payment Method
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

