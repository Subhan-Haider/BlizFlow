'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import customBrandingService, { BrandingSettings } from '@/services/customBrandingService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Palette, Upload, Save, Eye } from 'lucide-react';

export default function BrandingPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<BrandingSettings>({
    invoiceTemplate: 'default',
    dashboardTheme: 'light',
    showLogoOnInvoice: true,
    showCompanyInfo: true,
    watermarkOpacity: 0.1,
    updatedAt: new Date(),
  });

  useEffect(() => {
    if (user) {
      loadBrandingSettings();
    }
  }, [user]);

  const loadBrandingSettings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const brandingSettings = await customBrandingService.getBrandingSettings(user.uid);
      if (brandingSettings) {
        setSettings(brandingSettings);
      }
    } catch (error) {
      console.error('Error loading branding settings:', error);
      toast.error('Failed to load branding settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const result = await customBrandingService.saveBrandingSettings(user.uid, settings);
      if (result.success) {
        toast.success('Branding settings saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save settings');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!user) return;
    try {
      const result = await customBrandingService.uploadLogo(user.uid, file);
      if (result.success && result.logoUrl) {
        setSettings({ ...settings, logoUrl: result.logoUrl });
        toast.success('Logo uploaded successfully!');
      } else {
        toast.error(result.error || 'Failed to upload logo');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload logo');
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Custom Branding</h1>
          <p className="text-gray-600 mt-1">Customize how your invoices and dashboard appear</p>
        </div>

        <div className="space-y-6">
          {/* Logo Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Company Logo
              </CardTitle>
              <CardDescription>Upload your company logo for invoices</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {settings.logoUrl && (
                <div className="flex items-center gap-4">
                  <img
                    src={settings.logoUrl}
                    alt="Company Logo"
                    className="h-20 w-auto object-contain border rounded p-2"
                  />
                  <Button
                    variant="outline"
                    onClick={() => setSettings({ ...settings, logoUrl: undefined })}
                  >
                    Remove Logo
                  </Button>
                </div>
              )}
              <div>
                <Label htmlFor="logo-upload">Upload Logo</Label>
                <Input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Recommended: PNG or SVG, transparent background, max 2MB
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="show-logo"
                  checked={settings.showLogoOnInvoice !== false}
                  onChange={(e) =>
                    setSettings({ ...settings, showLogoOnInvoice: e.target.checked })
                  }
                  className="h-4 w-4"
                />
                <Label htmlFor="show-logo" className="cursor-pointer">
                  Show logo on invoices
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Colors */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Colors
              </CardTitle>
              <CardDescription>Customize your brand colors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="primary-color">Primary Color</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="primary-color"
                      type="color"
                      value={settings.primaryColor || '#667eea'}
                      onChange={(e) =>
                        setSettings({ ...settings, primaryColor: e.target.value })
                      }
                      className="w-20 h-10"
                    />
                    <Input
                      type="text"
                      value={settings.primaryColor || '#667eea'}
                      onChange={(e) =>
                        setSettings({ ...settings, primaryColor: e.target.value })
                      }
                      placeholder="#667eea"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="secondary-color">Secondary Color</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="secondary-color"
                      type="color"
                      value={settings.secondaryColor || '#764ba2'}
                      onChange={(e) =>
                        setSettings({ ...settings, secondaryColor: e.target.value })
                      }
                      className="w-20 h-10"
                    />
                    <Input
                      type="text"
                      value={settings.secondaryColor || '#764ba2'}
                      onChange={(e) =>
                        setSettings({ ...settings, secondaryColor: e.target.value })
                      }
                      placeholder="#764ba2"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Invoice Template */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Template</CardTitle>
              <CardDescription>Choose your invoice design style</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {['default', 'modern', 'minimal', 'professional'].map((template) => (
                  <button
                    key={template}
                    onClick={() =>
                      setSettings({ ...settings, invoiceTemplate: template as any })
                    }
                    className={`p-4 border-2 rounded-lg text-center transition-all ${
                      settings.invoiceTemplate === template
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div
                      className="h-16 rounded mb-2"
                      style={{
                        backgroundColor:
                          customBrandingService.getInvoiceTemplateStyles(template).headerBg,
                      }}
                    />
                    <p className="text-sm font-semibold capitalize">{template}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Dashboard Theme */}
          <Card>
            <CardHeader>
              <CardTitle>Dashboard Theme</CardTitle>
              <CardDescription>Choose your preferred theme</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                {['light', 'dark', 'auto'].map((theme) => (
                  <button
                    key={theme}
                    onClick={() =>
                      setSettings({ ...settings, dashboardTheme: theme as any })
                    }
                    className={`px-6 py-3 border-2 rounded-lg capitalize transition-all ${
                      settings.dashboardTheme === theme
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Company Information */}
          <Card>
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
              <CardDescription>Display on invoices</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="show-company-info"
                  checked={settings.showCompanyInfo !== false}
                  onChange={(e) =>
                    setSettings({ ...settings, showCompanyInfo: e.target.checked })
                  }
                  className="h-4 w-4"
                />
                <Label htmlFor="show-company-info" className="cursor-pointer">
                  Show company information on invoices
                </Label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="company-name">Company Name</Label>
                  <Input
                    id="company-name"
                    value={settings.companyName || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, companyName: e.target.value })
                    }
                    placeholder="Your Company Name"
                  />
                </div>
                <div>
                  <Label htmlFor="company-email">Company Email</Label>
                  <Input
                    id="company-email"
                    type="email"
                    value={settings.companyEmail || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, companyEmail: e.target.value })
                    }
                    placeholder="company@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="company-phone">Company Phone</Label>
                  <Input
                    id="company-phone"
                    value={settings.companyPhone || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, companyPhone: e.target.value })
                    }
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div>
                  <Label htmlFor="company-website">Company Website</Label>
                  <Input
                    id="company-website"
                    value={settings.companyWebsite || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, companyWebsite: e.target.value })
                    }
                    placeholder="https://example.com"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="company-address">Company Address</Label>
                <Textarea
                  id="company-address"
                  value={settings.companyAddress || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, companyAddress: e.target.value })
                  }
                  placeholder="123 Main St, City, State, ZIP"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Invoice Customization */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Customization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="invoice-header">Invoice Header (Optional)</Label>
                <Textarea
                  id="invoice-header"
                  value={settings.invoiceHeader || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, invoiceHeader: e.target.value })
                  }
                  placeholder="Custom header text or HTML"
                  rows={2}
                />
              </div>
              <div>
                <Label htmlFor="invoice-footer">Invoice Footer (Optional)</Label>
                <Textarea
                  id="invoice-footer"
                  value={settings.invoiceFooter || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, invoiceFooter: e.target.value })
                  }
                  placeholder="Custom footer text or HTML"
                  rows={2}
                />
              </div>
              <div>
                <Label htmlFor="watermark">Watermark Text (Optional)</Label>
                <Input
                  id="watermark"
                  value={settings.watermark || ''}
                  onChange={(e) =>
                    setSettings({ ...settings, watermark: e.target.value })
                  }
                  placeholder="DRAFT, PAID, etc."
                />
                {settings.watermark && (
                  <div className="mt-2">
                    <Label htmlFor="watermark-opacity">Watermark Opacity</Label>
                    <Input
                      id="watermark-opacity"
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={settings.watermarkOpacity || 0.1}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          watermarkOpacity: parseFloat(e.target.value),
                        })
                      }
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500">
                      Opacity: {(settings.watermarkOpacity || 0.1) * 100}%
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
              {saving ? (
                'Saving...'
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Settings
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

