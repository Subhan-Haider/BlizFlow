'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Palette, Moon, Sun, Monitor,
  Sparkles, Wand2, Download, Upload,
  RotateCcw, Eye, Zap, Layout,
  Type, Image, Layers, Settings2,
  Sidebar as SidebarIcon, GripVertical, Move, Search
} from 'lucide-react';
import {
  AppearanceCustomizationService,
  ComponentCustomization
} from '@/services/appearanceCustomizationService';
import {
  SidebarCustomization,
  DEFAULT_CUSTOMIZATION as DEFAULT_SIDEBAR_CUSTOMIZATION,
  saveSidebarCustomization,
  getSidebarCustomization,
  resetSidebarCustomization
} from '@/components/Sidebar';

interface ThemePreset {
  name: string;
  theme: 'light' | 'dark' | 'system';
  colorScheme: 'default' | 'blue' | 'green' | 'purple';
  description: string;
  icon: any;
}

const THEME_PRESETS: ThemePreset[] = [
  { name: 'Light Classic', theme: 'light', colorScheme: 'default', description: 'Clean and professional', icon: Sun },
  { name: 'Dark Mode', theme: 'dark', colorScheme: 'default', description: 'Easy on the eyes', icon: Moon },
  { name: 'Blue Professional', theme: 'light', colorScheme: 'blue', description: 'Corporate blue theme', icon: Palette },
  { name: 'Green Modern', theme: 'light', colorScheme: 'green', description: 'Fresh and modern', icon: Sparkles },
  { name: 'Purple Creative', theme: 'dark', colorScheme: 'purple', description: 'Creative and vibrant', icon: Wand2 },
];

export default function AppearanceSettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const [settings, setSettings] = useState({
    theme: 'light' as 'light' | 'dark' | 'system',
    fontSize: 'medium' as 'small' | 'medium' | 'large',
    colorScheme: 'default' as 'default' | 'blue' | 'green' | 'purple',
  });

  const [customization, setCustomization] = useState<ComponentCustomization>({
    buttonSize: 'medium',
    cardSize: 'medium',
    inputSize: 'medium',
    iconSize: 'medium',
    spacing: 'comfortable',
    padding: 'medium',
    borderRadius: 'medium',
    shadows: 'medium',
    animations: true,
    animationSpeed: 'normal',
    sidebarWidth: 'medium',
    contentWidth: 'medium',
    showAnimations: true,
    showTooltips: true,
    showBreadcrumbs: true,
    enableDraggable: true,
    enableResizable: false,
  });

  const [sidebarCustomization, setSidebarCustomization] = useState<SidebarCustomization>(DEFAULT_SIDEBAR_CUSTOMIZATION);

  useEffect(() => {
    loadSettings();
    loadCustomization();
    loadSidebarCustomization();
  }, [user]);

  const loadSidebarCustomization = () => {
    const saved = getSidebarCustomization();
    setSidebarCustomization(saved);
  };

  const loadCustomization = async () => {
    if (!user) return;

    try {
      const custom = await AppearanceCustomizationService.loadCustomization(user.uid);
      setCustomization(custom);
      AppearanceCustomizationService.applyCustomization(custom);
    } catch (error) {
      console.error('Error loading customization:', error);
    }
  };

  const loadSettings = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const settingsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'appearance'));
      if (settingsDoc.exists()) {
        const loadedSettings = { ...settings, ...settingsDoc.data() };
        setSettings(loadedSettings);
        applyTheme(loadedSettings.theme);
        applyColorScheme(loadedSettings.colorScheme);
        if (loadedSettings.fontSize) {
          applyFontSize(loadedSettings.fontSize);
        }
      } else {
        applyTheme('light');
        applyColorScheme('default');
        applyFontSize('medium');
      }
    } catch (error) {
      console.error('Error loading appearance settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyTheme = (theme: 'light' | 'dark' | 'system') => {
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

  const applyColorScheme = (scheme: 'default' | 'blue' | 'green' | 'purple') => {
    const root = document.documentElement;
    root.classList.remove('color-scheme-default', 'color-scheme-blue', 'color-scheme-green', 'color-scheme-purple');
    root.classList.add(`color-scheme-${scheme}`);

    const colorSchemes = {
      default: { '--primary': '221.2 83.2% 53.3%', '--primary-foreground': '210 40% 98%' },
      blue: { '--primary': '217.2 91.2% 59.8%', '--primary-foreground': '210 40% 98%' },
      green: { '--primary': '142.1 76.2% 36.3%', '--primary-foreground': '210 40% 98%' },
      purple: { '--primary': '262.1 83.3% 57.8%', '--primary-foreground': '210 40% 98%' },
    };

    const colors = colorSchemes[scheme];
    Object.entries(colors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  };

  const applyFontSize = (fontSize: 'small' | 'medium' | 'large') => {
    const root = document.documentElement;
    root.classList.remove('font-size-small', 'font-size-medium', 'font-size-large');
    root.classList.add(`font-size-${fontSize}`);
  };

  useEffect(() => {
    if (settings.theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = (e: MediaQueryListEvent) => {
        if (e.matches) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      };
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [settings.theme]);

  const applyPreset = async (preset: ThemePreset) => {
    const newSettings = {
      ...settings,
      theme: preset.theme,
      colorScheme: preset.colorScheme,
    };
    setSettings(newSettings);
    setActivePreset(preset.name);

    applyTheme(preset.theme);
    applyColorScheme(preset.colorScheme);

    if (user) {
      try {
        await setDoc(doc(db, `users/${user.uid}/settings`, 'appearance'), {
          ...newSettings,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
        toast.success(`${preset.name} applied!`, {
          description: preset.description,
        });
      } catch (error) {
        console.error('Error saving preset:', error);
      }
    }
  };

  const handleSaveCustomization = async (custom: ComponentCustomization) => {
    if (!user) return;
    try {
      setSaving(true);
      await AppearanceCustomizationService.saveCustomization(user.uid, custom);
      // Apply immediately after saving
      AppearanceCustomizationService.applyCustomization(custom);
    } catch (error) {
      console.error('Error saving customization:', error);
      toast.error('Failed to save customization settings');
    } finally {
      setSaving(false);
    }
  };

  const exportSettings = () => {
    const exportData = {
      settings,
      customization,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `appearance-settings-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Settings exported successfully!');
  };

  const importSettings = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.settings) {
          setSettings({ ...settings, ...data.settings });
          applyTheme(data.settings.theme);
          applyColorScheme(data.settings.colorScheme);
          if (data.settings.fontSize) {
            applyFontSize(data.settings.fontSize);
          }
        }
        if (data.customization) {
          setCustomization({ ...customization, ...data.customization });
          AppearanceCustomizationService.applyCustomization(data.customization);
        }
        if (user) {
          await setDoc(doc(db, `users/${user.uid}/settings`, 'appearance'), {
            ...data.settings,
            updatedAt: new Date().toISOString(),
          }, { merge: true });
          await AppearanceCustomizationService.saveCustomization(user.uid, data.customization);
        }
        toast.success('Settings imported successfully!');
      } catch (error) {
        toast.error('Failed to import settings. Invalid file format.');
      }
    };
    reader.readAsText(file);
  };

  const resetToDefaults = async () => {
    const defaultSettings = {
      theme: 'light' as const,
      fontSize: 'medium' as const,
      colorScheme: 'default' as const,
    };
    const defaultCustom = AppearanceCustomizationService.resetCustomization();

    setSettings(defaultSettings);
    setCustomization(defaultCustom);
    setActivePreset(null);

    applyTheme('light');
    applyColorScheme('default');
    applyFontSize('medium');
    AppearanceCustomizationService.applyCustomization(defaultCustom);

    if (user) {
      try {
        await setDoc(doc(db, `users/${user.uid}/settings`, 'appearance'), {
          ...defaultSettings,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
        await AppearanceCustomizationService.saveCustomization(user.uid, defaultCustom);
        toast.success('Settings reset to defaults!');
      } catch (error) {
        console.error('Error resetting settings:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading appearance settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            Appearance Settings
          </h2>
          <p className="text-muted-foreground mt-1">
            Customize the look and feel of your application
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={exportSettings}
            className="group hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <Download className="h-4 w-4 mr-2 transition-transform duration-300 group-hover:translate-y-[-2px]" />
            Export
          </Button>
          <label>
            <Button
              variant="outline"
              asChild
              className="group hover:bg-green-50 dark:hover:bg-green-900/20 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <span>
                <Upload className="h-4 w-4 mr-2 transition-transform duration-300 group-hover:translate-y-[-2px]" />
                Import
              </span>
            </Button>
            <input
              type="file"
              accept=".json"
              onChange={importSettings}
              className="hidden"
            />
          </label>
          <Button
            variant="outline"
            onClick={resetToDefaults}
            className="group hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <RotateCcw className="h-4 w-4 mr-2 transition-transform duration-300 group-hover:rotate-180" />
            Reset
          </Button>
        </div>
      </div>

      {/* Theme Presets */}
      <Card className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            Quick Theme Presets
          </CardTitle>
          <CardDescription>
            Choose a pre-configured theme to get started quickly
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {THEME_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isActive = activePreset === preset.name ||
                (settings.theme === preset.theme && settings.colorScheme === preset.colorScheme);

              return (
                <button
                  key={preset.name}
                  onClick={() => applyPreset(preset)}
                  className={`relative p-4 rounded-xl border-2 transition-all duration-300 text-left group hover:scale-105 active:scale-95 ${isActive
                    ? 'border-primary bg-primary/5 shadow-lg'
                    : 'border-gray-200 dark:border-gray-700 hover:border-primary/50 hover:shadow-md'
                    }`}
                >
                  {isActive && (
                    <Badge className="absolute -top-2 -right-2 bg-primary text-primary-foreground animate-in zoom-in">
                      Active
                    </Badge>
                  )}
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${isActive ? 'bg-primary/10' : 'bg-gray-100 dark:bg-gray-800'
                      } transition-colors duration-300`}>
                      <Icon className={`h-5 w-5 ${isActive ? 'text-primary' : 'text-gray-600 dark:text-gray-400'
                        } transition-colors duration-300`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm mb-1">{preset.name}</h3>
                      <p className="text-xs text-muted-foreground">{preset.description}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Badge variant="outline" className="text-xs">
                      {preset.theme}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {preset.colorScheme}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Main Customization */}
      <Card className="border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-purple-500" />
            Advanced Customization
          </CardTitle>
          <CardDescription>
            Fine-tune every aspect of your interface
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="theme" className="w-full">
            <TabsList className="flex lg:grid w-full lg:grid-cols-5 mb-6 bg-muted/30 p-1 h-auto overflow-x-auto no-scrollbar gap-1 ring-offset-background">
              <TabsTrigger value="theme" className="flex-1 min-w-[100px] py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg transition-all duration-300">
                <Palette className="h-4 w-4 mr-2" />
                Theme
              </TabsTrigger>
              <TabsTrigger value="sizes" className="flex-1 min-w-[100px] py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg transition-all duration-300">
                <Type className="h-4 w-4 mr-2" />
                Sizes
              </TabsTrigger>
              <TabsTrigger value="layout" className="flex-1 min-w-[100px] py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg transition-all duration-300">
                <Layout className="h-4 w-4 mr-2" />
                Layout
              </TabsTrigger>
              <TabsTrigger value="sidebar" className="flex-1 min-w-[100px] py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg transition-all duration-300">
                <SidebarIcon className="h-4 w-4 mr-2" />
                Sidebar
              </TabsTrigger>
              <TabsTrigger value="advanced" className="flex-1 min-w-[100px] py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg transition-all duration-300">
                <Settings2 className="h-4 w-4 mr-2" />
                Advanced
              </TabsTrigger>
            </TabsList>

            {/* Theme Tab */}
            <TabsContent value="theme" className="space-y-6 animate-in fade-in slide-in-from-left duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Monitor className="h-4 w-4" />
                    Theme Mode
                  </Label>
                  <Select
                    value={settings.theme}
                    onValueChange={async (value: 'light' | 'dark' | 'system') => {
                      const newSettings = { ...settings, theme: value };
                      setSettings(newSettings);
                      applyTheme(value);
                      setActivePreset(null);
                      if (user) {
                        try {
                          await setDoc(doc(db, `users/${user.uid}/settings`, 'appearance'), {
                            ...newSettings,
                            updatedAt: new Date().toISOString(),
                          }, { merge: true });
                          toast.success('Theme updated');
                        } catch (error) {
                          console.error('Error saving theme:', error);
                          toast.error('Failed to save theme');
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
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
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    Color Scheme
                  </Label>
                  <Select
                    value={settings.colorScheme}
                    onValueChange={async (value: 'default' | 'blue' | 'green' | 'purple') => {
                      const newSettings = { ...settings, colorScheme: value };
                      setSettings(newSettings);
                      applyColorScheme(value);
                      setActivePreset(null);
                      if (user) {
                        try {
                          await setDoc(doc(db, `users/${user.uid}/settings`, 'appearance'), {
                            ...newSettings,
                            updatedAt: new Date().toISOString(),
                          }, { merge: true });
                          toast.success('Color scheme updated');
                        } catch (error) {
                          console.error('Error saving color scheme:', error);
                          toast.error('Failed to save color scheme');
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="blue">Blue</SelectItem>
                      <SelectItem value="green">Green</SelectItem>
                      <SelectItem value="purple">Purple</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Type className="h-4 w-4" />
                    Font Size
                  </Label>
                  <Select
                    value={settings.fontSize}
                    onValueChange={async (value: 'small' | 'medium' | 'large') => {
                      const newSettings = { ...settings, fontSize: value };
                      setSettings(newSettings);
                      applyFontSize(value);
                      if (user) {
                        try {
                          await setDoc(doc(db, `users/${user.uid}/settings`, 'appearance'), {
                            ...newSettings,
                            updatedAt: new Date().toISOString(),
                          }, { merge: true });
                          toast.success('Font size updated');
                        } catch (error) {
                          console.error('Error saving font size:', error);
                          toast.error('Failed to save font size');
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>

            {/* Sizes Tab */}
            <TabsContent value="sizes" className="space-y-6 animate-in fade-in slide-in-from-left duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { key: 'buttonSize', label: 'Button Size', icon: Zap },
                  { key: 'cardSize', label: 'Card Size', icon: Layers },
                  { key: 'inputSize', label: 'Input Size', icon: Type },
                  { key: 'iconSize', label: 'Icon Size', icon: Image },
                ].map(({ key, label, icon: Icon }) => (
                  <div key={key} className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {label}
                    </Label>
                    <Select
                      value={customization[key as keyof ComponentCustomization] as string}
                      onValueChange={(value: any) => {
                        const newCustom = { ...customization, [key]: value };
                        setCustomization(newCustom);
                        AppearanceCustomizationService.applyCustomization(newCustom);
                        handleSaveCustomization(newCustom);
                      }}
                    >
                      <SelectTrigger className="hover:border-primary transition-colors duration-300">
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
                ))}
              </div>
            </TabsContent>

            {/* Layout Tab */}
            <TabsContent value="layout" className="space-y-6 animate-in fade-in slide-in-from-left duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Spacing</Label>
                  <Select
                    value={customization.spacing}
                    onValueChange={(value: any) => {
                      const newCustom = { ...customization, spacing: value };
                      setCustomization(newCustom);
                      AppearanceCustomizationService.applyCustomization(newCustom);
                      handleSaveCustomization(newCustom);
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="compact">Compact</SelectItem>
                      <SelectItem value="comfortable">Comfortable</SelectItem>
                      <SelectItem value="spacious">Spacious</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                  {customization.spacing === 'custom' && (
                    <div className="space-y-2 mt-4">
                      <Label>Spacing Multiplier: {customization.spacingCustom || 1}</Label>
                      <Slider
                        value={[customization.spacingCustom || 1]}
                        onValueChange={(values: number[]) => {
                          const newCustom = { ...customization, spacingCustom: values[0] };
                          setCustomization(newCustom);
                          AppearanceCustomizationService.applyCustomization(newCustom);
                          handleSaveCustomization(newCustom);
                        }}
                        min={0.5}
                        max={2}
                        step={0.1}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Border Radius</Label>
                  <Select
                    value={customization.borderRadius}
                    onValueChange={(value: any) => {
                      const newCustom = { ...customization, borderRadius: value };
                      setCustomization(newCustom);
                      AppearanceCustomizationService.applyCustomization(newCustom);
                      handleSaveCustomization(newCustom);
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Shadows</Label>
                  <Select
                    value={customization.shadows}
                    onValueChange={(value: any) => {
                      const newCustom = { ...customization, shadows: value };
                      setCustomization(newCustom);
                      AppearanceCustomizationService.applyCustomization(newCustom);
                      handleSaveCustomization(newCustom);
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="subtle">Subtle</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="strong">Strong</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Animation Speed</Label>
                  <Select
                    value={customization.animationSpeed}
                    onValueChange={(value: any) => {
                      const newCustom = { ...customization, animationSpeed: value };
                      setCustomization(newCustom);
                      AppearanceCustomizationService.applyCustomization(newCustom);
                      handleSaveCustomization(newCustom);
                    }}
                  >
                    <SelectTrigger className="hover:border-primary transition-colors duration-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="slow">Slow</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="fast">Fast</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="space-y-0.5">
                  <Label>Enable Animations</Label>
                  <p className="text-xs text-muted-foreground">Show UI animations and transitions</p>
                </div>
                <Switch
                  checked={customization.animations && customization.showAnimations}
                  onCheckedChange={(checked) => {
                    const newCustom = { ...customization, animations: checked, showAnimations: checked };
                    setCustomization(newCustom);
                    AppearanceCustomizationService.applyCustomization(newCustom);
                    handleSaveCustomization(newCustom);
                  }}
                />
              </div>
            </TabsContent>

            {/* Sidebar Tab */}
            <TabsContent value="sidebar" className="space-y-6 animate-in fade-in slide-in-from-left duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Width Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <SidebarIcon className="h-5 w-5" />
                    Width Settings
                  </h3>

                  <div className="space-y-2">
                    <Label>Collapsed Width (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.collapsedWidth]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, collapsedWidth: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                          toast.success('Sidebar width updated');
                        }}
                        min={48}
                        max={120}
                        step={4}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.collapsedWidth}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 64;
                          const updated = { ...sidebarCustomization, collapsedWidth: Math.max(48, Math.min(120, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={48}
                        max={120}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Expanded Width (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.expandedWidth]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, expandedWidth: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                          toast.success('Sidebar width updated');
                        }}
                        min={200}
                        max={400}
                        step={8}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.expandedWidth}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 288;
                          const updated = { ...sidebarCustomization, expandedWidth: Math.max(200, Math.min(400, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={200}
                        max={400}
                      />
                    </div>
                  </div>
                </div>

                {/* Icon & Text Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Image className="h-5 w-5" />
                    Icon & Text Settings
                  </h3>

                  <div className="space-y-2">
                    <Label>Icon Size (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.iconSize]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, iconSize: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        min={12}
                        max={32}
                        step={2}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.iconSize}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 20;
                          const updated = { ...sidebarCustomization, iconSize: Math.max(12, Math.min(32, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={12}
                        max={32}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Category Icon Size (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.categoryIconSize]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, categoryIconSize: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        min={10}
                        max={24}
                        step={1}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.categoryIconSize}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 16;
                          const updated = { ...sidebarCustomization, categoryIconSize: Math.max(10, Math.min(24, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={10}
                        max={24}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Text Size</Label>
                    <Select
                      value={sidebarCustomization.textSize}
                      onValueChange={(value: 'xs' | 'sm' | 'base' | 'lg') => {
                        const updated = { ...sidebarCustomization, textSize: value };
                        setSidebarCustomization(updated);
                        saveSidebarCustomization(updated);
                        toast.success('Text size updated');
                      }}
                    >
                      <SelectTrigger className="hover:border-primary transition-colors duration-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="xs">Extra Small</SelectItem>
                        <SelectItem value="sm">Small</SelectItem>
                        <SelectItem value="base">Base</SelectItem>
                        <SelectItem value="lg">Large</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Spacing Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Layers className="h-5 w-5" />
                    Spacing Settings
                  </h3>

                  <div className="space-y-2">
                    <Label>Item Padding (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.itemPadding]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, itemPadding: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        min={8}
                        max={24}
                        step={2}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.itemPadding}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 12;
                          const updated = { ...sidebarCustomization, itemPadding: Math.max(8, Math.min(24, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={8}
                        max={24}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Item Spacing (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.itemSpacing]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, itemSpacing: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        min={0}
                        max={16}
                        step={1}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.itemSpacing}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 4;
                          const updated = { ...sidebarCustomization, itemSpacing: Math.max(0, Math.min(16, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={0}
                        max={16}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Border Radius (px)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[sidebarCustomization.borderRadius]}
                        onValueChange={(values: number[]) => {
                          const updated = { ...sidebarCustomization, borderRadius: values[0] };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        min={0}
                        max={16}
                        step={1}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={sidebarCustomization.borderRadius}
                        onChange={(e) => {
                          const value = parseInt(e.target.value) || 8;
                          const updated = { ...sidebarCustomization, borderRadius: Math.max(0, Math.min(16, value)) };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="w-20"
                        min={0}
                        max={16}
                      />
                    </div>
                  </div>
                </div>

                {/* Position Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Move className="h-5 w-5" />
                    Position & Layout
                  </h3>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <SidebarIcon className="h-4 w-4" />
                      Sidebar Position
                    </Label>
                    <Select
                      value={sidebarCustomization.position || 'left'}
                      onValueChange={(value: 'left' | 'right' | 'bottom') => {
                        const updated = { ...sidebarCustomization, position: value };
                        setSidebarCustomization(updated);
                        saveSidebarCustomization(updated);
                        toast.success(`Sidebar moved to ${value}`);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="left">Left</SelectItem>
                        <SelectItem value="right">Right</SelectItem>
                        <SelectItem value="bottom">Bottom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Search className="h-4 w-4" />
                        Show Search Bar
                      </Label>
                      <p className="text-xs text-muted-foreground">Display search input in sidebar</p>
                    </div>
                    <Switch
                      checked={sidebarCustomization.showSearch !== false}
                      onCheckedChange={(checked) => {
                        const updated = { ...sidebarCustomization, showSearch: checked };
                        setSidebarCustomization(updated);
                        saveSidebarCustomization(updated);
                        toast.success(checked ? 'Search bar shown' : 'Search bar hidden');
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Layout className="h-4 w-4" />
                        Show Logo/Brand
                      </Label>
                      <p className="text-xs text-muted-foreground">Display logo in sidebar header</p>
                    </div>
                    <Switch
                      checked={sidebarCustomization.showLogo !== false}
                      onCheckedChange={(checked) => {
                        const updated = { ...sidebarCustomization, showLogo: checked };
                        setSidebarCustomization(updated);
                        saveSidebarCustomization(updated);
                        toast.success(checked ? 'Logo shown' : 'Logo hidden');
                      }}
                    />
                  </div>
                </div>

                {/* Drag & Drop Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <GripVertical className="h-5 w-5" />
                    Drag & Drop Settings
                  </h3>

                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <GripVertical className="h-4 w-4" />
                        Enable Drag & Drop
                      </Label>
                      <p className="text-xs text-muted-foreground">Allow reordering sidebar items by dragging</p>
                    </div>
                    <Switch
                      checked={sidebarCustomization.enableDragAndDrop ?? false}
                      onCheckedChange={(checked) => {
                        const updated = { ...sidebarCustomization, enableDragAndDrop: checked };
                        setSidebarCustomization(updated);
                        saveSidebarCustomization(updated);
                        toast.success(checked ? 'Drag & drop enabled' : 'Drag & drop disabled');
                      }}
                    />
                  </div>

                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                      <strong>Tip:</strong> When drag & drop is enabled, you can reorder categories and items by dragging them. Look for the grip icon (⋮⋮) next to items.
                    </p>
                  </div>
                </div>

                {/* Color Customization */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Palette className="h-5 w-5" />
                    Color Customization
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="sidebarBgColor">Background Color</Label>
                      <Input
                        id="sidebarBgColor"
                        type="color"
                        value={sidebarCustomization.backgroundColor || '#ffffff'}
                        onChange={(e) => {
                          const updated = { ...sidebarCustomization, backgroundColor: e.target.value };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sidebarTextColor">Text Color</Label>
                      <Input
                        id="sidebarTextColor"
                        type="color"
                        value={sidebarCustomization.textColor || '#000000'}
                        onChange={(e) => {
                          const updated = { ...sidebarCustomization, textColor: e.target.value };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sidebarAccentColor">Accent Color</Label>
                      <Input
                        id="sidebarAccentColor"
                        type="color"
                        value={sidebarCustomization.accentColor || '#3b82f6'}
                        onChange={(e) => {
                          const updated = { ...sidebarCustomization, accentColor: e.target.value };
                          setSidebarCustomization(updated);
                          saveSidebarCustomization(updated);
                        }}
                        className="h-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Reset Button */}
                <div className="col-span-full">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const reset = resetSidebarCustomization();
                      setSidebarCustomization(reset);
                      toast.success('Sidebar settings reset to defaults');
                    }}
                    className="w-full"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Reset Sidebar Settings
                  </Button>
                </div>
              </div>
            </TabsContent>

            {/* Advanced Tab */}
            <TabsContent value="advanced" className="space-y-6 animate-in fade-in slide-in-from-left duration-300">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="space-y-0.5">
                    <Label>Enable Draggable Components</Label>
                    <p className="text-xs text-muted-foreground">Make components moveable</p>
                  </div>
                  <Switch
                    checked={customization.enableDraggable}
                    onCheckedChange={(checked) => {
                      const newCustom = { ...customization, enableDraggable: checked };
                      setCustomization(newCustom);
                      handleSaveCustomization(newCustom);
                      toast.success(checked ? 'Components are now draggable' : 'Dragging disabled');
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Custom CSS</Label>
                  <Textarea
                    placeholder="Enter custom CSS code..."
                    value={customization.customCSS || ''}
                    onChange={(e) => {
                      const newCustom = { ...customization, customCSS: e.target.value };
                      setCustomization(newCustom);
                      AppearanceCustomizationService.applyCustomization(newCustom);
                    }}
                    onBlur={() => {
                      // Save when user finishes editing
                      handleSaveCustomization(customization);
                    }}
                    rows={8}
                    className="font-mono text-sm hover:border-primary transition-colors duration-300"
                  />
                  <p className="text-xs text-muted-foreground">
                    Add custom CSS to further customize the appearance
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
