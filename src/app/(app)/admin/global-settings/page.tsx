'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Globe, Save, Upload, Palette, DollarSign, CreditCard, Bell, Mail, Languages, Clock, Plus, Trash2, Moon, Sun, Monitor, Type, Zap } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import globalSettingsService from '@/services/globalSettingsService';
import { uploadImage } from '@/lib/utils/imageUpload';

export default function GlobalSettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('branding');

  const [branding, setBranding] = useState({
    appName: 'Invoice System',
    logoUrl: '',
    primaryColor: '#007bff',
    secondaryColor: '#6c757d',
    accentColor: '#28a745',
    faviconUrl: '',
  });

  const [currency, setCurrency] = useState({
    defaultCurrency: 'USD',
    currencySymbol: '$',
    currencyPosition: 'before' as 'before' | 'after',
    decimalPlaces: 2,
    thousandSeparator: ',',
    decimalSeparator: '.',
  });

  const [tax, setTax] = useState({
    defaultTaxRate: 10,
    taxName: 'Tax',
    enableTax: true,
    taxInclusive: false,
    taxRules: [] as Array<{ id: string; name: string; rate: number; country?: string }>,
  });

  const [paymentGateways, setPaymentGateways] = useState({
    stripe: {
      enabled: false,
      publishableKey: '',
      secretKey: '',
      webhookSecret: '',
    },
    paypal: {
      enabled: false,
      clientId: '',
      clientSecret: '',
      mode: 'sandbox' as 'sandbox' | 'live',
    },
  });

  const [webhooks, setWebhooks] = useState({
    enabled: true,
    secret: '',
    endpoints: [] as Array<{ id: string; url: string; events: string[]; enabled: boolean }>,
  });

  const [templates, setTemplates] = useState({
    emailTemplates: {
      invoice: '',
      welcome: '',
      passwordReset: '',
      orderConfirmation: '',
    },
    notificationTemplates: {
      newOrder: '',
      paymentReceived: '',
      lowStock: '',
    },
  });

  const [localization, setLocalization] = useState({
    defaultLanguage: 'en',
    defaultTimezone: 'UTC',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h' as '12h' | '24h',
    supportedLanguages: ['en', 'es', 'fr', 'de', 'zh'] as string[],
  });

  const [appearance, setAppearance] = useState({
    defaultTheme: 'light' as 'light' | 'dark' | 'system',
    defaultFontSize: 'medium' as 'small' | 'medium' | 'large',
    defaultColorScheme: 'default' as 'default' | 'blue' | 'green' | 'purple',
    allowUserOverride: true,
    // Admin UI/UX Controls
    disableAnimations: false,
    disableEffects: false,
    disableTransitions: false,
    disableHoverEffects: false,
    disableButtonAnimations: false,
    disableCardAnimations: false,
    disableLoadingAnimations: false,
    disableScrollAnimations: false,
    forceMinimalUI: false,
  });

  // Apply global theme functions
  const applyGlobalTheme = (theme: 'light' | 'dark' | 'system') => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const applyGlobalFontSize = (fontSize: 'small' | 'medium' | 'large') => {
    const root = document.documentElement;
    root.classList.remove('font-size-small', 'font-size-medium', 'font-size-large');
    root.classList.add(`font-size-${fontSize}`);
  };

  const applyGlobalColorScheme = (scheme: 'default' | 'blue' | 'green' | 'purple') => {
    const root = document.documentElement;
    root.classList.remove('color-scheme-default', 'color-scheme-blue', 'color-scheme-green', 'color-scheme-purple');
    root.classList.add(`color-scheme-${scheme}`);

    const colorSchemes = {
      default: {
        '--primary': '221.2 83.2% 53.3%',
        '--primary-foreground': '210 40% 98%',
      },
      blue: {
        '--primary': '217.2 91.2% 59.8%',
        '--primary-foreground': '210 40% 98%',
      },
      green: {
        '--primary': '142.1 76.2% 36.3%',
        '--primary-foreground': '210 40% 98%',
      },
      purple: {
        '--primary': '262.1 83.3% 57.8%',
        '--primary-foreground': '210 40% 98%',
      },
    };

    const colors = colorSchemes[scheme];
    Object.entries(colors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  };

  // Apply UI/UX Controls
  const applyUIUXControls = (appearanceSettings: any) => {
    const root = document.documentElement;

    if (appearanceSettings?.disableAnimations) {
      root.classList.add('admin-disable-animations');
      root.style.setProperty('--animation-speed', '0s');
    } else {
      root.classList.remove('admin-disable-animations');
    }

    if (appearanceSettings?.disableEffects) {
      root.classList.add('admin-disable-effects');
    } else {
      root.classList.remove('admin-disable-effects');
    }

    if (appearanceSettings?.disableTransitions) {
      root.classList.add('admin-disable-transitions');
      root.style.setProperty('transition-duration', '0s');
    } else {
      root.classList.remove('admin-disable-transitions');
    }

    if (appearanceSettings?.disableHoverEffects) {
      root.classList.add('admin-disable-hover');
    } else {
      root.classList.remove('admin-disable-hover');
    }

    if (appearanceSettings?.forceMinimalUI) {
      root.classList.add('admin-minimal-ui');
    } else {
      root.classList.remove('admin-minimal-ui');
    }
  };

  useEffect(() => {
    const unsubscribe = globalSettingsService.subscribe((settings) => {
      if (settings.branding) setBranding(settings.branding);
      if (settings.appearance) setAppearance(settings.appearance);
      if (settings.currency) setCurrency(settings.currency);
      if (settings.tax) setTax(settings.tax);
      if (settings.paymentGateways) setPaymentGateways(settings.paymentGateways);
      if (settings.webhooks) setWebhooks(settings.webhooks);
      if (settings.templates) setTemplates(settings.templates);
      if (settings.localization) setLocalization(settings.localization);
      if (settings.appearance) {
        applyUIUXControls(settings.appearance);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const loadSettings = async () => {
    // Handled by globalSettingsService subscription
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await globalSettingsService.saveSettings({
        branding,
        appearance,
        currency,
        tax,
        paymentGateways,
        webhooks,
        templates,
        localization,
      });

      toast.success('Global settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!user) {
      toast.error('You must be signed in to upload files');
      return;
    }

    try {
      const result = await uploadImage(file, {
        path: `branding/${user.uid}/`,
        fileName: `logo_${Date.now()}.${file.name.split('.').pop()}`,
      });

      if (result.success && result.url) {
        setBranding({ ...branding, logoUrl: result.url });
        toast.success(`Logo uploaded to ${result.storageProvider}`);
      } else {
        toast.error(result.error || 'Failed to upload logo');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload logo');
    }
  };

  const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!user) {
      toast.error('You must be signed in to upload files');
      return;
    }

    try {
      const result = await uploadImage(file, {
        path: `branding/${user.uid}/`,
        fileName: `favicon_${Date.now()}.${file.name.split('.').pop()}`,
      });

      if (result.success && result.url) {
        setBranding({ ...branding, faviconUrl: result.url });
        toast.success(`Favicon uploaded to ${result.storageProvider}`);
      } else {
        toast.error(result.error || 'Failed to upload favicon');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload favicon');
    }
  };

  const addTaxRule = () => {
    setTax(prev => ({
      ...prev,
      taxRules: [...prev.taxRules, { id: Date.now().toString(), name: '', rate: 0 }],
    }));
  };

  const removeTaxRule = (id: string) => {
    setTax(prev => ({
      ...prev,
      taxRules: prev.taxRules.filter(rule => rule.id !== id),
    }));
  };

  const updateTaxRule = (id: string, field: string, value: any) => {
    setTax(prev => ({
      ...prev,
      taxRules: prev.taxRules.map(rule =>
        rule.id === id ? { ...rule, [field]: value } : rule
      ),
    }));
  };

  const addWebhookEndpoint = () => {
    setWebhooks(prev => ({
      ...prev,
      endpoints: [...prev.endpoints, { id: Date.now().toString(), url: '', events: [], enabled: true }],
    }));
  };

  const removeWebhookEndpoint = (id: string) => {
    setWebhooks(prev => ({
      ...prev,
      endpoints: prev.endpoints.filter(endpoint => endpoint.id !== id),
    }));
  };

  const updateWebhookEndpoint = (id: string, field: string, value: any) => {
    setWebhooks(prev => ({
      ...prev,
      endpoints: prev.endpoints.map(endpoint =>
        endpoint.id === id ? { ...endpoint, [field]: value } : endpoint
      ),
    }));
  };

  const toggleWebhookEvent = (endpointId: string, event: string) => {
    setWebhooks(prev => ({
      ...prev,
      endpoints: prev.endpoints.map(endpoint => {
        if (endpoint.id === endpointId) {
          const events = endpoint.events.includes(event)
            ? endpoint.events.filter(e => e !== event)
            : [...endpoint.events, event];
          return { ...endpoint, events };
        }
        return endpoint;
      }),
    }));
  };

  const availableWebhookEvents = [
    'user.created',
    'user.updated',
    'invoice.created',
    'invoice.paid',
    'invoice.overdue',
    'payment.received',
    'subscription.created',
    'subscription.cancelled',
  ];

  const tabs = [
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'appearance', label: 'Appearance', icon: Type },
    { id: 'currency', label: 'Currency & Tax', icon: DollarSign },
    { id: 'payments', label: 'Payment Gateways', icon: CreditCard },
    { id: 'webhooks', label: 'Webhooks', icon: Globe },
    { id: 'templates', label: 'Templates', icon: Mail },
    { id: 'localization', label: 'Localization', icon: Languages },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Globe className="h-10 w-10 text-blue-600" />
              Global App Settings
            </h1>
            <p className="text-gray-600 mt-2">Configure global application settings</p>
          </div>
          <Button onClick={saveSettings} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save All Settings'}
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Branding Tab */}
        {activeTab === 'branding' && (
          <Card>
            <CardHeader>
              <CardTitle>Branding</CardTitle>
              <CardDescription>Customize app appearance and branding</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>App Name</Label>
                <Input
                  value={branding.appName}
                  onChange={(e) => setBranding({ ...branding, appName: e.target.value })}
                  placeholder="Your App Name"
                />
              </div>
              <div>
                <Label>Logo URL</Label>
                <div className="flex gap-2">
                  <Input
                    value={branding.logoUrl}
                    onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
                    placeholder="https://example.com/logo.svg"
                  />
                  <div className="relative">
                    <input
                      type="file"
                      id="logo-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleLogoUpload}
                    />
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => document.getElementById('logo-upload')?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                  </div>
                </div>
              </div>
              <div>
                <Label>Favicon URL</Label>
                <div className="flex gap-2">
                  <Input
                    value={branding.faviconUrl}
                    onChange={(e) => setBranding({ ...branding, faviconUrl: e.target.value })}
                    placeholder="https://example.com/favicon.ico"
                  />
                  <div className="relative">
                    <input
                      type="file"
                      id="favicon-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleFaviconUpload}
                    />
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => document.getElementById('favicon-upload')?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Primary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={branding.primaryColor}
                      onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={branding.primaryColor}
                      onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                      placeholder="#007bff"
                    />
                  </div>
                </div>
                <div>
                  <Label>Secondary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={branding.secondaryColor}
                      onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={branding.secondaryColor}
                      onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                      placeholder="#6c757d"
                    />
                  </div>
                </div>
                <div>
                  <Label>Accent Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={branding.accentColor}
                      onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={branding.accentColor}
                      onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
                      placeholder="#28a745"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Appearance Tab */}
        {activeTab === 'appearance' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Type className="h-5 w-5" />
                Global Appearance Settings
              </CardTitle>
              <CardDescription>
                Set default theme, font size, and color scheme for all users. Users can override these if allowed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="default-theme">Default Theme</Label>
                  <Select
                    value={appearance.defaultTheme}
                    onValueChange={(value: 'light' | 'dark' | 'system') => {
                      setAppearance({ ...appearance, defaultTheme: value });
                      applyGlobalTheme(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2">
                          <Sun className="h-4 w-4" />
                          Light
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2">
                          <Moon className="h-4 w-4" />
                          Dark
                        </div>
                      </SelectItem>
                      <SelectItem value="system">
                        <div className="flex items-center gap-2">
                          <Monitor className="h-4 w-4" />
                          System
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    This theme will be applied to all users by default
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="default-font-size">Default Font Size</Label>
                  <Select
                    value={appearance.defaultFontSize}
                    onValueChange={(value: 'small' | 'medium' | 'large') => {
                      setAppearance({ ...appearance, defaultFontSize: value });
                      applyGlobalFontSize(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small (14px)</SelectItem>
                      <SelectItem value="medium">Medium (16px)</SelectItem>
                      <SelectItem value="large">Large (18px)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    This font size will be applied to all users by default
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="default-color-scheme">Default Color Scheme</Label>
                  <Select
                    value={appearance.defaultColorScheme}
                    onValueChange={(value: 'default' | 'blue' | 'green' | 'purple') => {
                      setAppearance({ ...appearance, defaultColorScheme: value });
                      applyGlobalColorScheme(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="blue">Blue</SelectItem>
                      <SelectItem value="green">Green</SelectItem>
                      <SelectItem value="purple">Purple</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    This color scheme will be applied to all users by default
                  </p>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-0.5">
                    <Label htmlFor="allow-user-override">Allow User Override</Label>
                    <p className="text-xs text-muted-foreground">
                      Let users customize their own theme, font size, and color scheme
                    </p>
                  </div>
                  <Switch
                    id="allow-user-override"
                    checked={appearance.allowUserOverride}
                    onCheckedChange={(checked) => setAppearance({ ...appearance, allowUserOverride: checked })}
                  />
                </div>
              </div>

              {/* Admin UI/UX Controls */}
              <div className="mt-8 pt-8 border-t space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    UI/UX Controls
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Control animations, effects, and visual enhancements globally for all users
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable All Animations</Label>
                      <p className="text-xs text-muted-foreground">
                        Turn off all UI animations globally
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableAnimations}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableAnimations: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Visual Effects</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove shadows, glows, and effects
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableEffects}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableEffects: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Transitions</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove all CSS transitions
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableTransitions}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableTransitions: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Hover Effects</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove hover animations and effects
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableHoverEffects}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableHoverEffects: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Button Animations</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove button hover/click animations
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableButtonAnimations}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableButtonAnimations: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Card Animations</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove card hover and entrance animations
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableCardAnimations}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableCardAnimations: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Loading Animations</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove spinner and loading animations
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableLoadingAnimations}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableLoadingAnimations: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label>Disable Scroll Animations</Label>
                      <p className="text-xs text-muted-foreground">
                        Remove scroll-triggered animations
                      </p>
                    </div>
                    <Switch
                      checked={appearance.disableScrollAnimations}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, disableScrollAnimations: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors md:col-span-2">
                    <div className="space-y-0.5">
                      <Label>Force Minimal UI</Label>
                      <p className="text-xs text-muted-foreground">
                        Enable minimal UI mode (removes all decorative elements)
                      </p>
                    </div>
                    <Switch
                      checked={appearance.forceMinimalUI}
                      onCheckedChange={(checked) => {
                        const updated = { ...appearance, forceMinimalUI: checked };
                        setAppearance(updated);
                        applyUIUXControls(updated);
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Currency & Tax Tab */}
        {activeTab === 'currency' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Currency Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Default Currency</Label>
                    <select
                      value={currency.defaultCurrency}
                      onChange={(e) => setCurrency({ ...currency, defaultCurrency: e.target.value })}
                      className="w-full px-3 py-2 border rounded-md"
                      aria-label="Default Currency"
                    >
                      <option value="USD">USD - US Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                      <option value="JPY">JPY - Japanese Yen</option>
                      <option value="CAD">CAD - Canadian Dollar</option>
                      <option value="AUD">AUD - Australian Dollar</option>
                      <option value="INR">INR - Indian Rupee</option>
                      <option value="PKR">PKR - Pakistani Rupee</option>
                    </select>
                  </div>
                  <div>
                    <Label>Currency Symbol</Label>
                    <Input
                      value={currency.currencySymbol}
                      onChange={(e) => setCurrency({ ...currency, currencySymbol: e.target.value })}
                      placeholder="$"
                    />
                  </div>
                  <div>
                    <Label>Currency Position</Label>
                    <select
                      value={currency.currencyPosition}
                      onChange={(e) => setCurrency({ ...currency, currencyPosition: e.target.value as any })}
                      className="w-full px-3 py-2 border rounded-md"
                      aria-label="Currency Position"
                    >
                      <option value="before">Before amount ($100)</option>
                      <option value="after">After amount (100$)</option>
                    </select>
                  </div>
                  <div>
                    <Label>Decimal Places</Label>
                    <Input
                      type="number"
                      value={currency.decimalPlaces}
                      onChange={(e) => setCurrency({ ...currency, decimalPlaces: parseInt(e.target.value) || 2 })}
                      min="0"
                      max="4"
                    />
                  </div>
                  <div>
                    <Label>Thousand Separator</Label>
                    <Input
                      value={currency.thousandSeparator}
                      onChange={(e) => setCurrency({ ...currency, thousandSeparator: e.target.value })}
                      placeholder=","
                      maxLength={1}
                    />
                  </div>
                  <div>
                    <Label>Decimal Separator</Label>
                    <Input
                      value={currency.decimalSeparator}
                      onChange={(e) => setCurrency({ ...currency, decimalSeparator: e.target.value })}
                      placeholder="."
                      maxLength={1}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tax Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Enable Tax</Label>
                    <p className="text-sm text-gray-500">Enable tax calculation for invoices</p>
                  </div>
                  <Switch
                    checked={tax.enableTax}
                    onCheckedChange={(checked) => setTax({ ...tax, enableTax: checked })}
                  />
                </div>
                {tax.enableTax && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Default Tax Rate (%)</Label>
                        <Input
                          type="number"
                          value={tax.defaultTaxRate}
                          onChange={(e) => setTax({ ...tax, defaultTaxRate: parseFloat(e.target.value) || 0 })}
                          min="0"
                          max="100"
                          step="0.01"
                        />
                      </div>
                      <div>
                        <Label>Tax Name</Label>
                        <Input
                          value={tax.taxName}
                          onChange={(e) => setTax({ ...tax, taxName: e.target.value })}
                          placeholder="Tax / VAT / GST"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Tax Inclusive Pricing</Label>
                        <p className="text-sm text-gray-500">Include tax in displayed prices</p>
                      </div>
                      <Switch
                        checked={tax.taxInclusive}
                        onCheckedChange={(checked) => setTax({ ...tax, taxInclusive: checked })}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label>Tax Rules</Label>
                        <Button type="button" variant="outline" size="sm" onClick={addTaxRule}>
                          <Plus className="h-4 w-4 mr-1" />
                          Add Rule
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {tax.taxRules.map((rule) => (
                          <div key={rule.id} className="flex gap-2 items-end">
                            <Input
                              placeholder="Rule name"
                              value={rule.name}
                              onChange={(e) => updateTaxRule(rule.id, 'name', e.target.value)}
                              className="flex-1"
                            />
                            <Input
                              type="number"
                              placeholder="Rate %"
                              value={rule.rate}
                              onChange={(e) => updateTaxRule(rule.id, 'rate', parseFloat(e.target.value) || 0)}
                              className="w-24"
                              min="0"
                              max="100"
                              step="0.01"
                            />
                            <Input
                              placeholder="Country (optional)"
                              value={rule.country || ''}
                              onChange={(e) => updateTaxRule(rule.id, 'country', e.target.value)}
                              className="w-32"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeTaxRule(rule.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Payment Gateways Tab */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Stripe Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Enable Stripe</Label>
                    <p className="text-sm text-gray-500">Enable Stripe payment processing</p>
                  </div>
                  <Switch
                    checked={paymentGateways.stripe.enabled}
                    onCheckedChange={(checked) => setPaymentGateways({
                      ...paymentGateways,
                      stripe: { ...paymentGateways.stripe, enabled: checked },
                    })}
                  />
                </div>
                {paymentGateways.stripe.enabled && (
                  <>
                    <div>
                      <Label>Publishable Key</Label>
                      <Input
                        type="password"
                        value={paymentGateways.stripe.publishableKey}
                        onChange={(e) => setPaymentGateways({
                          ...paymentGateways,
                          stripe: { ...paymentGateways.stripe, publishableKey: e.target.value },
                        })}
                        placeholder="pk_test_..."
                      />
                    </div>
                    <div>
                      <Label>Secret Key</Label>
                      <Input
                        type="password"
                        value={paymentGateways.stripe.secretKey}
                        onChange={(e) => setPaymentGateways({
                          ...paymentGateways,
                          stripe: { ...paymentGateways.stripe, secretKey: e.target.value },
                        })}
                        placeholder="sk_test_..."
                      />
                    </div>
                    <div>
                      <Label>Webhook Secret</Label>
                      <Input
                        type="password"
                        value={paymentGateways.stripe.webhookSecret}
                        onChange={(e) => setPaymentGateways({
                          ...paymentGateways,
                          stripe: { ...paymentGateways.stripe, webhookSecret: e.target.value },
                        })}
                        placeholder="whsec_..."
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>PayPal Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Enable PayPal</Label>
                    <p className="text-sm text-gray-500">Enable PayPal payment processing</p>
                  </div>
                  <Switch
                    checked={paymentGateways.paypal.enabled}
                    onCheckedChange={(checked) => setPaymentGateways({
                      ...paymentGateways,
                      paypal: { ...paymentGateways.paypal, enabled: checked },
                    })}
                  />
                </div>
                {paymentGateways.paypal.enabled && (
                  <>
                    <div>
                      <Label>Client ID</Label>
                      <Input
                        type="password"
                        value={paymentGateways.paypal.clientId}
                        onChange={(e) => setPaymentGateways({
                          ...paymentGateways,
                          paypal: { ...paymentGateways.paypal, clientId: e.target.value },
                        })}
                        placeholder="PayPal Client ID"
                      />
                    </div>
                    <div>
                      <Label>Client Secret</Label>
                      <Input
                        type="password"
                        value={paymentGateways.paypal.clientSecret}
                        onChange={(e) => setPaymentGateways({
                          ...paymentGateways,
                          paypal: { ...paymentGateways.paypal, clientSecret: e.target.value },
                        })}
                        placeholder="PayPal Client Secret"
                      />
                    </div>
                    <div>
                      <Label>Mode</Label>
                      <select
                        value={paymentGateways.paypal.mode}
                        onChange={(e) => setPaymentGateways({
                          ...paymentGateways,
                          paypal: { ...paymentGateways.paypal, mode: e.target.value as any },
                        })}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        <option value="sandbox">Sandbox (Testing)</option>
                        <option value="live">Live (Production)</option>
                      </select>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Webhooks Tab */}
        {activeTab === 'webhooks' && (
          <Card>
            <CardHeader>
              <CardTitle>Webhook Configuration</CardTitle>
              <CardDescription>Manage webhook endpoints and events</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Webhooks</Label>
                  <p className="text-sm text-gray-500">Enable webhook notifications</p>
                </div>
                <Switch
                  checked={webhooks.enabled}
                  onCheckedChange={(checked) => setWebhooks({ ...webhooks, enabled: checked })}
                />
              </div>
              <div>
                <Label>Webhook Secret</Label>
                <Input
                  type="password"
                  value={webhooks.secret}
                  onChange={(e) => setWebhooks({ ...webhooks, secret: e.target.value })}
                  placeholder="Secret key for webhook verification"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Webhook Endpoints</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addWebhookEndpoint}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Endpoint
                  </Button>
                </div>
                <div className="space-y-4">
                  {webhooks.endpoints.map((endpoint) => (
                    <div key={endpoint.id} className="p-4 border rounded-lg space-y-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="https://example.com/webhook"
                          value={endpoint.url}
                          onChange={(e) => updateWebhookEndpoint(endpoint.id, 'url', e.target.value)}
                          className="flex-1"
                        />
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={endpoint.enabled}
                            onCheckedChange={(checked) => updateWebhookEndpoint(endpoint.id, 'enabled', checked)}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeWebhookEndpoint(endpoint.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm">Events</Label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                          {availableWebhookEvents.map(event => (
                            <label key={event} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={endpoint.events.includes(event)}
                                onChange={() => toggleWebhookEvent(endpoint.id, event)}
                                className="h-4 w-4"
                              />
                              <span className="text-xs">{event}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Templates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Invoice Email Template</Label>
                  <Textarea
                    value={templates.emailTemplates.invoice}
                    onChange={(e) => setTemplates({
                      ...templates,
                      emailTemplates: { ...templates.emailTemplates, invoice: e.target.value },
                    })}
                    placeholder="Email template for invoices..."
                    rows={6}
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Use {'{{invoiceNumber}}'}, {'{{customerName}}'}, {'{{total}}'} for variables
                  </p>
                </div>
                <div>
                  <Label>Welcome Email Template</Label>
                  <Textarea
                    value={templates.emailTemplates.welcome}
                    onChange={(e) => setTemplates({
                      ...templates,
                      emailTemplates: { ...templates.emailTemplates, welcome: e.target.value },
                    })}
                    placeholder="Welcome email template..."
                    rows={6}
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <Label>Password Reset Template</Label>
                  <Textarea
                    value={templates.emailTemplates.passwordReset}
                    onChange={(e) => setTemplates({
                      ...templates,
                      emailTemplates: { ...templates.emailTemplates, passwordReset: e.target.value },
                    })}
                    placeholder="Password reset email template..."
                    rows={6}
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <Label>Order Confirmation Template</Label>
                  <Textarea
                    value={templates.emailTemplates.orderConfirmation}
                    onChange={(e) => setTemplates({
                      ...templates,
                      emailTemplates: { ...templates.emailTemplates, orderConfirmation: e.target.value },
                    })}
                    placeholder="Order confirmation email template..."
                    rows={6}
                    className="font-mono text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notification Templates</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>New Order Notification</Label>
                  <Textarea
                    value={templates.notificationTemplates.newOrder}
                    onChange={(e) => setTemplates({
                      ...templates,
                      notificationTemplates: { ...templates.notificationTemplates, newOrder: e.target.value },
                    })}
                    placeholder="New order notification template..."
                    rows={4}
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <Label>Payment Received Notification</Label>
                  <Textarea
                    value={templates.notificationTemplates.paymentReceived}
                    onChange={(e) => setTemplates({
                      ...templates,
                      notificationTemplates: { ...templates.notificationTemplates, paymentReceived: e.target.value },
                    })}
                    placeholder="Payment received notification template..."
                    rows={4}
                    className="font-mono text-sm"
                  />
                </div>
                <div>
                  <Label>Low Stock Notification</Label>
                  <Textarea
                    value={templates.notificationTemplates.lowStock}
                    onChange={(e) => setTemplates({
                      ...templates,
                      notificationTemplates: { ...templates.notificationTemplates, lowStock: e.target.value },
                    })}
                    placeholder="Low stock notification template..."
                    rows={4}
                    className="font-mono text-sm"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Localization Tab */}
        {activeTab === 'localization' && (
          <Card>
            <CardHeader>
              <CardTitle>Localization Settings</CardTitle>
              <CardDescription>Configure language, timezone, and date/time formats</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Default Language</Label>
                  <select
                    value={localization.defaultLanguage}
                    onChange={(e) => setLocalization({ ...localization, defaultLanguage: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="zh">Chinese</option>
                    <option value="ja">Japanese</option>
                    <option value="pt">Portuguese</option>
                    <option value="ru">Russian</option>
                  </select>
                </div>
                <div>
                  <Label>Default Timezone</Label>
                  <select
                    value={localization.defaultTimezone}
                    onChange={(e) => setLocalization({ ...localization, defaultTimezone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Chicago">Central Time (CT)</option>
                    <option value="America/Denver">Mountain Time (MT)</option>
                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                    <option value="Europe/London">London (GMT)</option>
                    <option value="Europe/Paris">Paris (CET)</option>
                    <option value="Asia/Tokyo">Tokyo (JST)</option>
                    <option value="Asia/Shanghai">Shanghai (CST)</option>
                    <option value="Asia/Dubai">Dubai (GST)</option>
                  </select>
                </div>
                <div>
                  <Label>Date Format</Label>
                  <select
                    value={localization.dateFormat}
                    onChange={(e) => setLocalization({ ...localization, dateFormat: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="DD MMM YYYY">DD MMM YYYY</option>
                    <option value="MMMM DD, YYYY">MMMM DD, YYYY</option>
                  </select>
                </div>
                <div>
                  <Label>Time Format</Label>
                  <select
                    value={localization.timeFormat}
                    onChange={(e) => setLocalization({ ...localization, timeFormat: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="12h">12-hour (AM/PM)</option>
                    <option value="24h">24-hour</option>
                  </select>
                </div>
              </div>
              <div>
                <Label>Supported Languages</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {localization.supportedLanguages.map(lang => (
                    <span key={lang} className="px-3 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                      {lang}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Add/remove languages in code configuration
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

