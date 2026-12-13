'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Palette, Moon, Sun, Sparkles, Download, Upload, RotateCcw } from 'lucide-react';
import {
  AppearanceCustomizationService,
  ComponentCustomization
} from '@/services/appearanceCustomizationService';

interface ThemePreset {
  name: string;
  theme: 'light' | 'dark' | 'system';
  colorScheme: 'default' | 'blue' | 'green';
  description: string;
  icon: any;
}

const THEME_PRESETS: ThemePreset[] = [
  { name: 'Light Classic', theme: 'light', colorScheme: 'default', description: 'Clean and professional', icon: Sun },
  { name: 'Dark Mode', theme: 'dark', colorScheme: 'default', description: 'Easy on the eyes', icon: Moon },
  { name: 'Blue Professional', theme: 'light', colorScheme: 'blue', description: 'Corporate blue theme', icon: Palette },
  { name: 'Green Modern', theme: 'light', colorScheme: 'green', description: 'Fresh and modern', icon: Sparkles },
];

export default function AppearanceSettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const [settings, setSettings] = useState({
    theme: 'light' as 'light' | 'dark' | 'system',
    fontSize: 'medium' as 'small' | 'medium' | 'large',
    colorScheme: 'default' as 'default' | 'blue' | 'green',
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


  useEffect(() => {
    loadSettings();
    loadCustomization();
  }, [user]);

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
        const savedSettings = settingsDoc.data();
        const loadedSettings = {
          ...settings,
          ...savedSettings,
          colorScheme: savedSettings.colorScheme === 'purple' ? 'green' as const : savedSettings.colorScheme || settings.colorScheme,
        };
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

  const applyColorScheme = (scheme: 'default' | 'blue' | 'green') => {
    const root = document.documentElement;
    root.classList.remove('color-scheme-default', 'color-scheme-blue', 'color-scheme-green', 'color-scheme-purple');
    root.classList.add(`color-scheme-${scheme}`);

    const colorSchemes = {
      default: { '--primary': '161 94% 24%', '--primary-foreground': '210 40% 98%' },
      blue: { '--primary': '217.2 91.2% 59.8%', '--primary-foreground': '210 40% 98%' },
      green: { '--primary': '142.1 76.2% 36.3%', '--primary-foreground': '210 40% 98%' },
    };

    const colors = colorSchemes[scheme] || colorSchemes.default;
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
          if (data.settings.colorScheme === 'purple') data.settings.colorScheme = 'green';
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
          <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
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
            <Sparkles className="h-5 w-5 text-emerald-500" />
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
    </div>
  );
}
