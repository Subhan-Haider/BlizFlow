'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import couponService, { Coupon } from '@/services/couponService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Ticket, Plus, Mail, Search, Copy, Check, Scan, Calendar, Percent, DollarSign, Tag, QrCode, Settings } from 'lucide-react';
import BarcodeScanner from '@/components/pos/BarcodeScanner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { QRCodeSVG } from 'qrcode.react';
import DigitalRewardCard from '@/components/pos/DigitalRewardCard';
import Link from 'next/link';

export default function CouponsTab() {
  const { user } = useUser();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [sendEmailDialog, setSendEmailDialog] = useState<{ open: boolean; coupon: Coupon | null }>({ open: false, coupon: null });
  const [emailInput, setEmailInput] = useState('');
  const [viewCardDialog, setViewCardDialog] = useState<{ open: boolean; coupon: Coupon | null }>({ open: false, coupon: null });

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: '',
    minPurchase: '',
    maxDiscount: '',
    validFrom: '',
    validUntil: '',
    usageLimit: '',
    applicableTo: 'all' as 'all' | 'category' | 'product',
  });

  useEffect(() => {
    if (user) {
      loadCoupons();
    }
  }, [user]);

  const loadCoupons = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const couponsList = await couponService.getCoupons(user.uid);
      setCoupons(couponsList);
    } catch (error) {
      console.error('Error loading coupons:', error);
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!user || !formData.discountValue) {
      toast.error('Please fill in required fields');
      return;
    }

    setLoading(true);
    try {
      const couponData: any = {
        userId: user.uid,
        name: formData.name || (formData.code || 'Coupon'),
        discountType: formData.discountType,
        discountValue: parseFloat(formData.discountValue),
        validFrom: new Date(formData.validFrom || Date.now()),
        validUntil: new Date(formData.validUntil || Date.now() + 30 * 24 * 60 * 60 * 1000),
        applicableTo: formData.applicableTo,
      };

      // Only include optional fields if they have values
      if (formData.code && formData.code.trim()) {
        couponData.code = formData.code.trim();
      }
      if (formData.description && formData.description.trim()) {
        couponData.description = formData.description.trim();
      }
      if (formData.minPurchase) {
        couponData.minPurchase = parseFloat(formData.minPurchase);
      }
      if (formData.maxDiscount) {
        couponData.maxDiscount = parseFloat(formData.maxDiscount);
      }
      if (formData.usageLimit) {
        couponData.usageLimit = parseInt(formData.usageLimit);
      }

      const result = await couponService.createCoupon(user.uid, couponData);

      if (result.success && result.id) {
        toast.success('Coupon created successfully!');
        setShowCreateDialog(false);
        setFormData({
          code: '',
          name: '',
          description: '',
          discountType: 'percentage',
          discountValue: '',
          minPurchase: '',
          maxDiscount: '',
          validFrom: '',
          validUntil: '',
          usageLimit: '',
          applicableTo: 'all',
        });
        loadCoupons();
      } else {
        toast.error(result.error || 'Failed to create coupon');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create coupon');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (code: string, couponId: string) => {
    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        setCopiedCode(couponId);
        toast.success('Copied to clipboard!');
        setTimeout(() => setCopiedCode(null), 2000);
      } else {
        // Fallback for older browsers or non-HTTPS contexts
        const textArea = document.createElement('textarea');
        textArea.value = code;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          const successful = document.execCommand('copy');
          if (successful) {
            setCopiedCode(couponId);
            toast.success('Copied to clipboard!');
            setTimeout(() => setCopiedCode(null), 2000);
          } else {
            toast.error('Failed to copy to clipboard');
          }
        } catch (err) {
          toast.error('Failed to copy to clipboard');
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (error: any) {
      console.error('Error copying to clipboard:', error);
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleSendEmail = async (coupon: Coupon) => {
    if (!emailInput) {
      toast.error('Please enter email address');
      return;
    }

    try {
      const result = await couponService.sendCouponEmail(user!.uid, coupon.id!, emailInput);
      if (result.success) {
        toast.success('Coupon sent via email!');
        setSendEmailDialog({ open: false, coupon: null });
        setEmailInput('');
      } else {
        toast.error(result.error || 'Failed to send email');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to send email');
    }
  };

  const handleBarcodeScan = async (barcode: string) => {
    if (!user || !barcode.trim()) return;

    // Try to find coupon by code
    const coupon = coupons.find(c => c.code === barcode.toUpperCase());
    if (coupon) {
      setSearchQuery(coupon.code);
      toast.success(`Found coupon: ${coupon.code}`);
      setBarcodeInput('');
      return;
    }

    // Try to get coupon from service
    try {
      const foundCoupon = await couponService.getCouponByCode(user.uid, barcode);
      if (foundCoupon) {
        setSearchQuery(foundCoupon.code);
        toast.success(`Found coupon: ${foundCoupon.code}`);
        setBarcodeInput('');
        loadCoupons(); // Reload to show the coupon
        return;
      }
    } catch (error) {
      console.error('Error fetching coupon:', error);
    }

    toast.error('Coupon not found');
    setBarcodeInput('');
  };

  const filteredCoupons = coupons.filter(coupon =>
    coupon.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    coupon.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500">
                <Ticket className="h-5 w-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">Coupons & Discounts</CardTitle>
                <CardDescription>Create and manage discount coupons</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/pos/settings/gift-cards-coupons">
                <Button variant="outline" size="sm" className="h-8 px-2">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Coupon
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Coupon</DialogTitle>
                  <DialogDescription>Create a new discount coupon</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold">Coupon Code (Optional - Auto-generated if empty)</Label>
                    <Input
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="PROMO-123"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Summer Sale"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Description</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Coupon description"
                      rows={2}
                      className="mt-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold">Discount Type *</Label>
                      <Select
                        value={formData.discountType}
                        onValueChange={(value: 'percentage' | 'fixed') => setFormData({ ...formData, discountType: value })}
                      >
                        <SelectTrigger className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage</SelectItem>
                          <SelectItem value="fixed">Fixed Amount</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm font-semibold">Discount Value *</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.discountValue}
                        onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                        placeholder={formData.discountType === 'percentage' ? '10' : '5.00'}
                        className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                      />
                    </div>
                  </div>
                  {formData.discountType === 'percentage' && (
                    <div>
                      <Label className="text-sm font-semibold">Max Discount (Optional)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.maxDiscount}
                        onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                        placeholder="50.00"
                        className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                      />
                    </div>
                  )}
                  <div>
                    <Label className="text-sm font-semibold">Minimum Purchase (Optional)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.minPurchase}
                      onChange={(e) => setFormData({ ...formData, minPurchase: e.target.value })}
                      placeholder="0.00"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold">Valid From *</Label>
                      <Input
                        type="date"
                        value={formData.validFrom}
                        onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                        required
                        className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                      />
                    </div>
                    <div>
                      <Label className="text-sm font-semibold">Valid Until *</Label>
                      <Input
                        type="date"
                        value={formData.validUntil}
                        onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                        required
                        className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Usage Limit (Optional)</Label>
                    <Input
                      type="number"
                      value={formData.usageLimit}
                      onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                      placeholder="Unlimited"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Applicable To</Label>
                    <Select
                      value={formData.applicableTo}
                      onValueChange={(value: 'all' | 'category' | 'product') => setFormData({ ...formData, applicableTo: value })}
                    >
                      <SelectTrigger className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Products</SelectItem>
                        <SelectItem value="category">Specific Categories</SelectItem>
                        <SelectItem value="product">Specific Products</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreate} disabled={loading} className="w-full sm:w-auto min-h-[48px] sm:min-h-[48px] md:min-h-[52px] bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-sm sm:text-base">
                    {loading ? 'Creating...' : 'Create Coupon'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="mb-6 space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 h-4 w-4 text-muted-foreground pointer-events-none md:hidden" />
              <Input
                placeholder="Search coupons..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background pr-4 pl-10 md:pl-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Scan coupon barcode..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleBarcodeScan(barcodeInput);
                  }
                }}
                className="flex-1 w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
              <BarcodeScanner
                onScan={handleBarcodeScan}
                buttonText="Scan"
                buttonVariant="outline"
                buttonSize="default"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading coupons...</p>
              </div>
            </div>
          ) : filteredCoupons.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="p-4 rounded-full bg-gradient-to-br from-blue-100 to-cyan-100 mb-4">
                <Ticket className="h-12 w-12 text-blue-600" />
              </div>
              <p className="text-lg font-semibold text-gray-900 mb-2">No coupons found</p>
              <p className="text-sm text-muted-foreground">Create your first coupon to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCoupons.map((coupon) => (
                <Card key={coupon.id} className="border-2 hover:border-blue-300 transition-all hover:shadow-lg">
                  <CardContent className="p-5">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500">
                            <Ticket className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <div className="font-bold text-lg text-gray-900">{coupon.code}</div>
                            <Badge 
                              variant={coupon.status === 'active' ? 'default' : 'secondary'}
                              className="mt-1"
                            >
                              {coupon.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopy(coupon.code, coupon.id!)}
                            className="h-8 w-8 p-0"
                          >
                            {copiedCode === coupon.id ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSendEmailDialog({ open: true, coupon });
                              setEmailInput('');
                            }}
                            className="h-8 w-8 p-0"
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            {coupon.discountType === 'percentage' ? (
                              <Percent className="h-4 w-4" />
                            ) : (
                              <DollarSign className="h-4 w-4" />
                            )}
                            <span>Discount</span>
                          </div>
                          <span className="font-bold text-lg text-green-600">
                            {coupon.discountType === 'percentage' 
                              ? `${coupon.discountValue}% OFF`
                              : `$${coupon.discountValue.toFixed(2)} OFF`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Tag className="h-4 w-4" />
                            <span>Used</span>
                          </div>
                          <span className="font-semibold text-gray-900">
                            {coupon.usedCount} / {coupon.usageLimit || '∞'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {new Date(coupon.validFrom).toLocaleDateString()} - {new Date(coupon.validUntil).toLocaleDateString()}
                          </span>
                        </div>
                        {coupon.minPurchase && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <DollarSign className="h-4 w-4" />
                            <span>Min Purchase: ${coupon.minPurchase.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="pt-3 border-t mt-3">
                          <div className="text-xs font-semibold text-gray-700 mb-2">Barcode & QR Code:</div>
                          <div className="flex flex-col items-center gap-3">
                            <img 
                              src={`https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(coupon.code)}&code=Code128&dpi=96&dataseparator=`}
                              alt="Coupon Barcode"
                              className="h-12 w-full max-w-[250px] object-contain bg-white p-2 rounded border"
                            />
                            <div className="p-2 bg-white rounded border">
                              <QRCodeSVG
                                value={coupon.code}
                                size={100}
                                level="M"
                                includeMargin={true}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Digital Card Dialog */}
      <Dialog open={viewCardDialog.open} onOpenChange={(open) => setViewCardDialog({ open, coupon: null })}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {viewCardDialog.coupon && (
            <DigitalRewardCard
              type="coupon"
              title={viewCardDialog.coupon.name || 'Coupon'}
              value={
                viewCardDialog.coupon.discountType === 'percentage'
                  ? `${viewCardDialog.coupon.discountValue}% OFF`
                  : `$${viewCardDialog.coupon.discountValue.toFixed(2)} OFF`
              }
              code={viewCardDialog.coupon.code}
              barcode={viewCardDialog.coupon.code}
              logo={viewCardDialog.coupon.logo}
              backgroundImage={viewCardDialog.coupon.backgroundImage}
              backgroundColor={viewCardDialog.coupon.backgroundColor || '#ffffff'}
              textColor={viewCardDialog.coupon.textColor || '#000000'}
              accentColor={viewCardDialog.coupon.accentColor || '#fbbf24'}
              onCopy={() => handleCopy(viewCardDialog.coupon!.code, viewCardDialog.coupon!.id!)}
              onEmail={() => {
                setViewCardDialog({ open: false, coupon: null });
                setSendEmailDialog({ open: true, coupon: viewCardDialog.coupon });
                setEmailInput('');
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Send Email Dialog */}
      <Dialog open={sendEmailDialog.open} onOpenChange={(open) => setSendEmailDialog({ open, coupon: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Coupon via Email</DialogTitle>
            <DialogDescription>Enter the email address to send the coupon to</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-semibold">Email Address</Label>
              <Input
                type="email"
                placeholder="customer@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
              />
            </div>
            <Button
              onClick={() => sendEmailDialog.coupon && handleSendEmail(sendEmailDialog.coupon)}
              className="w-full h-12 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
            >
              <Mail className="h-4 w-4 mr-3" />
              Send Coupon
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
