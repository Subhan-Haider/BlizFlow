'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Plus, Edit, Trash2, CreditCard, Wallet, Building2, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import type { PaymentMethod, PaymentMethodType } from '@/services/paymentMethodService';

export default function PaymentMethodsPage() {
  const { user } = useUser();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);

  // Form state
  const [type, setType] = useState<PaymentMethodType>('cash');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [instructions, setInstructions] = useState('');
  const [accountDetails, setAccountDetails] = useState('');

  useEffect(() => {
    const getOwnerId = async () => {
      if (!user) return;
      try {
        const roleService = (await import('@/services/roleService')).default;
        const userRole = await roleService.getUserRole(user.uid);
        const id = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
        setOwnerId(id);
      } catch (error) {
        console.error('Error loading role service:', error);
        setOwnerId(user.uid);
      }
    };
    getOwnerId();
  }, [user]);

  useEffect(() => {
    if (ownerId) {
      loadPaymentMethods();
    }
  }, [ownerId]);

  const loadPaymentMethods = async () => {
    if (!ownerId) return;
    setLoading(true);
    try {
      const paymentMethodService = (await import('@/services/paymentMethodService')).default;
      const methods = await paymentMethodService.getAllPaymentMethods(ownerId);
      setPaymentMethods(methods);
      
      // If no methods exist, create default ones
      if (methods.length === 0) {
        const defaults = paymentMethodService.getDefaultPaymentMethods();
        for (const defaultMethod of defaults) {
          await paymentMethodService.createPaymentMethod(ownerId, defaultMethod);
        }
        const updated = await paymentMethodService.getAllPaymentMethods(ownerId);
        setPaymentMethods(updated);
      }
    } catch (error) {
      console.error('Error loading payment methods:', error);
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!ownerId || !name) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const paymentMethodService = (await import('@/services/paymentMethodService')).default;
      if (editingMethod) {
        await paymentMethodService.updatePaymentMethod(ownerId, editingMethod.id!, {
          type,
          name,
          description,
          enabled,
          instructions,
          accountDetails,
        });
        toast.success('Payment method updated');
      } else {
        await paymentMethodService.createPaymentMethod(ownerId, {
          type,
          name,
          description,
          enabled,
          instructions,
          accountDetails,
        });
        toast.success('Payment method created');
      }
      
      setIsDialogOpen(false);
      resetForm();
      loadPaymentMethods();
    } catch (error: any) {
      console.error('Error saving payment method:', error);
      toast.error(error.message || 'Failed to save payment method');
    }
  };

  const handleEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    setType(method.type);
    setName(method.name);
    setDescription(method.description || '');
    setEnabled(method.enabled);
    setInstructions(method.instructions || '');
    setAccountDetails(method.accountDetails || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (methodId: string) => {
    if (!ownerId) return;
    if (!confirm('Are you sure you want to delete this payment method?')) return;

    try {
      const paymentMethodService = (await import('@/services/paymentMethodService')).default;
      await paymentMethodService.deletePaymentMethod(ownerId, methodId);
      toast.success('Payment method deleted');
      loadPaymentMethods();
    } catch (error: any) {
      console.error('Error deleting payment method:', error);
      toast.error('Failed to delete payment method');
    }
  };

  const resetForm = () => {
    setEditingMethod(null);
    setType('cash');
    setName('');
    setDescription('');
    setEnabled(true);
    setInstructions('');
    setAccountDetails('');
  };

  const getMethodIcon = (type: PaymentMethodType) => {
    switch (type) {
      case 'cash':
        return <DollarSign className="h-5 w-5" />;
      case 'card':
        return <CreditCard className="h-5 w-5" />;
      case 'bank_transfer':
        return <Building2 className="h-5 w-5" />;
      case 'paypal':
      case 'stripe':
        return <Wallet className="h-5 w-5" />;
      default:
        return <CreditCard className="h-5 w-5" />;
    }
  };

  if (!user || !ownerId) {
    return null;
  }

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Payment Methods</h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            Configure payment methods for your customers
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Payment Method
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
            <div className="p-6 pb-2 border-b">
              <DialogHeader>
                <DialogTitle>{editingMethod ? 'Edit' : 'Add'} Payment Method</DialogTitle>
                <DialogDescription>
                  Configure how customers can pay for their orders
                </DialogDescription>
              </DialogHeader>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
              <div className="space-y-2">
                <Label htmlFor="type">Payment Type</Label>
                <Select value={type} onValueChange={(value: PaymentMethodType) => setType(value)}>
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Credit/Debit Card</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="paypal">PayPal</SelectItem>
                    <SelectItem value="stripe">Stripe</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Cash on Delivery"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description for customers"
                />
              </div>

              {(type === 'cash' || type === 'other') && (
                <div className="space-y-2">
                  <Label htmlFor="instructions">Instructions</Label>
                  <Textarea
                    id="instructions"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Instructions for customers (e.g., 'Please prepare exact change')"
                    rows={3}
                  />
                </div>
              )}

              {type === 'bank_transfer' && (
                <div className="space-y-2">
                  <Label htmlFor="accountDetails">Account Details</Label>
                  <Textarea
                    id="accountDetails"
                    value={accountDetails}
                    onChange={(e) => setAccountDetails(e.target.value)}
                    placeholder="Bank name, account number, routing number, etc."
                    rows={4}
                  />
                </div>
              )}

              {(type === 'paypal' || type === 'stripe') && (
                <div className="space-y-2">
                  <Label htmlFor="accountDetails">Configuration</Label>
                  <Textarea
                    id="accountDetails"
                    value={accountDetails}
                    onChange={(e) => setAccountDetails(e.target.value)}
                    placeholder="Payment gateway configuration details"
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground">
                    Note: API keys should be configured in API Settings for security
                  </p>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-2">
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
                <Label htmlFor="enabled" className="font-semibold cursor-pointer">Enabled</Label>
              </div>
            </div>
            
            <div className="p-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3 border-t bg-muted/20 mt-auto">
              <Button 
                variant="outline" 
                onClick={() => setIsDialogOpen(false)}
                className="flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSave} 
                className="flex-1 sm:flex-none min-w-[150px] shadow-lg shadow-primary/20"
              >
                {editingMethod ? 'Save Changes' : 'Create Payment Method'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Loading payment methods...</p>
          </CardContent>
        </Card>
      ) : paymentMethods.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CreditCard className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No payment methods configured</p>
            <Button onClick={() => setIsDialogOpen(true)} className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Add Payment Method
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {paymentMethods.map((method) => (
            <Card key={method.id} className={!method.enabled ? 'opacity-60' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getMethodIcon(method.type)}
                    <CardTitle className="text-lg">{method.name}</CardTitle>
                  </div>
                  {!method.enabled && (
                    <span className="text-xs text-muted-foreground">Disabled</span>
                  )}
                </div>
                {method.description && (
                  <CardDescription>{method.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {method.instructions && (
                  <p className="text-sm text-muted-foreground">{method.instructions}</p>
                )}
                {method.accountDetails && (
                  <p className="text-sm text-muted-foreground font-mono bg-muted p-2 rounded">
                    {method.accountDetails}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(method)}
                    className="flex-1"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => method.id && handleDelete(method.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

