'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import headerFooterBuilderService, { HeaderConfig, FooterConfig, NavigationItem, FooterColumn, SocialLink } from '@/services/headerFooterBuilderService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Layout,
  Save,
  Eye,
  Plus,
  Trash2,
  Edit,
  X,
  Menu,
  Image as ImageIcon,
  Link as LinkIcon,
  Palette,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Search,
  User,
  ExternalLink,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  Github,
} from 'lucide-react';
import Link from 'next/link';

export default function HeaderFooterBuilderPage() {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState<'header' | 'footer'>('header');
  const [headerConfig, setHeaderConfig] = useState<HeaderConfig | null>(null);
  const [footerConfig, setFooterConfig] = useState<FooterConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const [header, footer] = await Promise.all([
        headerFooterBuilderService.getHeaderConfig(),
        headerFooterBuilderService.getFooterConfig(),
      ]);

      if (!header && user) {
        const defaultHeader = headerFooterBuilderService.getDefaultHeaderConfig(user.uid);
        setHeaderConfig(defaultHeader as HeaderConfig);
      } else {
        setHeaderConfig(header);
      }

      if (!footer && user) {
        const defaultFooter = headerFooterBuilderService.getDefaultFooterConfig(user.uid);
        setFooterConfig(defaultFooter as FooterConfig);
      } else {
        setFooterConfig(footer);
      }
    } catch (error) {
      console.error('Error loading configs:', error);
      toast.error('Failed to load configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveHeader = async () => {
    if (!headerConfig || !user) return;

    setSaving(true);
    try {
      const result = await headerFooterBuilderService.saveHeaderConfig({
        ...headerConfig,
        createdBy: user.uid,
      });

      if (result.success) {
        toast.success('Header configuration saved!');
      } else {
        toast.error(result.error || 'Failed to save header');
      }
    } catch (error) {
      console.error('Error saving header:', error);
      toast.error('Failed to save header configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFooter = async () => {
    if (!footerConfig || !user) return;

    setSaving(true);
    try {
      const result = await headerFooterBuilderService.saveFooterConfig({
        ...footerConfig,
        createdBy: user.uid,
      });

      if (result.success) {
        toast.success('Footer configuration saved!');
      } else {
        toast.error(result.error || 'Failed to save footer');
      }
    } catch (error) {
      console.error('Error saving footer:', error);
      toast.error('Failed to save footer configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNavItem = () => {
    if (!headerConfig) return;

    const newItem: NavigationItem = {
      id: Date.now().toString(),
      label: 'New Link',
      href: '#',
    };

    setHeaderConfig({
      ...headerConfig,
      navigation: {
        ...headerConfig.navigation,
        items: [...headerConfig.navigation.items, newItem],
      },
    });
  };

  const handleUpdateNavItem = (id: string, updates: Partial<NavigationItem>) => {
    if (!headerConfig) return;

    setHeaderConfig({
      ...headerConfig,
      navigation: {
        ...headerConfig.navigation,
        items: headerConfig.navigation.items.map(item =>
          item.id === id ? { ...item, ...updates } : item
        ),
      },
    });
  };

  const handleDeleteNavItem = (id: string) => {
    if (!headerConfig) return;

    setHeaderConfig({
      ...headerConfig,
      navigation: {
        ...headerConfig.navigation,
        items: headerConfig.navigation.items.filter(item => item.id !== id),
      },
    });
  };

  const handleAddFooterColumn = () => {
    if (!footerConfig) return;

    const newColumn: FooterColumn = {
      id: Date.now().toString(),
      title: 'New Column',
      links: [],
    };

    setFooterConfig({
      ...footerConfig,
      columns: [...footerConfig.columns, newColumn],
    });
  };

  const handleAddFooterLink = (columnId: string) => {
    if (!footerConfig) return;

    const newLink = {
      id: Date.now().toString(),
      label: 'New Link',
      href: '#',
    };

    setFooterConfig({
      ...footerConfig,
      columns: footerConfig.columns.map(col =>
        col.id === columnId
          ? { ...col, links: [...col.links, newLink] }
          : col
      ),
    });
  };

  const handleUpdateFooterLink = (columnId: string, linkId: string, updates: any) => {
    if (!footerConfig) return;

    setFooterConfig({
      ...footerConfig,
      columns: footerConfig.columns.map(col =>
        col.id === columnId
          ? {
              ...col,
              links: col.links.map(link =>
                link.id === linkId ? { ...link, ...updates } : link
              ),
            }
          : col
      ),
    });
  };

  const handleDeleteFooterLink = (columnId: string, linkId: string) => {
    if (!footerConfig) return;

    setFooterConfig({
      ...footerConfig,
      columns: footerConfig.columns.map(col =>
        col.id === columnId
          ? { ...col, links: col.links.filter(link => link.id !== linkId) }
          : col
      ),
    });
  };

  const handleDeleteFooterColumn = (columnId: string) => {
    if (!footerConfig) return;

    setFooterConfig({
      ...footerConfig,
      columns: footerConfig.columns.filter(col => col.id !== columnId),
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <p className="text-center text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-4 lg:py-8 px-2 sm:px-4 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Header & Footer Builder</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Customize navigation, logo, and footer with no-code builder
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b">
        <Button
          variant={activeTab === 'header' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('header')}
          className="rounded-b-none"
        >
          <Layout className="h-4 w-4 mr-2" />
          Header
        </Button>
        <Button
          variant={activeTab === 'footer' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('footer')}
          className="rounded-b-none"
        >
          <Menu className="h-4 w-4 mr-2" />
          Footer
        </Button>
      </div>

      {/* Header Builder */}
      {activeTab === 'header' && headerConfig && (
        <div className="space-y-6">
          {/* Logo Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Logo Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Logo URL</Label>
                  <Input
                    value={headerConfig.logo?.src || ''}
                    onChange={(e) =>
                      setHeaderConfig({
                        ...headerConfig,
                        logo: { ...headerConfig.logo!, src: e.target.value },
                      })
                    }
                    placeholder="/logo.png"
                  />
                </div>
                <div>
                  <Label>Logo Alt Text</Label>
                  <Input
                    value={headerConfig.logo?.alt || ''}
                    onChange={(e) =>
                      setHeaderConfig({
                        ...headerConfig,
                        logo: { ...headerConfig.logo!, alt: e.target.value },
                      })
                    }
                    placeholder="Company Logo"
                  />
                </div>
                <div>
                  <Label>Logo Link</Label>
                  <Input
                    value={headerConfig.logo?.link || ''}
                    onChange={(e) =>
                      setHeaderConfig({
                        ...headerConfig,
                        logo: { ...headerConfig.logo!, link: e.target.value },
                      })
                    }
                    placeholder="/"
                  />
                </div>
                <div>
                  <Label>Logo Position</Label>
                  <Select
                    value={headerConfig.logoPosition}
                    onValueChange={(value: 'left' | 'center' | 'right') =>
                      setHeaderConfig({ ...headerConfig, logoPosition: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Navigation Menu</CardTitle>
                <Button variant="outline" size="sm" onClick={handleAddNavItem}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Navigation Position</Label>
                  <Select
                    value={headerConfig.navigation.position}
                    onValueChange={(value: 'left' | 'center' | 'right') =>
                      setHeaderConfig({
                        ...headerConfig,
                        navigation: { ...headerConfig.navigation, position: value },
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="left">Left</SelectItem>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="right">Right</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Navigation Style</Label>
                  <Select
                    value={headerConfig.navigation.style}
                    onValueChange={(value: 'default' | 'minimal' | 'bold') =>
                      setHeaderConfig({
                        ...headerConfig,
                        navigation: { ...headerConfig.navigation, style: value },
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="minimal">Minimal</SelectItem>
                      <SelectItem value="bold">Bold</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                {headerConfig.navigation.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 p-3 border rounded-lg">
                    <Input
                      value={item.label}
                      onChange={(e) => handleUpdateNavItem(item.id, { label: e.target.value })}
                      placeholder="Label"
                      className="flex-1"
                    />
                    <Input
                      value={item.href}
                      onChange={(e) => handleUpdateNavItem(item.id, { href: e.target.value })}
                      placeholder="/link"
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteNavItem(item.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* CTA Button */}
          <Card>
            <CardHeader>
              <CardTitle>Call-to-Action Button</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Switch
                  checked={headerConfig.ctaButton?.show || false}
                  onCheckedChange={(checked) =>
                    setHeaderConfig({
                      ...headerConfig,
                      ctaButton: { ...headerConfig.ctaButton!, show: checked },
                    })
                  }
                />
                <Label>Show CTA Button</Label>
              </div>
              {headerConfig.ctaButton?.show && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Button Text</Label>
                    <Input
                      value={headerConfig.ctaButton.text}
                      onChange={(e) =>
                        setHeaderConfig({
                          ...headerConfig,
                          ctaButton: { ...headerConfig.ctaButton!, text: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Button Link</Label>
                    <Input
                      value={headerConfig.ctaButton.href}
                      onChange={(e) =>
                        setHeaderConfig({
                          ...headerConfig,
                          ctaButton: { ...headerConfig.ctaButton!, href: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Button Style</Label>
                    <Select
                      value={headerConfig.ctaButton.variant}
                      onValueChange={(value: 'default' | 'outline' | 'ghost') =>
                        setHeaderConfig({
                          ...headerConfig,
                          ctaButton: { ...headerConfig.ctaButton!, variant: value },
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default</SelectItem>
                        <SelectItem value="outline">Outline</SelectItem>
                        <SelectItem value="ghost">Ghost</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={headerConfig.backgroundColor || '#ffffff'}
                      onChange={(e) =>
                        setHeaderConfig({ ...headerConfig, backgroundColor: e.target.value })
                      }
                      className="w-20 h-10"
                    />
                    <Input
                      value={headerConfig.backgroundColor || '#ffffff'}
                      onChange={(e) =>
                        setHeaderConfig({ ...headerConfig, backgroundColor: e.target.value })
                      }
                      placeholder="#ffffff"
                    />
                  </div>
                </div>
                <div>
                  <Label>Text Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={headerConfig.textColor || '#000000'}
                      onChange={(e) =>
                        setHeaderConfig({ ...headerConfig, textColor: e.target.value })
                      }
                      className="w-20 h-10"
                    />
                    <Input
                      value={headerConfig.textColor || '#000000'}
                      onChange={(e) =>
                        setHeaderConfig({ ...headerConfig, textColor: e.target.value })
                      }
                      placeholder="#000000"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={headerConfig.sticky}
                    onCheckedChange={(checked) =>
                      setHeaderConfig({ ...headerConfig, sticky: checked })
                    }
                  />
                  <Label>Sticky Header</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={headerConfig.transparent}
                    onCheckedChange={(checked) =>
                      setHeaderConfig({ ...headerConfig, transparent: checked })
                    }
                  />
                  <Label>Transparent</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={headerConfig.borderBottom || false}
                    onCheckedChange={(checked) =>
                      setHeaderConfig({ ...headerConfig, borderBottom: checked })
                    }
                  />
                  <Label>Border Bottom</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button onClick={handleSaveHeader} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Header'}
            </Button>
            <Button variant="outline" onClick={() => setShowPreview(!showPreview)}>
              <Eye className="h-4 w-4 mr-2" />
              {showPreview ? 'Hide' : 'Show'} Preview
            </Button>
          </div>
        </div>
      )}

      {/* Footer Builder */}
      {activeTab === 'footer' && footerConfig && (
        <div className="space-y-6">
          {/* Footer Columns */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Footer Columns</CardTitle>
                <Button variant="outline" size="sm" onClick={handleAddFooterColumn}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Column
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {footerConfig.columns.map((column) => (
                <Card key={column.id} className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <Input
                      value={column.title}
                      onChange={(e) =>
                        setFooterConfig({
                          ...footerConfig,
                          columns: footerConfig.columns.map(col =>
                            col.id === column.id ? { ...col, title: e.target.value } : col
                          ),
                        })
                      }
                      placeholder="Column Title"
                      className="max-w-xs"
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddFooterLink(column.id)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Link
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteFooterColumn(column.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {column.links.map((link) => (
                      <div key={link.id} className="flex items-center gap-2">
                        <Input
                          value={link.label}
                          onChange={(e) =>
                            handleUpdateFooterLink(column.id, link.id, { label: e.target.value })
                          }
                          placeholder="Link Label"
                          className="flex-1"
                        />
                        <Input
                          value={link.href}
                          onChange={(e) =>
                            handleUpdateFooterLink(column.id, link.id, { href: e.target.value })
                          }
                          placeholder="/link"
                          className="flex-1"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteFooterLink(column.id, link.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </CardContent>
          </Card>

          {/* Bottom Bar */}
          <Card>
            <CardHeader>
              <CardTitle>Bottom Bar</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Switch
                  checked={footerConfig.bottomBar.enabled}
                  onCheckedChange={(checked) =>
                    setFooterConfig({
                      ...footerConfig,
                      bottomBar: { ...footerConfig.bottomBar, enabled: checked },
                    })
                  }
                />
                <Label>Show Bottom Bar</Label>
              </div>
              {footerConfig.bottomBar.enabled && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Left Text</Label>
                    <Input
                      value={footerConfig.bottomBar.leftText || ''}
                      onChange={(e) =>
                        setFooterConfig({
                          ...footerConfig,
                          bottomBar: { ...footerConfig.bottomBar, leftText: e.target.value },
                        })
                      }
                      placeholder="© 2024 Company"
                    />
                  </div>
                  <div>
                    <Label>Center Text</Label>
                    <Input
                      value={footerConfig.bottomBar.centerText || ''}
                      onChange={(e) =>
                        setFooterConfig({
                          ...footerConfig,
                          bottomBar: { ...footerConfig.bottomBar, centerText: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Right Text</Label>
                    <Input
                      value={footerConfig.bottomBar.rightText || ''}
                      onChange={(e) =>
                        setFooterConfig({
                          ...footerConfig,
                          bottomBar: { ...footerConfig.bottomBar, rightText: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Social Links */}
          <Card>
            <CardHeader>
              <CardTitle>Social Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Switch
                  checked={footerConfig.socialLinks?.enabled || false}
                  onCheckedChange={(checked) =>
                    setFooterConfig({
                      ...footerConfig,
                      socialLinks: {
                        ...footerConfig.socialLinks!,
                        enabled: checked,
                        links: footerConfig.socialLinks?.links || [],
                      },
                    })
                  }
                />
                <Label>Show Social Links</Label>
              </div>
              {footerConfig.socialLinks?.enabled && (
                <div className="space-y-2">
                  {footerConfig.socialLinks.links.map((link) => (
                    <div key={link.id} className="flex items-center gap-2">
                      <Select
                        value={link.platform}
                        onValueChange={(value: SocialLink['platform']) =>
                          setFooterConfig({
                            ...footerConfig,
                            socialLinks: {
                              ...footerConfig.socialLinks!,
                              links: footerConfig.socialLinks!.links.map(l =>
                                l.id === link.id ? { ...l, platform: value } : l
                              ),
                            },
                          })
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="facebook">Facebook</SelectItem>
                          <SelectItem value="twitter">Twitter</SelectItem>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="linkedin">LinkedIn</SelectItem>
                          <SelectItem value="youtube">YouTube</SelectItem>
                          <SelectItem value="github">GitHub</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        value={link.url}
                        onChange={(e) =>
                          setFooterConfig({
                            ...footerConfig,
                            socialLinks: {
                              ...footerConfig.socialLinks!,
                              links: footerConfig.socialLinks!.links.map(l =>
                                l.id === link.id ? { ...l, url: e.target.value } : l
                              ),
                            },
                          })
                        }
                        placeholder="https://..."
                        className="flex-1"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setFooterConfig({
                            ...footerConfig,
                            socialLinks: {
                              ...footerConfig.socialLinks!,
                              links: footerConfig.socialLinks!.links.filter(l => l.id !== link.id),
                            },
                          })
                        }
                        className="text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newLink: SocialLink = {
                        id: Date.now().toString(),
                        platform: 'facebook',
                        url: '',
                      };
                      setFooterConfig({
                        ...footerConfig,
                        socialLinks: {
                          ...footerConfig.socialLinks!,
                          links: [...footerConfig.socialLinks!.links, newLink],
                        },
                      });
                    }}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Social Link
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={footerConfig.backgroundColor || '#1f2937'}
                      onChange={(e) =>
                        setFooterConfig({ ...footerConfig, backgroundColor: e.target.value })
                      }
                      className="w-20 h-10"
                    />
                    <Input
                      value={footerConfig.backgroundColor || '#1f2937'}
                      onChange={(e) =>
                        setFooterConfig({ ...footerConfig, backgroundColor: e.target.value })
                      }
                      placeholder="#1f2937"
                    />
                  </div>
                </div>
                <div>
                  <Label>Text Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={footerConfig.textColor || '#ffffff'}
                      onChange={(e) =>
                        setFooterConfig({ ...footerConfig, textColor: e.target.value })
                      }
                      className="w-20 h-10"
                    />
                    <Input
                      value={footerConfig.textColor || '#ffffff'}
                      onChange={(e) =>
                        setFooterConfig({ ...footerConfig, textColor: e.target.value })
                      }
                      placeholder="#ffffff"
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={footerConfig.borderTop || false}
                  onCheckedChange={(checked) =>
                    setFooterConfig({ ...footerConfig, borderTop: checked })
                  }
                />
                <Label>Border Top</Label>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button onClick={handleSaveFooter} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Footer'}
            </Button>
            <Button variant="outline" onClick={() => setShowPreview(!showPreview)}>
              <Eye className="h-4 w-4 mr-2" />
              {showPreview ? 'Hide' : 'Show'} Preview
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

