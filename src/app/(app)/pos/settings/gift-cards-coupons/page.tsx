'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import giftCardCouponSettingsService, { GiftCardCouponSettings } from '@/services/giftCardCouponSettingsService';
import emailThemeService, { allEmailThemes } from '@/services/emailThemeService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Save, Upload, Image as ImageIcon, Settings, Gift, Ticket, Palette, Mail, QrCode, Scan, ArrowLeft, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { storage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import { compressLogo, compressBackground } from '@/lib/utils/imageCompression';
import { Progress } from '@/components/ui/progress';

export default function GiftCardCouponSettingsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingType, setUploadingType] = useState<'giftCard' | 'coupon' | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<'compressing' | 'uploading' | 'complete'>('compressing');
  const [settings, setSettings] = useState<GiftCardCouponSettings | null>(null);
  const [activeTab, setActiveTab] = useState<'giftCard' | 'coupon'>('giftCard');

  useEffect(() => {
    const loadSettings = async () => {
      if (user) {
        const loadedSettings = await giftCardCouponSettingsService.getSettings(user.uid);
        setSettings(loadedSettings);
      }
    };
    loadSettings();
  }, [user]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'giftCard' | 'coupon') => {
    const file = e.target.files?.[0];
    if (!file || !user || !settings) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    setUploadingLogo(true);
    setUploadingType(type);
    setUploadProgress(0);
    setUploadStage('compressing');
    
    try {
      // Step 1: Compress image
      toast.loading('Compressing image...', { id: 'upload-toast' });
      const compressedFile = await compressLogo(file);
      const originalSizeKB = (file.size / 1024).toFixed(1);
      const compressedSizeKB = (compressedFile.size / 1024).toFixed(1);
      
      setUploadProgress(30);
      setUploadStage('uploading');
      toast.loading('Uploading image...', { id: 'upload-toast' });

      // Step 2: Upload compressed file to Lootops Storage
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev < 90) return prev + 10;
          return prev;
        });
      }, 200);

      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      const result = await lootopsStorageService.uploadImage(compressedFile);
      
      clearInterval(progressInterval);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload logo');
      }
      
      setUploadProgress(95);
      const downloadURL = result.url;
      setUploadProgress(100);
      setUploadStage('complete');
      
      if (type === 'giftCard') {
        setSettings(prev => prev ? {
          ...prev,
          giftCard: { ...prev.giftCard, logo: downloadURL },
        } : null);
      } else {
        setSettings(prev => prev ? {
          ...prev,
          coupon: { ...prev.coupon, logo: downloadURL },
        } : null);
      }
      
      toast.success(`Logo uploaded! Reduced from ${originalSizeKB}KB to ${compressedSizeKB}KB`, { id: 'upload-toast' });
      
      // Reset after a short delay
      setTimeout(() => {
        setUploadProgress(0);
        setUploadStage('compressing');
      }, 1000);
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(error.message || 'Failed to upload logo', { id: 'upload-toast' });
      setUploadProgress(0);
      setUploadStage('compressing');
    } finally {
      setUploadingLogo(false);
      setUploadingType(null);
    }
  };

  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'giftCard' | 'coupon') => {
    const file = e.target.files?.[0];
    if (!file || !user || !settings) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    setUploadingBg(true);
    setUploadingType(type);
    setUploadProgress(0);
    setUploadStage('compressing');
    
    try {
      // Step 1: Compress image
      toast.loading('Compressing image...', { id: 'upload-bg-toast' });
      const compressedFile = await compressBackground(file);
      const originalSizeKB = (file.size / 1024).toFixed(1);
      const compressedSizeKB = (compressedFile.size / 1024).toFixed(1);
      
      setUploadProgress(30);
      setUploadStage('uploading');
      toast.loading('Uploading image...', { id: 'upload-bg-toast' });

      // Step 2: Upload compressed file to Lootops Storage
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev < 90) return prev + 10;
          return prev;
        });
      }, 200);

      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      const result = await lootopsStorageService.uploadImage(compressedFile);
      
      clearInterval(progressInterval);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload background');
      }
      
      setUploadProgress(95);
      const downloadURL = result.url;
      setUploadProgress(100);
      setUploadStage('complete');
      
      if (type === 'giftCard') {
        setSettings(prev => prev ? {
          ...prev,
          giftCard: { ...prev.giftCard, backgroundImage: downloadURL },
        } : null);
      } else {
        setSettings(prev => prev ? {
          ...prev,
          coupon: { ...prev.coupon, backgroundImage: downloadURL },
        } : null);
      }
      
      toast.success(`Background uploaded! Reduced from ${originalSizeKB}KB to ${compressedSizeKB}KB`, { id: 'upload-bg-toast' });
      
      // Reset after a short delay
      setTimeout(() => {
        setUploadProgress(0);
        setUploadStage('compressing');
      }, 1000);
    } catch (error: any) {
      console.error('Error uploading background:', error);
      toast.error(error.message || 'Failed to upload background', { id: 'upload-bg-toast' });
      setUploadProgress(0);
      setUploadStage('compressing');
    } finally {
      setUploadingBg(false);
      setUploadingType(null);
    }
  };

  const handleSave = async () => {
    if (!user || !settings) return;

    setLoading(true);
    try {
      const result = await giftCardCouponSettingsService.saveSettings({
        ...settings,
        userId: user.uid,
      });

      if (result.success) {
        toast.success('Settings saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save settings');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  if (!settings) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading settings...</p>
          </div>
        </div>
      </div>
    );
  }

  const currentSettings = activeTab === 'giftCard' ? settings.giftCard : settings.coupon;

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => router.push('/pos')} 
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to POS
          </Button>
          
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                  <Settings className="h-8 w-8 text-white" />
                </div>
                Gift Card & Coupon Customization
              </h1>
              <p className="text-muted-foreground text-lg">
                Customize everything about your gift cards and coupons - barcode, QR codes, logos, email themes, and 50+ more options
              </p>
            </div>
            <Button 
              onClick={handleSave} 
              disabled={loading} 
              size="lg" 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
            >
              <Save className="h-5 w-5 mr-2" />
              {loading ? 'Saving...' : 'Save All Settings'}
            </Button>
          </div>
        </div>

        {/* Main Tabs - Gift Card vs Coupon */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'giftCard' | 'coupon')} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md mb-8">
            <TabsTrigger value="giftCard" className="flex items-center gap-2 text-base">
              <Gift className="h-5 w-5" />
              Gift Cards
            </TabsTrigger>
            <TabsTrigger value="coupon" className="flex items-center gap-2 text-base">
              <Ticket className="h-5 w-5" />
              Coupons
            </TabsTrigger>
          </TabsList>

        {/* Gift Card Settings */}
        <TabsContent value="giftCard" className="space-y-6 mt-6">
          <Tabs defaultValue="display" className="w-full">
            <div className="mb-6">
              <TabsList className="inline-flex h-12 items-center justify-start rounded-lg bg-muted p-1 text-muted-foreground overflow-x-auto w-full">
                <TabsTrigger value="display" className="flex items-center gap-2 whitespace-nowrap">Display</TabsTrigger>
                <TabsTrigger value="design" className="flex items-center gap-2 whitespace-nowrap">Design</TabsTrigger>
                <TabsTrigger value="typography" className="flex items-center gap-2 whitespace-nowrap">Typography</TabsTrigger>
                <TabsTrigger value="barcode" className="flex items-center gap-2 whitespace-nowrap">Barcode/QR</TabsTrigger>
                <TabsTrigger value="layout" className="flex items-center gap-2 whitespace-nowrap">Layout</TabsTrigger>
                <TabsTrigger value="border" className="flex items-center gap-2 whitespace-nowrap">Border/Shadow</TabsTrigger>
                <TabsTrigger value="email" className="flex items-center gap-2 whitespace-nowrap">Email</TabsTrigger>
                <TabsTrigger value="security" className="flex items-center gap-2 whitespace-nowrap">Security</TabsTrigger>
                <TabsTrigger value="animation" className="flex items-center gap-2 whitespace-nowrap">Animation</TabsTrigger>
                <TabsTrigger value="advanced" className="flex items-center gap-2 whitespace-nowrap">Advanced</TabsTrigger>
              </TabsList>
            </div>

            {/* Display Options */}
            <TabsContent value="display" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Display Options</CardTitle>
                  <CardDescription>Choose what to show on gift cards - Toggle 50+ customization features</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { key: 'showBarcode', label: 'Show Barcode', desc: 'Display barcode on gift card' },
                      { key: 'showQRCode', label: 'Show QR Code', desc: 'Display QR code on gift card' },
                      { key: 'showLogo', label: 'Show Logo', desc: 'Display logo on gift card' },
                      { key: 'showCardNumber', label: 'Show Card Number', desc: 'Display card number' },
                      { key: 'showPIN', label: 'Show PIN', desc: 'Display PIN code' },
                      { key: 'showAmount', label: 'Show Amount', desc: 'Display gift card amount' },
                      { key: 'showBalance', label: 'Show Balance', desc: 'Display remaining balance' },
                      { key: 'showExpiryDate', label: 'Show Expiry Date', desc: 'Display expiration date' },
                      { key: 'showIssuedTo', label: 'Show Issued To', desc: 'Display recipient name' },
                      { key: 'showIssuedDate', label: 'Show Issued Date', desc: 'Display issue date' },
                      { key: 'showStatus', label: 'Show Status', desc: 'Display card status' },
                      { key: 'showCompanyName', label: 'Show Company Name', desc: 'Display company name' },
                      { key: 'showCompanyLogo', label: 'Show Company Logo', desc: 'Display company logo' },
                      { key: 'showWatermark', label: 'Show Watermark', desc: 'Display watermark' },
                      { key: 'showSecurityFeatures', label: 'Show Security Features', desc: 'Display security indicators' },
                      { key: 'showTermsAndConditions', label: 'Show Terms & Conditions', desc: 'Display terms text' },
                      { key: 'showCustomerSupport', label: 'Show Customer Support', desc: 'Display support contact' },
                      { key: 'showWebsite', label: 'Show Website', desc: 'Display website URL' },
                      { key: 'showSocialMedia', label: 'Show Social Media', desc: 'Display social links' },
                      { key: 'showRedeemInstructions', label: 'Show Redeem Instructions', desc: 'Display how to use' },
                      { key: 'showPrintButton', label: 'Show Print Button', desc: 'Enable print functionality' },
                      { key: 'showShareButton', label: 'Show Share Button', desc: 'Enable share functionality' },
                      { key: 'showDownloadButton', label: 'Show Download Button', desc: 'Enable download functionality' },
                    ].map(({ key, label, desc }) => (
                      <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <Label className="text-sm font-medium">{label}</Label>
                          <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                        </div>
                        <Switch
                          checked={settings.giftCard[key as keyof typeof settings.giftCard] as boolean}
                          onCheckedChange={(checked) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, [key]: checked },
                          } : null)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Design Customization */}
            <TabsContent value="design" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Design Customization</CardTitle>
                  <CardDescription>Customize colors, logos, and backgrounds</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Logo Upload */}
                  <div>
                    <Label>Logo</Label>
                    <div className="space-y-2 mt-2">
                      {settings.giftCard.logo ? (
                        <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                          <Image
                            src={settings.giftCard.logo}
                            alt="Logo"
                            fill
                            className="object-contain"
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, logo: undefined },
                            } : null)}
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
                        onChange={(e) => handleLogoUpload(e, 'giftCard')}
                        disabled={uploadingLogo && uploadingType === 'giftCard'}
                        className="cursor-pointer"
                      />
                      {uploadingLogo && uploadingType === 'giftCard' && (
                        <div className="space-y-2 mt-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>
                              {uploadStage === 'compressing' && 'Compressing image...'}
                              {uploadStage === 'uploading' && 'Uploading to server...'}
                              {uploadStage === 'complete' && 'Upload complete!'}
                            </span>
                          </div>
                          <Progress value={uploadProgress} className="h-2" />
                          <p className="text-xs text-muted-foreground">{uploadProgress}%</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Background Image Upload */}
                  <div>
                    <Label>Background Image</Label>
                    <div className="space-y-2 mt-2">
                      {settings.giftCard.backgroundImage ? (
                        <div className="relative w-full h-48 border rounded-lg overflow-hidden">
                          <Image
                            src={settings.giftCard.backgroundImage}
                            alt="Background"
                            fill
                            className="object-cover"
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, backgroundImage: undefined },
                            } : null)}
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed rounded-lg p-8 text-center">
                          <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground mb-2">No background image</p>
                        </div>
                      )}
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleBackgroundUpload(e, 'giftCard')}
                        disabled={uploadingBg && uploadingType === 'giftCard'}
                        className="cursor-pointer"
                      />
                      {uploadingBg && uploadingType === 'giftCard' && (
                        <div className="space-y-2 mt-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>
                              {uploadStage === 'compressing' && 'Compressing image...'}
                              {uploadStage === 'uploading' && 'Uploading to server...'}
                              {uploadStage === 'complete' && 'Upload complete!'}
                            </span>
                          </div>
                          <Progress value={uploadProgress} className="h-2" />
                          <p className="text-xs text-muted-foreground">{uploadProgress}%</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Color Customization */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Background Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.backgroundColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, backgroundColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.backgroundColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, backgroundColor: e.target.value },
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
                          value={settings.giftCard.textColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, textColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.textColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, textColor: e.target.value },
                          } : null)}
                          placeholder="#1f2937"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Accent Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.accentColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, accentColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.accentColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, accentColor: e.target.value },
                          } : null)}
                          placeholder="#8b5cf6"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Card Number Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.cardNumberColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, cardNumberColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.cardNumberColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, cardNumberColor: e.target.value },
                          } : null)}
                          placeholder="#3b82f6"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Amount Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.amountColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, amountColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.amountColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, amountColor: e.target.value },
                          } : null)}
                          placeholder="#10b981"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Balance Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.balanceColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, balanceColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.balanceColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, balanceColor: e.target.value },
                          } : null)}
                          placeholder="#6b7280"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Expiry Date Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.expiryDateColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, expiryDateColor: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.expiryDateColor}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, expiryDateColor: e.target.value },
                          } : null)}
                          placeholder="#ef4444"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Barcode/QR Settings */}
            <TabsContent value="barcode" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Barcode & QR Code Settings</CardTitle>
                  <CardDescription>Configure barcode and QR code display options</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Barcode Format</Label>
                      <Select
                        value={settings.giftCard.barcodeFormat}
                        onValueChange={(value: 'Code128' | 'Code39' | 'EAN13' | 'QR') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, barcodeFormat: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Code128">Code 128</SelectItem>
                          <SelectItem value="Code39">Code 39</SelectItem>
                          <SelectItem value="EAN13">EAN-13</SelectItem>
                          <SelectItem value="QR">QR Code</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between pt-8">
                      <div>
                        <Label>Show Barcode Text</Label>
                        <p className="text-xs text-muted-foreground">Display text below barcode</p>
                      </div>
                      <Switch
                        checked={settings.giftCard.showBarcodeText}
                        onCheckedChange={(checked) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, showBarcodeText: checked },
                        } : null)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Barcode Height (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.barcodeHeight}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, barcodeHeight: parseInt(e.target.value) || 80 },
                        } : null)}
                        min={40}
                        max={200}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Barcode Width (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.barcodeWidth}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, barcodeWidth: parseInt(e.target.value) || 2 },
                        } : null)}
                        min={1}
                        max={10}
                        className="mt-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Barcode Background Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.barcodeBackground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, barcodeBackground: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.barcodeBackground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, barcodeBackground: e.target.value },
                          } : null)}
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Barcode Foreground Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.barcodeForeground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, barcodeForeground: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.barcodeForeground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, barcodeForeground: e.target.value },
                          } : null)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>QR Code Size (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.qrCodeSize}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, qrCodeSize: parseInt(e.target.value) || 150 },
                        } : null)}
                        min={100}
                        max={300}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>QR Code Margin</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.qrCodeMargin}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, qrCodeMargin: parseInt(e.target.value) || 4 },
                        } : null)}
                        min={0}
                        max={20}
                        className="mt-2"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>QR Code Error Correction Level</Label>
                    <Select
                      value={settings.giftCard.qrCodeLevel}
                      onValueChange={(value: 'L' | 'M' | 'Q' | 'H') => setSettings(prev => prev ? {
                        ...prev,
                        giftCard: { ...prev.giftCard, qrCodeLevel: value },
                      } : null)}
                    >
                      <SelectTrigger className="mt-2">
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

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>QR Code Background Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.qrCodeBackground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, qrCodeBackground: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.qrCodeBackground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, qrCodeBackground: e.target.value },
                          } : null)}
                        />
                      </div>
                    </div>
                    <div>
                      <Label>QR Code Foreground Color</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          type="color"
                          value={settings.giftCard.qrCodeForeground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, qrCodeForeground: e.target.value },
                          } : null)}
                          className="w-20 h-10"
                        />
                        <Input
                          type="text"
                          value={settings.giftCard.qrCodeForeground}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, qrCodeForeground: e.target.value },
                          } : null)}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Email Settings */}
            <TabsContent value="email" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Email Settings</CardTitle>
                  <CardDescription>Choose email theme and customize email delivery</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Email Delivery</Label>
                      <p className="text-xs text-muted-foreground">Send gift cards via email automatically</p>
                    </div>
                    <Switch
                      checked={settings.giftCard.emailEnabled}
                      onCheckedChange={(checked) => setSettings(prev => prev ? {
                        ...prev,
                        giftCard: { ...prev.giftCard, emailEnabled: checked },
                      } : null)}
                    />
                  </div>

                  {settings.giftCard.emailEnabled && (
                    <>
                      <div>
                        <Label>Email Subject</Label>
                        <Input
                          value={settings.giftCard.emailSubject}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, emailSubject: e.target.value },
                          } : null)}
                          placeholder="Your Gift Card - {cardNumber}"
                          className="mt-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Use {'{'}cardNumber{'}'}, {'{'}amount{'}'}, {'{'}pin{'}'} as variables
                        </p>
                      </div>

                      <div>
                        <Label>Email Theme</Label>
                        <Select
                          value={settings.giftCard.emailTheme}
                          onValueChange={(value) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, emailTheme: value },
                          } : null)}
                        >
                          <SelectTrigger className="mt-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="max-h-[400px]">
                            {allEmailThemes.map((theme) => (
                              <SelectItem key={theme.id} value={theme.id}>
                                <div className="flex items-center gap-2">
                                  <div
                                    className="w-4 h-4 rounded"
                                    style={{ backgroundColor: theme.preview.primaryColor }}
                                  />
                                  {theme.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground mt-1">
                          {allEmailThemes.length}+ professional email themes available
                        </p>
                      </div>

                      {/* Theme Preview */}
                      {settings.giftCard.emailTheme && (
                        <div className="p-4 border rounded-lg bg-muted/50">
                          <Label className="text-sm font-semibold mb-2 block">Theme Preview</Label>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-12 h-12 rounded-lg border-2"
                              style={{
                                background: `linear-gradient(135deg, ${emailThemeService.getThemeById(settings.giftCard.emailTheme)?.preview.primaryColor || '#8b5cf6'} 0%, ${emailThemeService.getThemeById(settings.giftCard.emailTheme)?.preview.secondaryColor || '#a78bfa'} 100%)`,
                              }}
                            />
                            <div>
                              <p className="text-sm font-medium">
                                {emailThemeService.getThemeById(settings.giftCard.emailTheme)?.name || 'Theme'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {emailThemeService.getThemeById(settings.giftCard.emailTheme)?.category || 'modern'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Layout Settings */}
            <TabsContent value="layout" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Layout Settings</CardTitle>
                  <CardDescription>Configure element positioning and layout style</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Layout Style</Label>
                      <Select
                        value={settings.giftCard.layoutStyle}
                        onValueChange={(value: 'modern' | 'classic' | 'minimal' | 'elegant') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, layoutStyle: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="modern">Modern</SelectItem>
                          <SelectItem value="classic">Classic</SelectItem>
                          <SelectItem value="minimal">Minimal</SelectItem>
                          <SelectItem value="elegant">Elegant</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Card Orientation</Label>
                      <Select
                        value={settings.giftCard.cardOrientation}
                        onValueChange={(value: 'portrait' | 'landscape') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, cardOrientation: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="portrait">Portrait</SelectItem>
                          <SelectItem value="landscape">Landscape</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Card Size</Label>
                      <Select
                        value={settings.giftCard.cardSize}
                        onValueChange={(value: 'small' | 'medium' | 'large' | 'custom') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, cardSize: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="small">Small</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="large">Large</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Logo Position</Label>
                      <Select
                        value={settings.giftCard.logoPosition}
                        onValueChange={(value: 'top' | 'center' | 'bottom') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, logoPosition: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="top">Top</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="bottom">Bottom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Barcode Position</Label>
                      <Select
                        value={settings.giftCard.barcodePosition}
                        onValueChange={(value: 'top' | 'bottom') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, barcodePosition: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="top">Top</SelectItem>
                          <SelectItem value="bottom">Bottom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>QR Code Position</Label>
                      <Select
                        value={settings.giftCard.qrCodePosition}
                        onValueChange={(value: 'top' | 'bottom' | 'side') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, qrCodePosition: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="top">Top</SelectItem>
                          <SelectItem value="bottom">Bottom</SelectItem>
                          <SelectItem value="side">Side</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Padding (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.padding}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, padding: parseInt(e.target.value) || 20 },
                        } : null)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Margin (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.margin}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, margin: parseInt(e.target.value) || 10 },
                        } : null)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Border Radius (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.borderRadius}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, borderRadius: parseInt(e.target.value) || 12 },
                        } : null)}
                        className="mt-2"
                      />
                    </div>
                  </div>

                  {settings.giftCard.cardSize === 'custom' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Custom Width (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.customWidth || 400}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, customWidth: parseInt(e.target.value) || 400 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label>Custom Height (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.customHeight || 250}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, customHeight: parseInt(e.target.value) || 250 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Typography Settings */}
            <TabsContent value="typography" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Typography Settings</CardTitle>
                  <CardDescription>Customize fonts, sizes, and text styling</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Font Family</Label>
                    <Select
                      value={settings.giftCard.fontFamily}
                      onValueChange={(value) => setSettings(prev => prev ? {
                        ...prev,
                        giftCard: { ...prev.giftCard, fontFamily: value },
                      } : null)}
                    >
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Inter, sans-serif">Inter</SelectItem>
                        <SelectItem value="Roboto, sans-serif">Roboto</SelectItem>
                        <SelectItem value="Open Sans, sans-serif">Open Sans</SelectItem>
                        <SelectItem value="Lato, sans-serif">Lato</SelectItem>
                        <SelectItem value="Montserrat, sans-serif">Montserrat</SelectItem>
                        <SelectItem value="Playfair Display, serif">Playfair Display</SelectItem>
                        <SelectItem value="Georgia, serif">Georgia</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Base Font Size (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.fontSize}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, fontSize: parseInt(e.target.value) || 14 },
                        } : null)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Font Weight</Label>
                      <Select
                        value={String(settings.giftCard.fontWeight)}
                        onValueChange={(value) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, fontWeight: value as any },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="bold">Bold</SelectItem>
                          <SelectItem value="bolder">Bolder</SelectItem>
                          <SelectItem value="lighter">Lighter</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Card Number Font Size (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.cardNumberFontSize}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, cardNumberFontSize: parseInt(e.target.value) || 18 },
                        } : null)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Amount Font Size (px)</Label>
                      <Input
                        type="number"
                        value={settings.giftCard.amountFontSize}
                        onChange={(e) => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, amountFontSize: parseInt(e.target.value) || 24 },
                        } : null)}
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Text Align</Label>
                      <Select
                        value={settings.giftCard.textAlign}
                        onValueChange={(value: 'left' | 'center' | 'right' | 'justify') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, textAlign: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="left">Left</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="right">Right</SelectItem>
                          <SelectItem value="justify">Justify</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Text Transform</Label>
                      <Select
                        value={settings.giftCard.textTransform}
                        onValueChange={(value: 'none' | 'uppercase' | 'lowercase' | 'capitalize') => setSettings(prev => prev ? {
                          ...prev,
                          giftCard: { ...prev.giftCard, textTransform: value },
                        } : null)}
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="uppercase">Uppercase</SelectItem>
                          <SelectItem value="lowercase">Lowercase</SelectItem>
                          <SelectItem value="capitalize">Capitalize</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Border & Shadow Settings */}
            <TabsContent value="border" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Border & Shadow Settings</CardTitle>
                  <CardDescription>Customize borders, shadows, and visual effects</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Border</Label>
                      <p className="text-xs text-muted-foreground">Display border around card</p>
                    </div>
                    <Switch
                      checked={settings.giftCard.showBorder}
                      onCheckedChange={(checked) => setSettings(prev => prev ? {
                        ...prev,
                        giftCard: { ...prev.giftCard, showBorder: checked },
                      } : null)}
                    />
                  </div>

                  {settings.giftCard.showBorder && (
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label>Border Width (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.borderWidth}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, borderWidth: parseInt(e.target.value) || 1 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label>Border Style</Label>
                        <Select
                          value={settings.giftCard.borderStyle}
                          onValueChange={(value: 'solid' | 'dashed' | 'dotted' | 'double') => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, borderStyle: value },
                          } : null)}
                        >
                          <SelectTrigger className="mt-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="solid">Solid</SelectItem>
                            <SelectItem value="dashed">Dashed</SelectItem>
                            <SelectItem value="dotted">Dotted</SelectItem>
                            <SelectItem value="double">Double</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Border Color</Label>
                        <div className="flex gap-2 mt-2">
                          <Input
                            type="color"
                            value={settings.giftCard.borderColor}
                            onChange={(e) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, borderColor: e.target.value },
                            } : null)}
                            className="w-20 h-10"
                          />
                          <Input
                            type="text"
                            value={settings.giftCard.borderColor}
                            onChange={(e) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, borderColor: e.target.value },
                            } : null)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Shadow</Label>
                      <p className="text-xs text-muted-foreground">Display shadow effect</p>
                    </div>
                    <Switch
                      checked={settings.giftCard.showShadow}
                      onCheckedChange={(checked) => setSettings(prev => prev ? {
                        ...prev,
                        giftCard: { ...prev.giftCard, showShadow: checked },
                      } : null)}
                    />
                  </div>

                  {settings.giftCard.showShadow && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Shadow Blur (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.shadowBlur}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, shadowBlur: parseInt(e.target.value) || 10 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label>Shadow Spread (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.shadowSpread}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, shadowSpread: parseInt(e.target.value) || 0 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label>Shadow Offset X (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.shadowOffsetX}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, shadowOffsetX: parseInt(e.target.value) || 0 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label>Shadow Offset Y (px)</Label>
                        <Input
                          type="number"
                          value={settings.giftCard.shadowOffsetY}
                          onChange={(e) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, shadowOffsetY: parseInt(e.target.value) || 4 },
                          } : null)}
                          className="mt-2"
                        />
                      </div>
                      <div>
                        <Label>Shadow Color</Label>
                        <div className="flex gap-2 mt-2">
                          <Input
                            type="color"
                            value={settings.giftCard.shadowColor}
                            onChange={(e) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, shadowColor: e.target.value },
                            } : null)}
                            className="w-20 h-10"
                          />
                          <Input
                            type="text"
                            value={settings.giftCard.shadowColor}
                            onChange={(e) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, shadowColor: e.target.value },
                            } : null)}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Settings */}
            <TabsContent value="security" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>Configure security features and restrictions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { key: 'requirePIN', label: 'Require PIN', desc: 'Require PIN to use gift card' },
                      { key: 'maskCardNumber', label: 'Mask Card Number', desc: 'Partially hide card number' },
                      { key: 'enableExpiry', label: 'Enable Expiry', desc: 'Allow expiration dates' },
                      { key: 'enableLimit', label: 'Enable Limit', desc: 'Set usage limits' },
                      { key: 'allowTransfer', label: 'Allow Transfer', desc: 'Allow transferring to other users' },
                      { key: 'allowRefund', label: 'Allow Refund', desc: 'Allow refunding gift cards' },
                      { key: 'trackUsage', label: 'Track Usage', desc: 'Track usage history' },
                    ].map(({ key, label, desc }) => (
                      <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <Label className="text-sm font-medium">{label}</Label>
                          <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                        </div>
                        <Switch
                          checked={settings.giftCard[key as keyof typeof settings.giftCard] as boolean}
                          onCheckedChange={(checked) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, [key]: checked },
                          } : null)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Animation Settings */}
            <TabsContent value="animation" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Animation & Effects</CardTitle>
                  <CardDescription>Configure animations and visual effects</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { key: 'enableAnimations', label: 'Enable Animations', desc: 'Enable all animations' },
                      { key: 'hoverEffect', label: 'Hover Effect', desc: 'Show effect on hover' },
                      { key: 'transitionEffect', label: 'Transition Effect', desc: 'Smooth transitions' },
                      { key: 'glowEffect', label: 'Glow Effect', desc: 'Add glow effect' },
                    ].map(({ key, label, desc }) => (
                      <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <Label className="text-sm font-medium">{label}</Label>
                          <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                        </div>
                        <Switch
                          checked={settings.giftCard[key as keyof typeof settings.giftCard] as boolean}
                          onCheckedChange={(checked) => setSettings(prev => prev ? {
                            ...prev,
                            giftCard: { ...prev.giftCard, [key]: checked },
                          } : null)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Advanced Settings */}
            <TabsContent value="advanced" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Advanced Settings</CardTitle>
                  <CardDescription>Print, export, notifications, and integrations</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Print Settings */}
                  <div>
                    <h3 className="font-semibold mb-3">Print Settings</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: 'printEnabled', label: 'Enable Print', desc: 'Allow printing cards' },
                        { key: 'printIncludeBarcode', label: 'Include Barcode in Print', desc: 'Print barcode' },
                        { key: 'printIncludeQRCode', label: 'Include QR Code in Print', desc: 'Print QR code' },
                      ].map(({ key, label, desc }) => (
                        <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <Label className="text-sm font-medium">{label}</Label>
                            <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                          </div>
                          <Switch
                            checked={settings.giftCard[key as keyof typeof settings.giftCard] as boolean}
                            onCheckedChange={(checked) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, [key]: checked },
                            } : null)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Notification Settings */}
                  <div>
                    <h3 className="font-semibold mb-3">Notification Settings</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: 'notifyOnCreation', label: 'Notify on Creation', desc: 'Send notification when created' },
                        { key: 'notifyOnUse', label: 'Notify on Use', desc: 'Send notification when used' },
                        { key: 'notifyOnExpiry', label: 'Notify on Expiry', desc: 'Send notification before expiry' },
                        { key: 'notifyOnLowBalance', label: 'Notify on Low Balance', desc: 'Send notification when balance is low' },
                      ].map(({ key, label, desc }) => (
                        <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <Label className="text-sm font-medium">{label}</Label>
                            <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                          </div>
                          <Switch
                            checked={settings.giftCard[key as keyof typeof settings.giftCard] as boolean}
                            onCheckedChange={(checked) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, [key]: checked },
                            } : null)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Integration Settings */}
                  <div>
                    <h3 className="font-semibold mb-3">Integration Settings</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: 'enableAppleWallet', label: 'Enable Apple Wallet', desc: 'Add to Apple Wallet' },
                        { key: 'enableGooglePay', label: 'Enable Google Pay', desc: 'Add to Google Pay' },
                        { key: 'enableSMS', label: 'Enable SMS', desc: 'Send via SMS' },
                        { key: 'enableWhatsApp', label: 'Enable WhatsApp', desc: 'Send via WhatsApp' },
                      ].map(({ key, label, desc }) => (
                        <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <Label className="text-sm font-medium">{label}</Label>
                            <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                          </div>
                          <Switch
                            checked={settings.giftCard[key as keyof typeof settings.giftCard] as boolean}
                            onCheckedChange={(checked) => setSettings(prev => prev ? {
                              ...prev,
                              giftCard: { ...prev.giftCard, [key]: checked },
                            } : null)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Coupon Settings - Similar structure but for coupons */}
        <TabsContent value="coupon" className="space-y-6 mt-6">
          <Tabs defaultValue="display" className="w-full">
            <div className="mb-6">
              <TabsList className="inline-flex h-12 items-center justify-start rounded-lg bg-muted p-1 text-muted-foreground overflow-x-auto w-full">
                <TabsTrigger value="display" className="flex items-center gap-2 whitespace-nowrap">Display</TabsTrigger>
                <TabsTrigger value="design" className="flex items-center gap-2 whitespace-nowrap">Design</TabsTrigger>
                <TabsTrigger value="typography" className="flex items-center gap-2 whitespace-nowrap">Typography</TabsTrigger>
                <TabsTrigger value="barcode" className="flex items-center gap-2 whitespace-nowrap">Barcode/QR</TabsTrigger>
                <TabsTrigger value="layout" className="flex items-center gap-2 whitespace-nowrap">Layout</TabsTrigger>
                <TabsTrigger value="border" className="flex items-center gap-2 whitespace-nowrap">Border/Shadow</TabsTrigger>
                <TabsTrigger value="email" className="flex items-center gap-2 whitespace-nowrap">Email</TabsTrigger>
                <TabsTrigger value="security" className="flex items-center gap-2 whitespace-nowrap">Security</TabsTrigger>
                <TabsTrigger value="animation" className="flex items-center gap-2 whitespace-nowrap">Animation</TabsTrigger>
                <TabsTrigger value="advanced" className="flex items-center gap-2 whitespace-nowrap">Advanced</TabsTrigger>
              </TabsList>
            </div>

            {/* Display Options for Coupons */}
            <TabsContent value="display" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Display Options</CardTitle>
                  <CardDescription>Choose what to show on coupons - Toggle 50+ customization features</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { key: 'showBarcode', label: 'Show Barcode', desc: 'Display barcode on coupon' },
                      { key: 'showQRCode', label: 'Show QR Code', desc: 'Display QR code on coupon' },
                      { key: 'showLogo', label: 'Show Logo', desc: 'Display logo on coupon' },
                      { key: 'showCode', label: 'Show Code', desc: 'Display coupon code' },
                      { key: 'showDiscount', label: 'Show Discount', desc: 'Display discount amount' },
                      { key: 'showDescription', label: 'Show Description', desc: 'Display coupon description' },
                      { key: 'showValidDates', label: 'Show Valid Dates', desc: 'Display validity period' },
                      { key: 'showTerms', label: 'Show Terms', desc: 'Display terms and conditions' },
                      { key: 'showMinPurchase', label: 'Show Min Purchase', desc: 'Display minimum purchase requirement' },
                      { key: 'showMaxDiscount', label: 'Show Max Discount', desc: 'Display maximum discount limit' },
                      { key: 'showUsageLimit', label: 'Show Usage Limit', desc: 'Display usage limit' },
                      { key: 'showUsageCount', label: 'Show Usage Count', desc: 'Display current usage count' },
                      { key: 'showCategory', label: 'Show Category', desc: 'Display coupon category' },
                      { key: 'showCompanyName', label: 'Show Company Name', desc: 'Display company name' },
                      { key: 'showCompanyLogo', label: 'Show Company Logo', desc: 'Display company logo' },
                      { key: 'showWatermark', label: 'Show Watermark', desc: 'Display watermark' },
                      { key: 'showSecurityFeatures', label: 'Show Security Features', desc: 'Display security indicators' },
                      { key: 'showCustomerSupport', label: 'Show Customer Support', desc: 'Display support contact' },
                      { key: 'showWebsite', label: 'Show Website', desc: 'Display website URL' },
                      { key: 'showSocialMedia', label: 'Show Social Media', desc: 'Display social links' },
                      { key: 'showRedeemInstructions', label: 'Show Redeem Instructions', desc: 'Display how to use' },
                      { key: 'showPrintButton', label: 'Show Print Button', desc: 'Enable print functionality' },
                      { key: 'showShareButton', label: 'Show Share Button', desc: 'Enable share functionality' },
                      { key: 'showDownloadButton', label: 'Show Download Button', desc: 'Enable download functionality' },
                    ].map(({ key, label, desc }) => (
                      <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <Label className="text-sm font-medium">{label}</Label>
                          <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                        </div>
                        <Switch
                          checked={settings.coupon[key as keyof typeof settings.coupon] as boolean}
                          onCheckedChange={(checked) => setSettings(prev => prev ? {
                            ...prev,
                            coupon: { ...prev.coupon, [key]: checked },
                          } : null)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Design, Barcode, Email, Layout tabs for coupons - similar to gift cards */}
            <TabsContent value="design" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Design Customization</CardTitle>
                  <CardDescription>Customize colors, logos, and backgrounds for coupons</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Similar structure to gift card design tab but for coupons */}
                  <div>
                    <Label>Logo</Label>
                    <div className="space-y-2 mt-2">
                      {settings.coupon.logo ? (
                        <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                          <Image src={settings.coupon.logo} alt="Logo" fill className="object-contain" />
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => setSettings(prev => prev ? {
                              ...prev,
                              coupon: { ...prev.coupon, logo: undefined },
                            } : null)}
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
                        onChange={(e) => handleLogoUpload(e, 'coupon')}
                        disabled={uploadingLogo && uploadingType === 'coupon'}
                        className="cursor-pointer"
                      />
                      {uploadingLogo && uploadingType === 'coupon' && (
                        <div className="space-y-2 mt-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>
                              {uploadStage === 'compressing' && 'Compressing image...'}
                              {uploadStage === 'uploading' && 'Uploading to server...'}
                              {uploadStage === 'complete' && 'Upload complete!'}
                            </span>
                          </div>
                          <Progress value={uploadProgress} className="h-2" />
                          <p className="text-xs text-muted-foreground">{uploadProgress}%</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: 'backgroundColor', label: 'Background Color' },
                      { key: 'textColor', label: 'Text Color' },
                      { key: 'accentColor', label: 'Accent Color' },
                      { key: 'codeColor', label: 'Code Color' },
                      { key: 'discountColor', label: 'Discount Color' },
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <Label>{label}</Label>
                        <div className="flex gap-2 mt-2">
                          <Input
                            type="color"
                            value={settings.coupon[key as keyof typeof settings.coupon] as string}
                            onChange={(e) => setSettings(prev => prev ? {
                              ...prev,
                              coupon: { ...prev.coupon, [key]: e.target.value },
                            } : null)}
                            className="w-20 h-10"
                          />
                          <Input
                            type="text"
                            value={settings.coupon[key as keyof typeof settings.coupon] as string}
                            onChange={(e) => setSettings(prev => prev ? {
                              ...prev,
                              coupon: { ...prev.coupon, [key]: e.target.value },
                            } : null)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Barcode, Email, Layout tabs - similar structure */}
            <TabsContent value="barcode" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Barcode & QR Code Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Similar to gift card barcode settings */}
                  <div>
                    <Label>Barcode Format</Label>
                    <Select
                      value={settings.coupon.barcodeFormat}
                      onValueChange={(value: 'Code128' | 'Code39' | 'EAN13' | 'QR') => setSettings(prev => prev ? {
                        ...prev,
                        coupon: { ...prev.coupon, barcodeFormat: value },
                      } : null)}
                    >
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Code128">Code 128</SelectItem>
                        <SelectItem value="Code39">Code 39</SelectItem>
                        <SelectItem value="EAN13">EAN-13</SelectItem>
                        <SelectItem value="QR">QR Code</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {/* Add more barcode settings similar to gift cards */}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="email" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Email Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Similar to gift card email settings */}
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Email Delivery</Label>
                    </div>
                    <Switch
                      checked={settings.coupon.emailEnabled}
                      onCheckedChange={(checked) => setSettings(prev => prev ? {
                        ...prev,
                        coupon: { ...prev.coupon, emailEnabled: checked },
                      } : null)}
                    />
                  </div>
                  {/* Add email theme selection similar to gift cards */}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="layout" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Layout Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Similar to gift card layout settings */}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}

