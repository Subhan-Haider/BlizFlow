'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import invoiceThemeService, { InvoiceTheme, INVOICE_THEMES } from '@/services/invoiceThemeService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Palette, Save, RefreshCw, Search, Check, Eye, Filter } from 'lucide-react';
import Link from 'next/link';

const CATEGORIES: InvoiceTheme['category'][] = ['professional', 'modern', 'minimal', 'colorful', 'elegant', 'bold', 'creative', 'classic'];

export default function InvoiceThemesPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<string>('theme-1');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<InvoiceTheme['category'] | 'all'>('all');
  const [previewTheme, setPreviewTheme] = useState<InvoiceTheme | null>(null);
  const [allThemes, setAllThemes] = useState<InvoiceTheme[]>([]);
  const [enabledThemeIds, setEnabledThemeIds] = useState<string[]>([]);
  const [showAllThemes, setShowAllThemes] = useState(true);

  useEffect(() => {
    loadSettings();
    loadThemes();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const settings = await invoiceThemeService.getSettings();
      setSelectedThemeId(settings.selectedThemeId);
      setEnabledThemeIds(settings.enabledThemeIds || []);
      
      // Set preview to selected theme
      const theme = invoiceThemeService.getThemeById(settings.selectedThemeId);
      if (theme) {
        setPreviewTheme(theme);
      }
    } catch (error) {
      console.error('Error loading invoice theme settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const loadThemes = async () => {
    try {
      // Load all themes (unfiltered) for admin
      const allThemesUnfiltered = invoiceThemeService.getAllThemesSync();
      const addonThemes = await invoiceThemeService.getAddonThemes();
      setAllThemes([...allThemesUnfiltered, ...addonThemes]);
    } catch (error) {
      console.error('Error loading themes:', error);
      // Fallback to built-in themes
      setAllThemes(INVOICE_THEMES);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    setSaving(true);
    try {
      // Save selected theme and enabled themes
      const success1 = await invoiceThemeService.setSelectedTheme(selectedThemeId);
      const success2 = await invoiceThemeService.setEnabledThemes(enabledThemeIds);
      
      if (success1 && success2) {
        toast.success('Invoice theme settings updated successfully!');
        const theme = invoiceThemeService.getThemeById(selectedThemeId);
        if (theme) {
          setPreviewTheme(theme);
        }
      } else {
        toast.error('Failed to save theme settings');
      }
    } catch (error) {
      console.error('Error saving invoice theme:', error);
      toast.error('Failed to save theme settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleThemeEnabled = (themeId: string) => {
    setEnabledThemeIds(prev => {
      if (prev.includes(themeId)) {
        // Disable theme
        const newIds = prev.filter(id => id !== themeId);
        // If disabling selected theme, select first enabled theme
        if (selectedThemeId === themeId && newIds.length > 0) {
          setSelectedThemeId(newIds[0]);
          const theme = invoiceThemeService.getThemeById(newIds[0]);
          if (theme) setPreviewTheme(theme);
        }
        return newIds;
      } else {
        // Enable theme
        return [...prev, themeId];
      }
    });
  };

  const enableAllThemes = () => {
    const allIds = allThemes.map(t => t.id);
    setEnabledThemeIds(allIds);
  };

  const disableAllThemes = () => {
    setEnabledThemeIds([]);
    // Select first theme if current is disabled
    if (allThemes.length > 0) {
      setSelectedThemeId(allThemes[0].id);
      setPreviewTheme(allThemes[0]);
    }
  };

  const handleThemeSelect = (themeId: string) => {
    setSelectedThemeId(themeId);
    const theme = invoiceThemeService.getThemeById(themeId) || 
                  allThemes.find(t => t.id === themeId);
    if (theme) {
      setPreviewTheme(theme);
    }
  };

  const filteredThemes = allThemes.filter(theme => {
    const matchesSearch = searchQuery === '' || 
      theme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      theme.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || theme.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const groupedThemes = filteredThemes.reduce((acc, theme) => {
    if (!acc[theme.category]) {
      acc[theme.category] = [];
    }
    acc[theme.category].push(theme);
    return acc;
  }, {} as Record<string, InvoiceTheme[]>);

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Palette className="h-8 w-8 text-blue-600" />
                Invoice Themes
              </h1>
              <p className="text-gray-600 mt-2">
                Choose from 100+ professional invoice themes. Changes apply to all new invoices.
              </p>
            </div>
            <Link href="/admin">
              <Button variant="outline">Back to Admin</Button>
            </Link>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Search themes by name or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                onClick={() => setSelectedCategory('all')}
              >
                All ({allThemes.length})
              </Button>
              {CATEGORIES.map(category => {
                const count = allThemes.filter(t => t.category === category).length;
                return (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category.charAt(0).toUpperCase() + category.slice(1)} ({count})
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Theme Selection */}
          <div className="lg:col-span-2">
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Select Theme ({filteredThemes.length} themes)</CardTitle>
                    <CardDescription>
                      Click on a theme to select it. Use the eye icon to enable/disable themes for app use.
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={enableAllThemes}
                    >
                      Enable All
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={disableAllThemes}
                    >
                      Disable All
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6 max-h-[600px] overflow-y-auto">
                  {Object.entries(groupedThemes).map(([category, themes]) => (
                    <div key={category}>
                      <h3 className="text-lg font-semibold mb-3 capitalize">
                        {category} ({themes.length})
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {themes.map((theme) => {
                          const isSelected = selectedThemeId === theme.id;
                          const isEnabled = enabledThemeIds.length === 0 || enabledThemeIds.includes(theme.id);
                          return (
                            <div
                              key={theme.id}
                              className={`relative cursor-pointer border-2 rounded-lg p-3 transition-all hover:shadow-lg ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              } ${!isEnabled ? 'opacity-50' : ''}`}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div
                                  onClick={() => handleThemeSelect(theme.id)}
                                  className="flex-1"
                                >
                                  {isSelected && (
                                    <div className="absolute top-2 right-2 bg-blue-600 text-white rounded-full p-1">
                                      <Check className="h-4 w-4" />
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleThemeEnabled(theme.id);
                                  }}
                                  className={`p-1 rounded ${
                                    isEnabled
                                      ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                  }`}
                                  title={isEnabled ? 'Disable theme' : 'Enable theme'}
                                >
                                  <Eye className={`h-4 w-4 ${isEnabled ? '' : 'opacity-50'}`} />
                                </button>
                              </div>
                              <div onClick={() => handleThemeSelect(theme.id)}>
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-sm">{theme.name}</span>
                                </div>
                                <div className="flex gap-1">
                                  <div
                                    className="w-8 h-8 rounded"
                                    style={{ backgroundColor: theme.preview.primaryColor }}
                                    title="Primary Color"
                                  />
                                  <div
                                    className="w-8 h-8 rounded"
                                    style={{ backgroundColor: theme.preview.secondaryColor }}
                                    title="Secondary Color"
                                  />
                                  <div
                                    className="w-8 h-8 rounded border border-gray-300"
                                    style={{ backgroundColor: theme.preview.backgroundColor }}
                                    title="Background Color"
                                  />
                                  <div
                                    className="w-8 h-8 rounded"
                                    style={{ backgroundColor: theme.preview.accentColor }}
                                    title="Accent Color"
                                  />
                                </div>
                                <div className="text-xs text-gray-500 capitalize">
                                  {theme.layout} layout
                                </div>
                              </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Preview and Actions */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Preview & Apply</CardTitle>
                <CardDescription>
                  Preview the selected theme and apply it to all invoices
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {previewTheme && (
                  <div className="space-y-4">
                    <div>
                      <Label>Selected Theme</Label>
                      <div className="mt-2 p-4 border rounded-lg bg-gray-50">
                        <div className="font-semibold mb-2">{previewTheme.name}</div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <div>Category: <span className="capitalize">{previewTheme.category}</span></div>
                          <div>Layout: <span className="capitalize">{previewTheme.layout}</span></div>
                          <div>Fonts: {previewTheme.fonts.heading} / {previewTheme.fonts.body}</div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <div
                            className="w-12 h-12 rounded border"
                            style={{ backgroundColor: previewTheme.preview.primaryColor }}
                            title="Primary"
                          />
                          <div
                            className="w-12 h-12 rounded border"
                            style={{ backgroundColor: previewTheme.preview.secondaryColor }}
                            title="Secondary"
                          />
                          <div
                            className="w-12 h-12 rounded border border-gray-300"
                            style={{ backgroundColor: previewTheme.preview.backgroundColor }}
                            title="Background"
                          />
                          <div
                            className="w-12 h-12 rounded border"
                            style={{ backgroundColor: previewTheme.preview.accentColor }}
                            title="Accent"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Theme Preview */}
                    <div className="border rounded-lg p-4 bg-white">
                      <div className="text-sm font-semibold mb-3">Theme Preview</div>
                      <div
                        className="rounded-lg overflow-hidden"
                        style={{
                          backgroundColor: previewTheme.styles.body.background,
                          color: previewTheme.styles.body.textColor,
                        }}
                      >
                        {/* Header Preview */}
                        <div
                          className="p-3 text-white"
                          style={{ backgroundColor: previewTheme.styles.header.background }}
                        >
                          <div className="font-semibold">Invoice Header</div>
                        </div>
                        {/* Table Preview */}
                        <div className="p-3">
                          <div
                            className="p-2 mb-2 text-white text-xs"
                            style={{ backgroundColor: previewTheme.styles.table.headerBackground }}
                          >
                            Description | Quantity | Price
                          </div>
                          <div className="text-xs space-y-1">
                            <div className="p-2 border-b" style={{ borderColor: previewTheme.styles.table.borderColor }}>
                              Sample Item | 1 | $100.00
                            </div>
                            <div className="p-2 border-b" style={{ borderColor: previewTheme.styles.table.borderColor }}>
                              Sample Item | 2 | $200.00
                            </div>
                          </div>
                        </div>
                        {/* Footer Preview */}
                        <div
                          className="p-3 text-xs"
                          style={{
                            backgroundColor: previewTheme.styles.footer.background,
                            color: previewTheme.styles.footer.textColor,
                          }}
                        >
                          Total: $300.00
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={loadSettings} className="flex-1">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reset
                  </Button>
                  <Button onClick={handleSave} disabled={saving} className="flex-1">
                    {saving ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Apply Theme
                      </>
                    )}
                  </Button>
                </div>

                <div className="text-xs text-gray-500 pt-2 border-t">
                  <p>• Selected theme applies to all new invoices</p>
                  <p>• Only enabled themes are available in the app</p>
                  <p>• Disabled themes are hidden from users</p>
                  <p>• Themes from add-ons are also available</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

