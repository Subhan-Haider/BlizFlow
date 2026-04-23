'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import posReceiptService, { ReceiptSettings } from '@/services/posReceiptService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Save, Upload, Image as ImageIcon, Settings, Gift, ExternalLink, Ticket, Palette, Mail, QrCode, Scan, Eye } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { storage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { optimizeImage, formatFileSize } from '@/lib/utils/imageOptimizer';
import giftCardCouponSettingsService, { GiftCardCouponSettings } from '@/services/giftCardCouponSettingsService';
import emailThemeService from '@/services/emailThemeService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import DigitalRewardCard from '@/components/pos/DigitalRewardCard';

export default function POSReceiptSettingsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [settings, setSettings] = useState<ReceiptSettings | null>(null);
  const [giftCardCouponSettings, setGiftCardCouponSettings] = useState<GiftCardCouponSettings | null>(null);
  const [giftCardCouponLoading, setGiftCardCouponLoading] = useState(false);
  const [uploadingGCLogo, setUploadingGCLogo] = useState(false);
  const [uploadingGCBg, setUploadingGCBg] = useState(false);
  const [uploadingType, setUploadingType] = useState<'giftCard' | 'coupon' | null>(null);
  const [activeGCTab, setActiveGCTab] = useState<'giftCard' | 'coupon'>('giftCard');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      if (user) {
        const loadedSettings = await posReceiptService.getReceiptSettings(user.uid);
        setSettings(loadedSettings);
        
        const gcSettings = await giftCardCouponSettingsService.getSettings(user.uid);
        setGiftCardCouponSettings(gcSettings);
      }
    };
    loadSettings();
  }, [user]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    setUploadingLogo(true);
    try {
      // Optimize logo before upload
      const optimizedFile = await optimizeImage(file, {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.85,
        maxSizeKB: 200,
      });

      const optimizedSize = formatFileSize(optimizedFile.size);
      
      // Upload using Lootops Storage
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      
      const result = await lootopsStorageService.uploadImage(optimizedFile);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload logo');
      }
      
      const downloadURL = result.url;
      
      setSettings(prev => prev ? { ...prev, storeLogo: downloadURL } : null);
      toast.success(`Logo uploaded successfully! (${optimizedSize})`);
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(error.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    if (!user || !settings) return;

    setLoading(true);
    try {
      const result = await posReceiptService.saveReceiptSettings({
        ...settings,
        userId: user.uid,
      });

      if (result.success) {
        toast.success('Receipt settings saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save settings');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleGCLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'giftCard' | 'coupon') => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    setUploadingGCLogo(true);
    setUploadingType(type);
    try {
      // Optimize logo before upload (aggressive compression)
      const optimizedFile = await optimizeImage(file, {
        maxWidth: 600, // Reduced for faster uploads
        maxHeight: 600,
        quality: 0.6, // More aggressive compression
        maxSizeKB: 100, // Target 100KB max
        aggressiveCompression: true,
      });

      const optimizedSize = formatFileSize(optimizedFile.size);
      
      // Upload using Lootops Storage
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      
      const result = await lootopsStorageService.uploadImage(optimizedFile);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload logo');
      }
      
      const downloadURL = result.url;
      
      if (type === 'giftCard') {
        updateGCSettings(prev => ({
          ...prev,
          giftCard: { ...prev.giftCard, logo: downloadURL },
        }));
      } else {
        updateGCSettings(prev => ({
          ...prev,
          coupon: { ...prev.coupon, logo: downloadURL },
        }));
      }
      toast.success(`Logo uploaded successfully! (${optimizedSize})`);
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(error.message || 'Failed to upload logo');
    } finally {
      setUploadingGCLogo(false);
      setUploadingType(null);
    }
  };

  const handleGCBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'giftCard' | 'coupon') => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    setUploadingGCBg(true);
    setUploadingType(type);
    try {
      // Optimize background image before upload (aggressive compression)
      const optimizedFile = await optimizeImage(file, {
        maxWidth: 1200, // Reduced for faster uploads
        maxHeight: 1200,
        quality: 0.65, // More aggressive compression
        maxSizeKB: 250, // Target 250KB max
        aggressiveCompression: true,
      });

      const optimizedSize = formatFileSize(optimizedFile.size);
      
      // Upload using Lootops Storage
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      
      const result = await lootopsStorageService.uploadImage(optimizedFile);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload background');
      }
      
      const downloadURL = result.url;
      
      if (type === 'giftCard') {
        updateGCSettings(prev => ({
          ...prev,
          giftCard: { ...prev.giftCard, backgroundImage: downloadURL },
        }));
      } else {
        updateGCSettings(prev => ({
          ...prev,
          coupon: { ...prev.coupon, backgroundImage: downloadURL },
        }));
      }
      toast.success(`Background image uploaded successfully! (${optimizedSize})`);
    } catch (error: any) {
      console.error('Error uploading background:', error);
      toast.error(error.message || 'Failed to upload background');
    } finally {
      setUploadingGCBg(false);
      setUploadingType(null);
    }
  };

  const handleGCSave = async () => {
    if (!user || !giftCardCouponSettings) return;
    const settingsToSave = getGCSettings();

    setGiftCardCouponLoading(true);
    try {
      const result = await giftCardCouponSettingsService.saveSettings({
        ...settingsToSave,
        userId: user.uid,
      });

      if (result.success) {
        toast.success('Gift card & coupon settings saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save settings');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setGiftCardCouponLoading(false);
    }
  };

  if (!settings) {
    return (
      <div className="container mx-auto py-8 px-4">
        <p>Loading settings...</p>
      </div>
    );
  }

  // Initialize gift card coupon settings if not loaded yet
  // Since we check loading above, giftCardCouponSettings should always be available here
  if (!giftCardCouponSettings) {
    // This should never happen due to loading check, but TypeScript needs it
    return <div>Loading settings...</div>;
  }

  const defaultGCSettings = giftCardCouponSettings;
  const currentGCSettings = activeGCTab === 'giftCard' ? defaultGCSettings.giftCard : defaultGCSettings.coupon;
  const allThemes = emailThemeService.allThemes;

  // Helper function to safely get current settings
  const getGCSettings = (): GiftCardCouponSettings => {
    if (!giftCardCouponSettings) {
      throw new Error('Gift card coupon settings not loaded');
    }
    return giftCardCouponSettings;
  };
  
  // Helper function to update settings safely
  const updateGCSettings = (updater: (prev: GiftCardCouponSettings) => GiftCardCouponSettings) => {
    const current = getGCSettings();
    setGiftCardCouponSettings(updater(current));
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
          <Settings className="h-8 w-8 text-blue-600" />
          Receipt Customization
        </h1>
        <p className="text-muted-foreground">
          Customize your POS receipts with logo, barcode, QR codes, and more
        </p>
      </div>

      <Tabs defaultValue="store" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="store">Store Info</TabsTrigger>
          <TabsTrigger value="display">Display Options</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="delivery">Delivery</TabsTrigger>
          <TabsTrigger value="gift-cards-coupons">Gift Cards & Coupons</TabsTrigger>
        </TabsList>

        {/* Store Information Tab */}
        <TabsContent value="store" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Store Information</CardTitle>
              <CardDescription>Basic store details to display on receipts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Store Name *</Label>
                <Input
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                  placeholder="Your Store Name"
                />
              </div>
              
              <div>
                <Label>Store Address</Label>
                <Input
                  value={settings.storeAddress || ''}
                  onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                  placeholder="123 Main Street, City, State ZIP"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Store Phone</Label>
                  <Input
                    value={settings.storePhone || ''}
                    onChange={(e) => setSettings({ ...settings, storePhone: e.target.value })}
                    placeholder="+1 234-567-8900"
                  />
                </div>
                <div>
                  <Label>Store Email</Label>
                  <Input
                    type="email"
                    value={settings.storeEmail || ''}
                    onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                    placeholder="store@example.com"
                  />
                </div>
              </div>

              <div>
                <Label>Store Website</Label>
                <Input
                  value={settings.storeWebsite || ''}
                  onChange={(e) => setSettings({ ...settings, storeWebsite: e.target.value })}
                  placeholder="https://www.yourstore.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tax ID</Label>
                  <Input
                    value={settings.taxId || ''}
                    onChange={(e) => setSettings({ ...settings, taxId: e.target.value })}
                    placeholder="TAX-123456"
                  />
                </div>
                <div>
                  <Label>Registration Number</Label>
                  <Input
                    value={settings.registrationNumber || ''}
                    onChange={(e) => setSettings({ ...settings, registrationNumber: e.target.value })}
                    placeholder="REG-789012"
                  />
                </div>
              </div>

              <div>
                <Label>Store Logo</Label>
                <div className="space-y-2">
                  {settings.storeLogo ? (
                    <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                      <Image
                        src={settings.storeLogo}
                        alt="Store Logo"
                        fill
                        className="object-contain"
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => setSettings({ ...settings, storeLogo: undefined })}
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed rounded-lg p-8 text-center">
                      <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground mb-2">No logo uploaded</p>
                    </div>
                  )}
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                    className="cursor-pointer"
                  />
                  {uploadingLogo && (
                    <p className="text-xs text-muted-foreground">Uploading logo...</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Display Options Tab */}
        <TabsContent value="display" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Display Options</CardTitle>
              <CardDescription>Choose what to show on receipts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Logo</Label>
                  <p className="text-xs text-muted-foreground">Display store logo on receipt</p>
                </div>
                <Switch
                  checked={settings.showLogo}
                  onCheckedChange={(checked) => setSettings({ ...settings, showLogo: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Barcode</Label>
                  <p className="text-xs text-muted-foreground">Display transaction barcode</p>
                </div>
                <Switch
                  checked={settings.showBarcode}
                  onCheckedChange={(checked) => setSettings({ ...settings, showBarcode: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show QR Code</Label>
                  <p className="text-xs text-muted-foreground">Display QR code for online receipt</p>
                </div>
                <Switch
                  checked={settings.showQRCode}
                  onCheckedChange={(checked) => setSettings({ ...settings, showQRCode: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Customer Email</Label>
                  <p className="text-xs text-muted-foreground">Display customer email on receipt</p>
                </div>
                <Switch
                  checked={settings.showCustomerEmail}
                  onCheckedChange={(checked) => setSettings({ ...settings, showCustomerEmail: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Customer Phone</Label>
                  <p className="text-xs text-muted-foreground">Display customer phone on receipt</p>
                </div>
                <Switch
                  checked={settings.showCustomerPhone}
                  onCheckedChange={(checked) => setSettings({ ...settings, showCustomerPhone: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Store Address</Label>
                  <p className="text-xs text-muted-foreground">Display store address on receipt</p>
                </div>
                <Switch
                  checked={settings.showStoreAddress}
                  onCheckedChange={(checked) => setSettings({ ...settings, showStoreAddress: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Store Phone</Label>
                  <p className="text-xs text-muted-foreground">Display store phone on receipt</p>
                </div>
                <Switch
                  checked={settings.showStorePhone}
                  onCheckedChange={(checked) => setSettings({ ...settings, showStorePhone: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Store Email</Label>
                  <p className="text-xs text-muted-foreground">Display store email on receipt</p>
                </div>
                <Switch
                  checked={settings.showStoreEmail}
                  onCheckedChange={(checked) => setSettings({ ...settings, showStoreEmail: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Website</Label>
                  <p className="text-xs text-muted-foreground">Display website on receipt</p>
                </div>
                <Switch
                  checked={settings.showWebsite}
                  onCheckedChange={(checked) => setSettings({ ...settings, showWebsite: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Tax ID</Label>
                  <p className="text-xs text-muted-foreground">Display tax ID on receipt</p>
                </div>
                <Switch
                  checked={settings.showTaxId}
                  onCheckedChange={(checked) => setSettings({ ...settings, showTaxId: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Registration Number</Label>
                  <p className="text-xs text-muted-foreground">Display registration number on receipt</p>
                </div>
                <Switch
                  checked={settings.showRegistrationNumber}
                  onCheckedChange={(checked) => setSettings({ ...settings, showRegistrationNumber: checked })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Messages Tab */}
        <TabsContent value="messages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Receipt Messages</CardTitle>
              <CardDescription>Customize receipt footer messages</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Footer Message</Label>
                <Textarea
                  value={settings.footerMessage || ''}
                  onChange={(e) => setSettings({ ...settings, footerMessage: e.target.value })}
                  placeholder="Thank you for your purchase!"
                  rows={3}
                />
              </div>

              <div>
                <Label>Return Policy</Label>
                <Textarea
                  value={settings.returnPolicy || ''}
                  onChange={(e) => setSettings({ ...settings, returnPolicy: e.target.value })}
                  placeholder="Items can be returned within 30 days with receipt"
                  rows={3}
                />
              </div>

              <div>
                <Label>Warranty Information</Label>
                <Textarea
                  value={settings.warrantyInfo || ''}
                  onChange={(e) => setSettings({ ...settings, warrantyInfo: e.target.value })}
                  placeholder="1 year warranty on all products"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Delivery Tab */}
        <TabsContent value="delivery" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Email & SMS Delivery</CardTitle>
              <CardDescription>Configure automatic receipt delivery</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Email Receipts</Label>
                  <p className="text-xs text-muted-foreground">Automatically send receipts via email</p>
                </div>
                <Switch
                  checked={settings.emailEnabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, emailEnabled: checked })}
                />
              </div>

              {settings.emailEnabled && (
                <div>
                  <Label>Email Subject</Label>
                  <Input
                    value={settings.emailSubject || ''}
                    onChange={(e) => setSettings({ ...settings, emailSubject: e.target.value })}
                    placeholder="Receipt from Your Store"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Use {'{'}transactionNumber{'}'} and {'{'}storeName{'}'} as variables
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable SMS Receipts</Label>
                  <p className="text-xs text-muted-foreground">Send receipt link via SMS</p>
                </div>
                <Switch
                  checked={settings.smsEnabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, smsEnabled: checked })}
                />
              </div>

              {settings.smsEnabled && (
                <div>
                  <Label>SMS Message</Label>
                  <Textarea
                    value={settings.smsMessage || ''}
                    onChange={(e) => setSettings({ ...settings, smsMessage: e.target.value })}
                    placeholder="Thank you for your purchase! View your receipt: [link]"
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Use {'{{receiptLink}}'} as variable. Link will be automatically inserted.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Gift Cards & Coupons Tab */}
        <TabsContent value="gift-cards-coupons" className="space-y-4">
          <Tabs value={activeGCTab} onValueChange={(v) => setActiveGCTab(v as 'giftCard' | 'coupon')} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="giftCard" className="flex items-center gap-2">
                <Gift className="h-4 w-4" />
                Gift Cards
              </TabsTrigger>
              <TabsTrigger value="coupon" className="flex items-center gap-2">
                <Ticket className="h-4 w-4" />
                Coupons
              </TabsTrigger>
            </TabsList>

            {/* Gift Card Settings */}
            <TabsContent value="giftCard" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Gift Card Display Options</CardTitle>
                  <CardDescription>Choose what to show on gift cards</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Barcode</Label>
                      <p className="text-xs text-muted-foreground">Display barcode on gift card</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showBarcode}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showBarcode: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show QR Code</Label>
                      <p className="text-xs text-muted-foreground">Display QR code on gift card</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showQRCode}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showQRCode: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Logo</Label>
                      <p className="text-xs text-muted-foreground">Display logo on gift card</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showLogo}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showLogo: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Card Number</Label>
                      <p className="text-xs text-muted-foreground">Display card number</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showCardNumber}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showCardNumber: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show PIN</Label>
                      <p className="text-xs text-muted-foreground">Display PIN code</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showPIN}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showPIN: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Amount</Label>
                      <p className="text-xs text-muted-foreground">Display gift card amount</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showAmount}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showAmount: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Balance</Label>
                      <p className="text-xs text-muted-foreground">Display remaining balance</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showBalance}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showBalance: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Expiry Date</Label>
                      <p className="text-xs text-muted-foreground">Display expiration date</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.showExpiryDate}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, showExpiryDate: checked },
                      }))}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Barcode & QR Code Settings</CardTitle>
                  <CardDescription>Configure barcode and QR code display</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {getGCSettings().giftCard.showBarcode && (
                    <>
                      <div>
                        <Label>Barcode Format</Label>
                        <Select
                          value={getGCSettings().giftCard.barcodeFormat}
                          onValueChange={(value) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, barcodeFormat: value as any },
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Code128">Code128</SelectItem>
                            <SelectItem value="Code39">Code39</SelectItem>
                            <SelectItem value="EAN13">EAN13</SelectItem>
                            <SelectItem value="QR">QR</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Barcode Height (px)</Label>
                        <Input
                          type="number"
                          value={getGCSettings().giftCard.barcodeHeight}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, barcodeHeight: parseInt(e.target.value) || 50 },
                          }))}
                        />
                      </div>
                    </>
                  )}
                  {getGCSettings().giftCard.showQRCode && (
                    <>
                      <div>
                        <Label>QR Code Size (px)</Label>
                        <Input
                          type="number"
                          value={getGCSettings().giftCard.qrCodeSize}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, qrCodeSize: parseInt(e.target.value) || 100 },
                          }))}
                        />
                      </div>
                      <div>
                        <Label>QR Code Error Correction</Label>
                        <Select
                          value={getGCSettings().giftCard.qrCodeLevel}
                          onValueChange={(value) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, qrCodeLevel: value as 'L' | 'M' | 'Q' | 'H' },
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="L">L - Low (7%)</SelectItem>
                            <SelectItem value="M">M - Medium (15%)</SelectItem>
                            <SelectItem value="Q">Q - Quartile (25%)</SelectItem>
                            <SelectItem value="H">H - High (30%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Design Customization</CardTitle>
                  <CardDescription>Customize colors, logos, and backgrounds</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Logo</Label>
                    <div className="space-y-2 mt-2">
                      {getGCSettings().giftCard.logo ? (
                        <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                          <Image
                            src={getGCSettings().giftCard.logo!}
                            alt="Logo"
                            fill
                            className="object-contain"
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => updateGCSettings(prev => ({
                              ...prev,
                              giftCard: { ...prev.giftCard, logo: undefined },
                            }))}
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed rounded-lg p-4 text-center">
                          <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground mb-2">No logo uploaded</p>
                        </div>
                      )}
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleGCLogoUpload(e, 'giftCard')}
                        disabled={uploadingGCLogo && uploadingType === 'giftCard'}
                        className="cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Background Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={getGCSettings().giftCard.backgroundColor}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, backgroundColor: e.target.value },
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={getGCSettings().giftCard.backgroundColor}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, backgroundColor: e.target.value },
                          }))}
                          placeholder="#ffffff"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Text Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={getGCSettings().giftCard.textColor}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, textColor: e.target.value },
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={getGCSettings().giftCard.textColor}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, textColor: e.target.value },
                          }))}
                          placeholder="#000000"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Accent Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={getGCSettings().giftCard.accentColor}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, accentColor: e.target.value },
                          }))}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={getGCSettings().giftCard.accentColor}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, accentColor: e.target.value },
                          }))}
                          placeholder="#3b82f6"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Email Settings</CardTitle>
                  <CardDescription>Configure email delivery and themes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Email</Label>
                      <p className="text-xs text-muted-foreground">Send gift cards via email</p>
                    </div>
                    <Switch
                      checked={getGCSettings().giftCard.emailEnabled}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        giftCard: { ...prev.giftCard, emailEnabled: checked },
                      }))}
                    />
                  </div>
                  {getGCSettings().giftCard.emailEnabled && (
                    <>
                      <div>
                        <Label>Email Subject</Label>
                        <Input
                          value={getGCSettings().giftCard.emailSubject}
                          onChange={(e) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, emailSubject: e.target.value },
                          }))}
                          placeholder="Your Gift Card from {storeName}"
                        />
                      </div>
                      <div>
                        <Label>Email Theme</Label>
                        <Select
                          value={getGCSettings().giftCard.emailTheme}
                          onValueChange={(value) => updateGCSettings(prev => ({
                            ...prev,
                            giftCard: { ...prev.giftCard, emailTheme: value },
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {allThemes.map(theme => (
                              <SelectItem key={theme.id} value={theme.id}>
                                {theme.name} ({theme.category})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Coupon Settings */}
            <TabsContent value="coupon" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Coupon Display Options</CardTitle>
                  <CardDescription>Choose what to show on coupons</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Barcode</Label>
                      <p className="text-xs text-muted-foreground">Display barcode on coupon</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showBarcode}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showBarcode: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show QR Code</Label>
                      <p className="text-xs text-muted-foreground">Display QR code on coupon</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showQRCode}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showQRCode: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Logo</Label>
                      <p className="text-xs text-muted-foreground">Display logo on coupon</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showLogo}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showLogo: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Code</Label>
                      <p className="text-xs text-muted-foreground">Display coupon code</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showCode}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showCode: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Discount Value</Label>
                      <p className="text-xs text-muted-foreground">Display discount amount/percentage</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showDiscount}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showDiscount: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Expiry Date</Label>
                      <p className="text-xs text-muted-foreground">Display expiration date</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showValidDates}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showValidDates: checked },
                      }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Minimum Purchase</Label>
                      <p className="text-xs text-muted-foreground">Display minimum purchase requirement</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.showTerms}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, showTerms: checked },
                      }))}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Barcode & QR Code Settings</CardTitle>
                  <CardDescription>Configure barcode and QR code display</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {getGCSettings().coupon.showBarcode && (
                    <>
                      <div>
                        <Label>Barcode Format</Label>
                        <Select
                          value={getGCSettings().coupon.barcodeFormat}
                          onValueChange={(value: 'Code128' | 'Code39' | 'EAN13' | 'QR') => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, barcodeFormat: value },
                          } : null)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Code128">Code128</SelectItem>
                            <SelectItem value="Code39">Code39</SelectItem>
                            <SelectItem value="EAN13">EAN13</SelectItem>
                            <SelectItem value="QR">QR</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Barcode Height (px)</Label>
                        <Input
                          type="number"
                          value={getGCSettings().coupon.barcodeHeight}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, barcodeHeight: parseInt(e.target.value) || 50 },
                          } : null)}
                        />
                      </div>
                    </>
                  )}
                  {getGCSettings().coupon.showQRCode && (
                    <>
                      <div>
                        <Label>QR Code Size (px)</Label>
                        <Input
                          type="number"
                          value={getGCSettings().coupon.qrCodeSize}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, qrCodeSize: parseInt(e.target.value) || 100 },
                          } : null)}
                        />
                      </div>
                      <div>
                        <Label>QR Code Error Correction</Label>
                        <Select
                          value={getGCSettings().coupon.qrCodeLevel}
                          onValueChange={(value) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, qrCodeLevel: value as 'L' | 'M' | 'Q' | 'H' },
                          } : null)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="L">L - Low (7%)</SelectItem>
                            <SelectItem value="M">M - Medium (15%)</SelectItem>
                            <SelectItem value="Q">Q - Quartile (25%)</SelectItem>
                            <SelectItem value="H">H - High (30%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Design Customization</CardTitle>
                  <CardDescription>Customize colors, logos, and backgrounds</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Logo</Label>
                    <div className="space-y-2 mt-2">
                      {getGCSettings().coupon.logo ? (
                        <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                          <Image
                            src={getGCSettings().coupon.logo || ''}
                            alt="Logo"
                            fill
                            className="object-contain"
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => setGiftCardCouponSettings(prev => prev ? {
                              ...prev,
                              coupon: { ...prev.coupon, logo: undefined },
                            } : null)}
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed rounded-lg p-4 text-center">
                          <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground mb-2">No logo uploaded</p>
                        </div>
                      )}
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleGCLogoUpload(e, 'coupon')}
                        disabled={uploadingGCLogo && uploadingType === 'coupon'}
                        className="cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Background Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={getGCSettings().coupon.backgroundColor}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, backgroundColor: e.target.value },
                          } : null)}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={getGCSettings().coupon.backgroundColor}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, backgroundColor: e.target.value },
                          } : null)}
                          placeholder="#ffffff"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Text Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={getGCSettings().coupon.textColor}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, textColor: e.target.value },
                          } : null)}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={getGCSettings().coupon.textColor}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, textColor: e.target.value },
                          } : null)}
                          placeholder="#000000"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Accent Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={getGCSettings().coupon.accentColor}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, accentColor: e.target.value },
                          } : null)}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={getGCSettings().coupon.accentColor}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, accentColor: e.target.value },
                          } : null)}
                          placeholder="#10b981"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Email Settings</CardTitle>
                  <CardDescription>Configure email delivery and themes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Email</Label>
                      <p className="text-xs text-muted-foreground">Send coupons via email</p>
                    </div>
                    <Switch
                      checked={getGCSettings().coupon.emailEnabled}
                      onCheckedChange={(checked) => updateGCSettings(prev => ({
                        ...prev,
                        coupon: { ...prev.coupon, emailEnabled: checked },
                      }))}
                    />
                  </div>
                  {getGCSettings().coupon.emailEnabled && (
                    <>
                      <div>
                        <Label>Email Subject</Label>
                        <Input
                          value={getGCSettings().coupon.emailSubject}
                          onChange={(e) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, emailSubject: e.target.value },
                          } : null)}
                          placeholder="Your Special Coupon from {storeName}"
                        />
                      </div>
                      <div>
                        <Label>Email Theme</Label>
                        <Select
                          value={getGCSettings().coupon.emailTheme}
                          onValueChange={(value) => setGiftCardCouponSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, emailTheme: value },
                          } : null)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {allThemes.map(theme => (
                              <SelectItem key={theme.id} value={theme.id}>
                                {theme.name} ({theme.category})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
              <DialogTrigger asChild>
                <Button variant="outline" size="lg" className="w-full sm:flex-1 min-h-[48px] sm:min-h-[48px] md:min-h-[52px]">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {activeGCTab === 'giftCard' ? 'Gift Card' : 'Coupon'} Preview
                  </DialogTitle>
                  <DialogDescription>
                    Preview how your {activeGCTab === 'giftCard' ? 'gift card' : 'coupon'} will look with the current settings
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-4">
                  {(() => {
                    const currentSettings = activeGCTab === 'giftCard' 
                      ? getGCSettings().giftCard 
                      : getGCSettings().coupon;
                    
                    return (
                      <DigitalRewardCard
                        type={activeGCTab}
                        title={activeGCTab === 'giftCard' ? 'Gift Card' : 'Coupon'}
                        value={activeGCTab === 'giftCard' ? '$50.00' : '20% OFF'}
                        code={activeGCTab === 'giftCard' && (currentSettings as any).showCardNumber ? "GC-1234567890" : "1234567890"}
                        pin={
                          activeGCTab === 'giftCard' && (currentSettings as any).showPIN 
                            ? "1234" 
                            : undefined
                        }
                        barcode={
                          currentSettings.showBarcode 
                            ? (activeGCTab === 'giftCard' ? "GC-1234567890" : "CPN-1234567890")
                            : undefined
                        }
                        logo={
                          currentSettings.showLogo 
                            ? (activeGCTab === 'giftCard' ? getGCSettings().giftCard.logo : getGCSettings().coupon.logo)
                            : undefined
                        }
                        backgroundImage={
                          activeGCTab === 'giftCard' 
                            ? getGCSettings().giftCard.backgroundImage 
                            : getGCSettings().coupon.backgroundImage
                        }
                        backgroundColor={currentSettings.backgroundColor}
                        textColor={currentSettings.textColor}
                        accentColor={currentSettings.accentColor}
                        showQRCode={currentSettings.showQRCode}
                      />
                    );
                  })()}
                </div>
              </DialogContent>
            </Dialog>
            <Button onClick={handleGCSave} disabled={giftCardCouponLoading} size="lg" className="w-full sm:flex-1 min-h-[48px] sm:min-h-[48px] md:min-h-[52px]">
              <Save className="h-4 w-4 mr-2" />
              {giftCardCouponLoading ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <div className="mt-6">
        <Button onClick={handleSave} disabled={loading} size="lg" className="w-full sm:w-auto min-h-[48px] sm:min-h-[48px] md:min-h-[52px]">
          <Save className="h-4 w-4 mr-2" />
          {loading ? 'Saving...' : 'Save Receipt Settings'}
        </Button>
      </div>
    </div>
  );
}

