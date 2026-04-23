'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Layout,
  Palette,
  FileText,
  Mail,
  Bell,
  Image as ImageIcon,
  Eye,
  Settings,
  Wand2,
  Users,
  Folder,
  Code,
  Layers,
  Plus,
  Trash2,
  Edit,
  Save,
  Move,
  Copy,
  Upload,
  Download,
  Sparkles,
  Grid,
  Type,
  Video,
  Link as LinkIcon,
  Menu,
  Globe,
  FileCode,
  Package,
  Zap,
  Monitor,
  Smartphone,
  Tablet,
  DollarSign,
  HelpCircle,
  GripVertical,
  X,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  BarChart3,
  Clock,
  FolderKanban,
  TrendingUp,
} from 'lucide-react';
import formBuilderService, { Form, FormField, FieldType } from '@/services/formBuilderService';
import emailTemplateService, { EmailTemplate } from '@/services/emailTemplateService';
import notificationTemplateService, { NotificationTemplate, NotificationType } from '@/services/notificationTemplateService';
import whiteLabelService, { WhiteLabelConfig } from '@/services/whiteLabelService';
import contentManagerService, { ContentItem, ContentType } from '@/services/contentManagerService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { FormBuilderTab } from '@/components/no-code/FormBuilder';

// Header icon is not available in lucide-react, using Menu instead
const Header = Menu;

interface PageSection {
  id: string;
  type: 'hero' | 'features' | 'testimonials' | 'pricing' | 'faq' | 'text' | 'image' | 'video' | 'slider' | 'custom';
  content: any;
  order: number;
}

interface CustomPage {
  id: string;
  title: string;
  slug: string;
  sections: PageSection[];
  published: boolean;
  createdAt: string;
}

export default function NoCodeBuilderPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('pages');
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<CustomPage | null>(null);
  const [showPageBuilder, setShowPageBuilder] = useState(false);

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    try {
      const pagesRef = collection(db, 'customPages');
      const q = query(pagesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const pagesData: CustomPage[] = [];
      snapshot.forEach((doc) => {
        pagesData.push({
          id: doc.id,
          ...doc.data(),
        } as CustomPage);
      });
      
      setPages(pagesData);
    } catch (error: any) {
      console.error('Error loading pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'pages', label: 'Page Builder', icon: Layout },
    { id: 'theme', label: 'Theme Customizer', icon: Palette },
    { id: 'header', label: 'Header & Footer', icon: Header },
    { id: 'forms', label: 'Form Builder', icon: FileText },
    { id: 'emails', label: 'Email Templates', icon: Mail },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'branding', label: 'White Label', icon: ImageIcon },
    { id: 'cms', label: 'Content Manager', icon: FileCode },
    { id: 'dashboard', label: 'Dashboard Editor', icon: Monitor },
    { id: 'ai', label: 'AI Generator', icon: Sparkles },
    { id: 'roles', label: 'Feature Visibility', icon: Users },
    { id: 'media', label: 'Media Manager', icon: Folder },
    { id: 'scripts', label: 'Custom Scripts', icon: Code },
    { id: 'presets', label: 'Layout Presets', icon: Layers },
    { id: 'plugins', label: 'Plugins', icon: Package },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading no-code builder...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg p-8 shadow-lg">
          <h1 className="text-4xl font-bold flex items-center gap-3 mb-2">
            <Zap className="h-10 w-10" />
            No-Code Builder
          </h1>
          <p className="text-white/90 text-lg">Full control over your app without coding. Build custom pages, customize themes, and manage your entire application visually.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b overflow-x-auto bg-white rounded-t-lg p-2">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap rounded-t-lg ${
                  activeTab === tab.id
                    ? 'border-purple-600 text-purple-600 bg-purple-50 font-semibold'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Page Builder Tab */}
        {activeTab === 'pages' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Drag-and-Drop Page Builder</CardTitle>
                    <CardDescription>Create custom pages without coding</CardDescription>
                  </div>
                  <Button onClick={() => {
                    const newPage: CustomPage = {
                      id: '',
                      title: 'New Page',
                      slug: 'new-page',
                      sections: [],
                      published: false,
                      createdAt: new Date().toISOString(),
                    };
                    setSelectedPage(newPage);
                    setShowPageBuilder(true);
                  }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create New Page
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {pages.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No custom pages yet. Create your first page.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pages.map((page) => (
                      <Card key={page.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>{page.title}</CardTitle>
                            {page.published ? (
                              <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Published</span>
                            ) : (
                              <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">Draft</span>
                            )}
                          </div>
                          <CardDescription>/{page.slug}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedPage(page);
                                setShowPageBuilder(true);
                              }}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                // Delete page
                                if (confirm('Delete this page?')) {
                                  deleteDoc(doc(db, 'customPages', page.id));
                                  loadPages();
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {showPageBuilder && selectedPage && (
              <PageBuilderModal
                page={selectedPage}
                onClose={() => {
                  setShowPageBuilder(false);
                  setSelectedPage(null);
                  loadPages();
                }}
                onSave={async (updatedPage) => {
                  try {
                    if (updatedPage.id) {
                      await setDoc(doc(db, 'customPages', updatedPage.id), updatedPage);
                    } else {
                      const newDoc = doc(collection(db, 'customPages'));
                      await setDoc(newDoc, { ...updatedPage, id: newDoc.id });
                    }
                    toast.success('Page saved successfully');
                    loadPages();
                  } catch (error: any) {
                    toast.error('Failed to save page');
                  }
                }}
              />
            )}
          </div>
        )}

        {/* Theme Customizer Tab */}
        {activeTab === 'theme' && (
          <ThemeCustomizerTab />
        )}

        {/* Header & Footer Builder Tab */}
        {activeTab === 'header' && (
          <HeaderFooterBuilderTab />
        )}

        {/* Form Builder Tab */}
        {activeTab === 'forms' && (
          <FormBuilderTab />
        )}

        {/* Email Templates Tab */}
        {activeTab === 'emails' && (
          <EmailTemplateDesignerTab />
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <NotificationEditorTab />
        )}

        {/* White Label Tab */}
        {activeTab === 'branding' && (
          <WhiteLabelTab />
        )}

        {/* CMS Tab */}
        {activeTab === 'cms' && (
          <ContentManagerTab />
        )}

        {/* Dashboard Editor Tab */}
        {activeTab === 'dashboard' && (
          <DashboardLayoutEditorTab />
        )}

        {/* AI Generator Tab */}
        {activeTab === 'ai' && (
          <AIPageGeneratorTab />
        )}

        {/* Feature Visibility Tab */}
        {activeTab === 'roles' && (
          <RoleBasedVisibilityTab />
        )}

        {/* Media Manager Tab */}
        {activeTab === 'media' && (
          <MediaManagerTab />
        )}

        {/* Custom Scripts Tab */}
        {activeTab === 'scripts' && (
          <CustomScriptsTab />
        )}

        {/* Layout Presets Tab */}
        {activeTab === 'presets' && (
          <LayoutPresetsTab />
        )}

        {/* Plugins Tab */}
        {activeTab === 'plugins' && (
          <PluginSystemTab />
        )}
      </div>
    </div>
  );
}

// Page Builder Modal Component
function PageBuilderModal({ page, onClose, onSave }: { page: CustomPage; onClose: () => void; onSave: (page: CustomPage) => void }) {
  const [pageData, setPageData] = useState<CustomPage>(page);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  const sectionTypes = [
    { value: 'hero', label: 'Hero Banner', icon: ImageIcon, description: 'Large banner with headline and CTA' },
    { value: 'features', label: 'Features Section', icon: Grid, description: 'Showcase key features in a grid' },
    { value: 'testimonials', label: 'Testimonials', icon: Users, description: 'Customer reviews and testimonials' },
    { value: 'pricing', label: 'Pricing Table', icon: DollarSign, description: 'Display pricing plans' },
    { value: 'faq', label: 'FAQ Section', icon: HelpCircle, description: 'Frequently asked questions' },
    { value: 'text', label: 'Text Block', icon: Type, description: 'Rich text content block' },
    { value: 'image', label: 'Image', icon: ImageIcon, description: 'Single image with caption' },
    { value: 'video', label: 'Video', icon: Video, description: 'Embed video content' },
    { value: 'slider', label: 'Image Slider', icon: Layers, description: 'Carousel of images' },
    { value: 'gallery', label: 'Image Gallery', icon: Grid, description: 'Grid of images' },
    { value: 'cta', label: 'Call to Action', icon: Zap, description: 'Action button section' },
    { value: 'stats', label: 'Statistics', icon: BarChart3, description: 'Numbers and metrics' },
    { value: 'team', label: 'Team Section', icon: Users, description: 'Team members showcase' },
    { value: 'contact', label: 'Contact Form', icon: Mail, description: 'Contact form section' },
    { value: 'map', label: 'Map', icon: Globe, description: 'Embedded map' },
    { value: 'timeline', label: 'Timeline', icon: Clock, description: 'Chronological timeline' },
    { value: 'accordion', label: 'Accordion', icon: Menu, description: 'Collapsible content' },
    { value: 'tabs', label: 'Tabs', icon: Layers, description: 'Tabbed content' },
    { value: 'cards', label: 'Card Grid', icon: Grid, description: 'Grid of cards' },
    { value: 'table', label: 'Data Table', icon: FileText, description: 'Data table display' },
  ];

  const addSection = (type: string) => {
    const newSection: PageSection = {
      id: Math.random().toString(36).substr(2, 9),
      type: type as any,
      content: {},
      order: pageData.sections.length,
    };
    setPageData({
      ...pageData,
      sections: [...pageData.sections, newSection],
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Page Builder</h2>
            <Input
              value={pageData.title}
              onChange={(e) => setPageData({ ...pageData, title: e.target.value })}
              placeholder="Page Title"
              className="mt-2"
            />
            <Input
              value={pageData.slug}
              onChange={(e) => setPageData({ ...pageData, slug: e.target.value })}
              placeholder="page-slug"
              className="mt-2"
            />
          </div>
          <div className="flex gap-2">
            <Switch
              checked={pageData.published}
              onCheckedChange={(checked) => setPageData({ ...pageData, published: checked })}
            />
            <Label>Published</Label>
            <Button onClick={() => onSave(pageData)}>
              <Save className="h-4 w-4 mr-2" />
              Save
            </Button>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
        <div className="p-6 grid grid-cols-4 gap-6">
          <div className="col-span-1">
            <h3 className="font-semibold mb-4">Add Sections</h3>
            <div className="space-y-2">
              {sectionTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <Button
                    key={type.value}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => addSection(type.value)}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {type.label}
                  </Button>
                );
              })}
            </div>
          </div>
          <div className="col-span-3">
            <h3 className="font-semibold mb-4">Page Sections</h3>
            <div className="space-y-4">
              {pageData.sections.map((section, index) => (
                <Card key={section.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">{section.type}</span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <Move className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPageData({
                            ...pageData,
                            sections: pageData.sections.filter(s => s.id !== section.id),
                          });
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500">Section {index + 1}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Section Preview Component
function SectionPreview({ section }: { section: PageSection }) {
  const content = section.content || {};
  
  switch (section.type) {
    case 'hero':
      return (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-12 rounded-lg text-center">
          <h2 className="text-4xl font-bold mb-4">{content.headline || 'Hero Headline'}</h2>
          <p className="text-xl mb-6">{content.subheadline || 'Hero subheadline text'}</p>
          <Button className="bg-white text-purple-600 hover:bg-gray-100">
            {content.ctaText || 'Get Started'}
          </Button>
        </div>
      );
    case 'text':
      return (
        <div className="prose max-w-none">
          <p>{content.text || 'Add your text content here...'}</p>
        </div>
      );
    case 'image':
      return (
        <div className="text-center">
          <img 
            src={content.imageUrl || 'https://via.placeholder.com/800x400'} 
            alt={content.alt || 'Image'} 
            className="rounded-lg mx-auto"
          />
          {content.caption && <p className="text-sm text-gray-500 mt-2">{content.caption}</p>}
        </div>
      );
    case 'features':
      return (
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-2">Feature {i}</h3>
                <p className="text-sm text-gray-600">Feature description</p>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    default:
      return (
        <div className="p-8 border-2 border-dashed border-gray-300 rounded-lg text-center text-gray-400">
          <p className="capitalize">{section.type} Section</p>
          <p className="text-sm mt-2">Configure this section in the editor</p>
        </div>
      );
  }
}

// Section Editor Component
function SectionEditor({ section, onUpdate }: { section: PageSection; onUpdate: (updates: any) => void }) {
  const content = section.content || {};
  
  return (
    <div className="space-y-4">
      {section.type === 'hero' && (
        <>
          <div>
            <Label>Headline</Label>
            <Input
              value={content.headline || ''}
              onChange={(e) => onUpdate({ headline: e.target.value })}
              placeholder="Enter headline"
            />
          </div>
          <div>
            <Label>Subheadline</Label>
            <Input
              value={content.subheadline || ''}
              onChange={(e) => onUpdate({ subheadline: e.target.value })}
              placeholder="Enter subheadline"
            />
          </div>
          <div>
            <Label>CTA Button Text</Label>
            <Input
              value={content.ctaText || ''}
              onChange={(e) => onUpdate({ ctaText: e.target.value })}
              placeholder="Get Started"
            />
          </div>
        </>
      )}
      {section.type === 'text' && (
        <div>
          <Label>Text Content</Label>
          <Textarea
            value={content.text || ''}
            onChange={(e) => onUpdate({ text: e.target.value })}
            rows={6}
            placeholder="Enter your text content..."
          />
        </div>
      )}
      {section.type === 'image' && (
        <>
          <div>
            <Label>Image URL</Label>
            <Input
              value={content.imageUrl || ''}
              onChange={(e) => onUpdate({ imageUrl: e.target.value })}
              placeholder="https://example.com/image.jpg"
            />
          </div>
          <div>
            <Label>Alt Text</Label>
            <Input
              value={content.alt || ''}
              onChange={(e) => onUpdate({ alt: e.target.value })}
              placeholder="Image description"
            />
          </div>
          <div>
            <Label>Caption</Label>
            <Input
              value={content.caption || ''}
              onChange={(e) => onUpdate({ caption: e.target.value })}
              placeholder="Optional caption"
            />
          </div>
        </>
      )}
    </div>
  );
}

// Section Properties Editor Component
function SectionPropertiesEditor({ section, onUpdate }: { section: PageSection; onUpdate: (updates: any) => void }) {
  const content = section.content || {};
  
  return (
    <div className="space-y-4">
      <div>
        <Label>Background Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={content.backgroundColor || '#ffffff'}
            onChange={(e) => onUpdate({ backgroundColor: e.target.value })}
          />
          <Input
            value={content.backgroundColor || '#ffffff'}
            onChange={(e) => onUpdate({ backgroundColor: e.target.value })}
          />
        </div>
      </div>
      <div>
        <Label>Padding</Label>
        <Select
          value={content.padding || 'medium'}
          onValueChange={(value) => onUpdate({ padding: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            <SelectItem value="small">Small</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="large">Large</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Text Alignment</Label>
        <Select
          value={content.textAlign || 'left'}
          onValueChange={(value) => onUpdate({ textAlign: value })}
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
  );
}

// Placeholder components for other tabs
function ThemeCustomizerTab() {
  const [theme, setTheme] = useState({
    primaryColor: '#3b82f6',
    secondaryColor: '#8b5cf6',
    backgroundColor: '#ffffff',
    textColor: '#000000',
    fontSize: 16,
    fontFamily: 'Inter',
    borderRadius: 8,
    animationStyle: 'fade',
    darkMode: false,
  });

  useEffect(() => {
    const styleId = 'theme-preview-dynamic-styles';
    let styleElement = document.getElementById(styleId) as HTMLStyleElement;
    
    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }
    
    styleElement.textContent = `
      .theme-preview-live {
        background-color: ${theme.backgroundColor};
        color: ${theme.textColor};
      }
      .theme-preview-live h2 {
        color: ${theme.primaryColor};
        font-size: ${theme.fontSize * 2}px;
      }
      .theme-preview-live .theme-preview-btn {
        background-color: ${theme.primaryColor};
      }
    `;
    
    return () => {
      const element = document.getElementById(styleId);
      if (element) {
        element.remove();
      }
    };
  }, [theme]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Theme Customizer (Live Preview)</CardTitle>
        <CardDescription>Change colors, fonts, and styles with live preview</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Primary Color</Label>
            <div className="flex gap-2">
              <Input type="color" value={theme.primaryColor} onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })} />
              <Input value={theme.primaryColor} onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Secondary Color</Label>
            <div className="flex gap-2">
              <Input type="color" value={theme.secondaryColor} onChange={(e) => setTheme({ ...theme, secondaryColor: e.target.value })} />
              <Input value={theme.secondaryColor} onChange={(e) => setTheme({ ...theme, secondaryColor: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Font Size</Label>
            <Input type="number" value={theme.fontSize} onChange={(e) => setTheme({ ...theme, fontSize: parseInt(e.target.value) })} />
          </div>
          <div>
            <Label id="font-family-label" htmlFor="font-family-select">Font Family</Label>
            <Select
              value={theme.fontFamily}
              onValueChange={(value) => setTheme({ ...theme, fontFamily: value })}
            >
              <SelectTrigger 
                id="font-family-select"
                aria-label="Font Family"
                aria-labelledby="font-family-label"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Inter">Inter</SelectItem>
                <SelectItem value="Roboto">Roboto</SelectItem>
                <SelectItem value="Open Sans">Open Sans</SelectItem>
                <SelectItem value="Poppins">Poppins</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="p-8 border rounded-lg theme-preview-live">
          <h2>Live Preview</h2>
          <Button className="theme-preview-btn">Primary Button</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function HeaderFooterBuilderTab() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Header & Footer Builder</CardTitle>
          <CardDescription>Customize navigation, logo, and footer</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">The Header & Footer Builder is available in a dedicated page.</p>
          <Button onClick={() => window.location.href = '/admin/header-footer'}>
            <Layout className="h-4 w-4 mr-2" />
            Open Header & Footer Builder
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// Form Builder Tab - Imported from separate component

function EmailTemplateDesignerTab() {
  const { user } = useUser();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const allTemplates = await emailTemplateService.getAllTemplates();
      setTemplates(allTemplates);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = () => {
    if (!user) return;
    const newTemplate: EmailTemplate = {
      name: 'New Template',
      subject: 'Email Subject',
      html: '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;"><h1>Hello {{name}}!</h1><p>This is your email template.</p></div>',
      text: 'Hello {{name}}! This is your email template.',
      variables: ['name', 'email'],
      category: 'custom',
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    };
    setSelectedTemplate(newTemplate);
    setShowEditor(true);
  };

  const handleSaveTemplate = async (template: EmailTemplate) => {
    if (!user) return;
    try {
      const result = await emailTemplateService.saveTemplate({
        ...template,
        createdBy: user.uid,
      });
      if (result.success) {
        toast.success('Template saved successfully!');
        setShowEditor(false);
        setSelectedTemplate(null);
        loadTemplates();
      } else {
        toast.error(result.error || 'Failed to save template');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save template');
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    try {
      const result = await emailTemplateService.deleteTemplate(templateId);
      if (result.success) {
        toast.success('Template deleted successfully!');
        loadTemplates();
      } else {
        toast.error(result.error || 'Failed to delete template');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete template');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading templates...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Email Template Designer</CardTitle>
              <CardDescription>Design email templates with drag-and-drop</CardDescription>
            </div>
            <Button onClick={handleCreateTemplate}>
              <Plus className="h-4 w-4 mr-2" />
              Create Template
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {templates.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Mail className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No templates yet. Create your first template.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((template) => (
                <Card key={template.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <Badge variant="outline">{template.category || 'custom'}</Badge>
                    </div>
                    <CardDescription>{template.subject}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedTemplate(template);
                          setShowEditor(true);
                        }}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteTemplate(template.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showEditor && selectedTemplate && (
        <EmailTemplateEditor
          template={selectedTemplate}
          onClose={() => {
            setShowEditor(false);
            setSelectedTemplate(null);
          }}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}

function EmailTemplateEditor({ template, onClose, onSave }: { template: EmailTemplate; onClose: () => void; onSave: (template: EmailTemplate) => void }) {
  const [templateData, setTemplateData] = useState<EmailTemplate>(template);
  const [previewVariables, setPreviewVariables] = useState<Record<string, string>>({});

  useEffect(() => {
    const vars: Record<string, string> = {};
    templateData.variables?.forEach(v => {
      vars[v] = `Sample ${v}`;
    });
    setPreviewVariables(vars);
  }, [templateData.variables]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex-1">
            <Input
              value={templateData.name}
              onChange={(e) => setTemplateData({ ...templateData, name: e.target.value })}
              placeholder="Template Name"
              className="text-2xl font-bold border-0 p-0 mb-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={() => onSave(templateData)}>
              <Save className="h-4 w-4 mr-2" />
              Save Template
            </Button>
            <Button variant="outline" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 p-6">
          <div>
            <h3 className="font-semibold mb-4">Template Editor</h3>
            <div className="space-y-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={templateData.category || 'custom'}
                  onValueChange={(value: any) => setTemplateData({ ...templateData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="transactional">Transactional</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="notification">Notification</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Subject</Label>
                <Input
                  value={templateData.subject}
                  onChange={(e) => setTemplateData({ ...templateData, subject: e.target.value })}
                  placeholder="Email Subject"
                />
              </div>
              <div>
                <Label>HTML Content</Label>
                <Textarea
                  value={templateData.html}
                  onChange={(e) => setTemplateData({ ...templateData, html: e.target.value })}
                  rows={15}
                  className="font-mono text-sm"
                />
              </div>
              <div>
                <Label>Available Variables (comma-separated)</Label>
                <Input
                  value={templateData.variables?.join(', ') || ''}
                  onChange={(e) => setTemplateData({
                    ...templateData,
                    variables: e.target.value.split(',').map(v => v.trim()).filter(Boolean),
                  })}
                  placeholder="name, email, company"
                />
                <p className="text-xs text-gray-500 mt-1">Use {'{{'}variable{'}}'} in your template</p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Preview</h3>
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="mb-2 text-sm font-semibold">{templateData.subject}</div>
              <div
                dangerouslySetInnerHTML={{
                  __html: emailTemplateService.renderTemplate(templateData, previewVariables).html,
                }}
                className="bg-white p-4 rounded border"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationEditorTab() {
  const { user } = useUser();
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplate | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const allTemplates = await notificationTemplateService.getAllTemplates();
      setTemplates(allTemplates);
    } catch (error) {
      console.error('Error loading notification templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = () => {
    if (!user) return;
    const newTemplate: NotificationTemplate = {
      name: 'New Notification',
      type: 'push',
      message: 'Notification message',
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    };
    setSelectedTemplate(newTemplate);
    setShowEditor(true);
  };

  const handleSaveTemplate = async (template: NotificationTemplate) => {
    if (!user) return;
    try {
      const result = await notificationTemplateService.saveTemplate({
        ...template,
        createdBy: user.uid,
      });
      if (result.success) {
        toast.success('Template saved successfully!');
        setShowEditor(false);
        setSelectedTemplate(null);
        loadTemplates();
      } else {
        toast.error(result.error || 'Failed to save template');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save template');
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    try {
      const result = await notificationTemplateService.deleteTemplate(templateId);
      if (result.success) {
        toast.success('Template deleted successfully!');
        loadTemplates();
      } else {
        toast.error(result.error || 'Failed to delete template');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete template');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading templates...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Notification Editor</CardTitle>
              <CardDescription>Edit push notifications, email & SMS templates</CardDescription>
            </div>
            <Button onClick={handleCreateTemplate}>
              <Plus className="h-4 w-4 mr-2" />
              Create Template
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {templates.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Bell className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No templates yet. Create your first template.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((template) => (
                <Card key={template.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <div className="flex gap-2">
                        <Badge variant={template.enabled ? 'default' : 'outline'}>
                          {template.type}
                        </Badge>
                        {template.enabled ? (
                          <Badge className="bg-green-100 text-green-800">Enabled</Badge>
                        ) : (
                          <Badge variant="outline">Disabled</Badge>
                        )}
                      </div>
                    </div>
                    <CardDescription>{template.message}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedTemplate(template);
                          setShowEditor(true);
                        }}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteTemplate(template.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showEditor && selectedTemplate && (
        <NotificationTemplateEditor
          template={selectedTemplate}
          onClose={() => {
            setShowEditor(false);
            setSelectedTemplate(null);
          }}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}

function NotificationTemplateEditor({ template, onClose, onSave }: { template: NotificationTemplate; onClose: () => void; onSave: (template: NotificationTemplate) => void }) {
  const [templateData, setTemplateData] = useState<NotificationTemplate>(template);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex-1">
            <Input
              value={templateData.name}
              onChange={(e) => setTemplateData({ ...templateData, name: e.target.value })}
              placeholder="Template Name"
              className="text-2xl font-bold border-0 p-0 mb-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={() => onSave(templateData)}>
              <Save className="h-4 w-4 mr-2" />
              Save Template
            </Button>
            <Button variant="outline" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <Label>Notification Type</Label>
            <Select
              value={templateData.type}
              onValueChange={(value: NotificationType) => setTemplateData({ ...templateData, type: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="push">Push Notification</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {templateData.type === 'push' && (
            <div>
              <Label>Title</Label>
              <Input
                value={templateData.title || ''}
                onChange={(e) => setTemplateData({ ...templateData, title: e.target.value })}
                placeholder="Notification Title"
              />
            </div>
          )}

          {templateData.type === 'push' && (
            <div>
              <Label>Message</Label>
              <Textarea
                value={templateData.message}
                onChange={(e) => setTemplateData({ ...templateData, message: e.target.value })}
                rows={4}
                placeholder="Notification message"
              />
            </div>
          )}

          {templateData.type === 'email' && (
            <>
              <div>
                <Label>Email Subject</Label>
                <Input
                  value={templateData.emailSubject || ''}
                  onChange={(e) => setTemplateData({ ...templateData, emailSubject: e.target.value })}
                  placeholder="Email Subject"
                />
              </div>
              <div>
                <Label>Email Body</Label>
                <Textarea
                  value={templateData.emailBody || ''}
                  onChange={(e) => setTemplateData({ ...templateData, emailBody: e.target.value })}
                  rows={10}
                  placeholder="Email body content"
                />
              </div>
            </>
          )}

          {templateData.type === 'sms' && (
            <div>
              <Label>SMS Body</Label>
              <Textarea
                value={templateData.smsBody || ''}
                onChange={(e) => setTemplateData({ ...templateData, smsBody: e.target.value })}
                rows={4}
                placeholder="SMS message (160 characters max)"
                maxLength={160}
              />
              <p className="text-xs text-gray-500 mt-1">
                {templateData.smsBody?.length || 0} / 160 characters
              </p>
            </div>
          )}

          <div>
            <Label>Trigger (optional)</Label>
            <Input
              value={templateData.trigger || ''}
              onChange={(e) => setTemplateData({ ...templateData, trigger: e.target.value })}
              placeholder="e.g., invoice_created, payment_received"
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              checked={templateData.enabled}
              onCheckedChange={(checked) => setTemplateData({ ...templateData, enabled: checked })}
            />
            <Label>Enabled</Label>
          </div>
        </div>
      </div>
    </div>
  );
}

function WhiteLabelTab() {
  const { user } = useUser();
  const [config, setConfig] = useState<WhiteLabelConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      loadConfig();
    } else {
      // If user is not loaded yet, wait a bit and try again
      const timer = setTimeout(() => {
        if (!user) {
          setLoading(false);
          // Set default config even without user (will be updated when user loads)
          const defaultConfig = whiteLabelService.getDefaultConfig('system');
          setConfig(defaultConfig as WhiteLabelConfig);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const loadConfig = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const existingConfig = await whiteLabelService.getConfig();
      if (existingConfig) {
        setConfig(existingConfig);
      } else {
        // If no config exists, use default
        const defaultConfig = whiteLabelService.getDefaultConfig(user.uid);
        setConfig(defaultConfig as WhiteLabelConfig);
      }
    } catch (error: any) {
      console.error('Error loading white label config:', error);
      // If permission denied, still show default config
      if (error.code === 'permission-denied') {
        console.warn('Permission denied for white label config, using default');
        const defaultConfig = whiteLabelService.getDefaultConfig(user.uid);
        setConfig(defaultConfig as WhiteLabelConfig);
      } else {
        toast.error('Failed to load white label settings');
        // Still set default config so user can continue
        const defaultConfig = whiteLabelService.getDefaultConfig(user.uid);
        setConfig(defaultConfig as WhiteLabelConfig);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config || !user) return;
    setSaving(true);
    try {
      const result = await whiteLabelService.saveConfig({
        ...config,
        createdBy: user.uid,
      });
      if (result.success) {
        toast.success('White label settings saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save settings');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return <div className="text-center py-8">Loading white label settings...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>White Label / Custom Branding</CardTitle>
          <CardDescription>Remove branding and add your own</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-2">
            <Switch
              checked={config.enabled}
              onCheckedChange={(checked) => setConfig({ ...config, enabled: checked })}
            />
            <Label>Enable White Label</Label>
          </div>

          {config.enabled && (
            <>
              <div>
                <h3 className="font-semibold mb-4">Branding</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Company Name</Label>
                    <Input
                      value={config.branding.companyName}
                      onChange={(e) => setConfig({
                        ...config,
                        branding: { ...config.branding, companyName: e.target.value },
                      })}
                    />
                  </div>
                  <div>
                    <Label>Logo URL</Label>
                    <Input
                      value={config.branding.logoUrl || ''}
                      onChange={(e) => setConfig({
                        ...config,
                        branding: { ...config.branding, logoUrl: e.target.value },
                      })}
                      placeholder="/logo.png"
                    />
                  </div>
                  <div>
                    <Label>Favicon URL</Label>
                    <Input
                      value={config.branding.faviconUrl || ''}
                      onChange={(e) => setConfig({
                        ...config,
                        branding: { ...config.branding, faviconUrl: e.target.value },
                      })}
                      placeholder="/favicon.ico"
                    />
                  </div>
                  <div>
                    <Label>Primary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={config.branding.primaryColor}
                        onChange={(e) => setConfig({
                          ...config,
                          branding: { ...config.branding, primaryColor: e.target.value },
                        })}
                        className="w-20 h-10"
                      />
                      <Input
                        value={config.branding.primaryColor}
                        onChange={(e) => setConfig({
                          ...config,
                          branding: { ...config.branding, primaryColor: e.target.value },
                        })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Secondary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={config.branding.secondaryColor}
                        onChange={(e) => setConfig({
                          ...config,
                          branding: { ...config.branding, secondaryColor: e.target.value },
                        })}
                        className="w-20 h-10"
                      />
                      <Input
                        value={config.branding.secondaryColor}
                        onChange={(e) => setConfig({
                          ...config,
                          branding: { ...config.branding, secondaryColor: e.target.value },
                        })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Accent Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={config.branding.accentColor}
                        onChange={(e) => setConfig({
                          ...config,
                          branding: { ...config.branding, accentColor: e.target.value },
                        })}
                        className="w-20 h-10"
                      />
                      <Input
                        value={config.branding.accentColor}
                        onChange={(e) => setConfig({
                          ...config,
                          branding: { ...config.branding, accentColor: e.target.value },
                        })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Email Branding</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>From Name</Label>
                    <Input
                      value={config.emailBranding.fromName}
                      onChange={(e) => setConfig({
                        ...config,
                        emailBranding: { ...config.emailBranding, fromName: e.target.value },
                      })}
                    />
                  </div>
                  <div>
                    <Label>From Email</Label>
                    <Input
                      type="email"
                      value={config.emailBranding.fromEmail}
                      onChange={(e) => setConfig({
                        ...config,
                        emailBranding: { ...config.emailBranding, fromEmail: e.target.value },
                      })}
                    />
                  </div>
                  <div>
                    <Label>Reply-To Email (optional)</Label>
                    <Input
                      type="email"
                      value={config.emailBranding.replyTo || ''}
                      onChange={(e) => setConfig({
                        ...config,
                        emailBranding: { ...config.emailBranding, replyTo: e.target.value },
                      })}
                    />
                  </div>
                  <div>
                    <Label>Email Logo URL (optional)</Label>
                    <Input
                      value={config.emailBranding.logoUrl || ''}
                      onChange={(e) => setConfig({
                        ...config,
                        emailBranding: { ...config.emailBranding, logoUrl: e.target.value },
                      })}
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Advanced</h3>
                <div className="space-y-4">
                  <div>
                    <Label>Custom Domain (optional)</Label>
                    <Input
                      value={config.customDomain || ''}
                      onChange={(e) => setConfig({ ...config, customDomain: e.target.value })}
                      placeholder="app.yourdomain.com"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={config.removeBranding}
                      onCheckedChange={(checked) => setConfig({ ...config, removeBranding: checked })}
                    />
                    <Label>Remove All BlizFlow Branding</Label>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="flex gap-2 pt-4 border-t">
            <Button onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ContentManagerTab() {
  const { user } = useUser();
  const [content, setContent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [filterType, setFilterType] = useState<ContentType | 'all'>('all');
  const [filterPublished, setFilterPublished] = useState<'all' | true | false>('all');

  useEffect(() => {
    loadContent();
  }, [filterType, filterPublished]);

  const loadContent = async () => {
    setLoading(true);
    try {
      let allContent = await contentManagerService.getAllContent();
      
      if (filterType !== 'all') {
        allContent = allContent.filter(c => c.type === filterType);
      }
      if (filterPublished !== 'all') {
        allContent = allContent.filter(c => c.published === filterPublished);
      }
      
      setContent(allContent);
    } catch (error) {
      console.error('Error loading content:', error);
      toast.error('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateContent = (type: ContentType) => {
    if (!user) return;
    const newContent: ContentItem = {
      type,
      title: 'New ' + type,
      slug: '',
      content: '',
      published: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    };
    setSelectedContent(newContent);
    setShowEditor(true);
  };

  const handleSaveContent = async (item: ContentItem) => {
    if (!user) return;
    try {
      const result = await contentManagerService.saveContent({
        ...item,
        createdBy: user.uid,
      });
      if (result.success) {
        toast.success('Content saved successfully!');
        setShowEditor(false);
        setSelectedContent(null);
        loadContent();
      } else {
        toast.error(result.error || 'Failed to save content');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save content');
    }
  };

  const handleDeleteContent = async (contentId: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;
    try {
      const result = await contentManagerService.deleteContent(contentId);
      if (result.success) {
        toast.success('Content deleted successfully!');
        loadContent();
      } else {
        toast.error(result.error || 'Failed to delete content');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete content');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading content...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Dynamic Content Manager (CMS)</CardTitle>
              <CardDescription>Manage blog posts, announcements, FAQs</CardDescription>
            </div>
            <div className="flex gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Content
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Content</DialogTitle>
                    <DialogDescription>Select the type of content to create</DialogDescription>
                  </DialogHeader>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <Button variant="outline" onClick={() => { handleCreateContent('blog'); }}>Blog Post</Button>
                    <Button variant="outline" onClick={() => { handleCreateContent('announcement'); }}>Announcement</Button>
                    <Button variant="outline" onClick={() => { handleCreateContent('faq'); }}>FAQ</Button>
                    <Button variant="outline" onClick={() => { handleCreateContent('page'); }}>Page</Button>
                    <Button variant="outline" onClick={() => { handleCreateContent('article'); }}>Article</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="blog">Blog</SelectItem>
                <SelectItem value="announcement">Announcement</SelectItem>
                <SelectItem value="faq">FAQ</SelectItem>
                <SelectItem value="page">Page</SelectItem>
                <SelectItem value="article">Article</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(filterPublished)} onValueChange={(value: any) => setFilterPublished(value === 'all' ? 'all' : value === 'true')}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="true">Published</SelectItem>
                <SelectItem value="false">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {content.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileCode className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No content yet. Create your first content.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {content.map((item) => (
                <Card key={item.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{item.title}</CardTitle>
                        <CardDescription>
                          {item.type} • /{item.slug} • {item.published ? 'Published' : 'Draft'}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        {item.published ? (
                          <Badge className="bg-green-100 text-green-800">Published</Badge>
                        ) : (
                          <Badge variant="outline">Draft</Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{item.excerpt || item.content.substring(0, 100)}...</p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedContent(item);
                          setShowEditor(true);
                        }}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteContent(item.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showEditor && selectedContent && (
        <ContentEditor
          content={selectedContent}
          onClose={() => {
            setShowEditor(false);
            setSelectedContent(null);
          }}
          onSave={handleSaveContent}
        />
      )}
    </div>
  );
}

function ContentEditor({ content, onClose, onSave }: { content: ContentItem; onClose: () => void; onSave: (content: ContentItem) => void }) {
  const [contentData, setContentData] = useState<ContentItem>(content);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex-1">
            <Input
              value={contentData.title}
              onChange={(e) => setContentData({ ...contentData, title: e.target.value })}
              placeholder="Content Title"
              className="text-2xl font-bold border-0 p-0 mb-2"
            />
            <Input
              value={contentData.slug}
              onChange={(e) => setContentData({ ...contentData, slug: e.target.value })}
              placeholder="slug"
              className="text-sm"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                checked={contentData.published}
                onCheckedChange={(checked) => setContentData({ ...contentData, published: checked })}
              />
              <Label>Published</Label>
            </div>
            <Button onClick={() => onSave(contentData)}>
              <Save className="h-4 w-4 mr-2" />
              Save Content
            </Button>
            <Button variant="outline" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <Label>Excerpt (optional)</Label>
            <Textarea
              value={contentData.excerpt || ''}
              onChange={(e) => setContentData({ ...contentData, excerpt: e.target.value })}
              rows={2}
              placeholder="Short description"
            />
          </div>
          <div>
            <Label>Content</Label>
            <Textarea
              value={contentData.content}
              onChange={(e) => setContentData({ ...contentData, content: e.target.value })}
              rows={20}
              placeholder="Write your content here..."
            />
          </div>
          <div>
            <Label>Featured Image URL (optional)</Label>
            <Input
              value={contentData.featuredImage || ''}
              onChange={(e) => setContentData({ ...contentData, featuredImage: e.target.value })}
              placeholder="/image.jpg"
            />
          </div>
          <div>
            <Label>Tags (comma-separated, optional)</Label>
            <Input
              value={contentData.tags?.join(', ') || ''}
              onChange={(e) => setContentData({
                ...contentData,
                tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean),
              })}
              placeholder="tag1, tag2, tag3"
            />
          </div>
          <div>
            <Label>Category (optional)</Label>
            <Input
              value={contentData.category || ''}
              onChange={(e) => setContentData({ ...contentData, category: e.target.value })}
              placeholder="Category"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardLayoutEditorTab() {
  const { user } = useUser();
  const [widgets, setWidgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWidgets();
  }, []);

  const loadWidgets = async () => {
    setLoading(true);
    try {
      // Load dashboard widgets configuration
      if (user) {
        const widgetsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'dashboard'));
        if (widgetsDoc.exists()) {
          setWidgets(widgetsDoc.data().widgets || []);
        }
      }
    } catch (error) {
      console.error('Error loading widgets:', error);
    } finally {
      setLoading(false);
    }
  };

  const availableWidgets = [
    { id: 'revenue', name: 'Revenue Chart', icon: DollarSign },
    { id: 'invoices', name: 'Recent Invoices', icon: FileText },
    { id: 'clients', name: 'Top Clients', icon: Users },
    { id: 'expenses', name: 'Expenses Overview', icon: TrendingUp },
    { id: 'projects', name: 'Active Projects', icon: FolderKanban },
  ];

  const handleToggleWidget = async (widgetId: string) => {
    if (!user) return;
    
    const widgetExists = widgets.some((w: any) => w.id === widgetId);
    const newWidgets = widgetExists
      ? widgets.filter((w: any) => w.id !== widgetId)
      : [...widgets, { id: widgetId, enabled: true, order: widgets.length }];

    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'dashboard'), {
        widgets: newWidgets,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setWidgets(newWidgets);
      toast.success('Dashboard layout updated!');
    } catch (error) {
      console.error('Error updating dashboard:', error);
      toast.error('Failed to update dashboard');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading dashboard editor...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>User Dashboard Layout Editor</CardTitle>
        <CardDescription>Customize which widgets appear on the dashboard</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {availableWidgets.map((widget) => {
            const Icon = widget.icon;
            const isEnabled = widgets.some((w: any) => w.id === widget.id);
            return (
              <Card key={widget.id} className={isEnabled ? 'border-blue-500' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 text-gray-600" />
                      <span className="font-medium">{widget.name}</span>
                    </div>
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={() => handleToggleWidget(widget.id)}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground">
          Toggle widgets on/off to customize your dashboard layout. Changes apply immediately.
        </p>
      </CardContent>
    </Card>
  );
}

function AIPageGeneratorTab() {
  const { user } = useUser();
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedPage, setGeneratedPage] = useState<any>(null);

  const handleGenerate = async () => {
    if (!prompt.trim() || !user) return;
    
    setGenerating(true);
    try {
      // Simulate AI generation (replace with actual AI API call)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockPage = {
        title: prompt.split(' ').slice(0, 5).join(' '),
        slug: prompt.toLowerCase().replace(/\s+/g, '-').slice(0, 50),
        sections: [
          {
            id: '1',
            type: 'hero',
            content: {
              headline: prompt,
              subheadline: 'Generated with AI',
              ctaText: 'Get Started',
            },
            order: 0,
          },
        ],
        published: false,
      };
      
      setGeneratedPage(mockPage);
      toast.success('Page generated successfully! Review and save when ready.');
    } catch (error) {
      console.error('Error generating page:', error);
      toast.error('Failed to generate page');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveGeneratedPage = async () => {
    if (!generatedPage || !user) return;
    
    try {
      const newDoc = doc(collection(db, 'customPages'));
      await setDoc(newDoc, {
        ...generatedPage,
        id: newDoc.id,
        createdAt: new Date().toISOString(),
        createdBy: user.uid,
      });
      toast.success('Page saved successfully!');
      setGeneratedPage(null);
      setPrompt('');
    } catch (error) {
      console.error('Error saving page:', error);
      toast.error('Failed to save page');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          AI-Powered Page Generator
        </CardTitle>
        <CardDescription>Describe your page and let AI create it for you</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Page Description</Label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Create a landing page for a SaaS product with hero section, features, pricing, and testimonials"
            rows={4}
            className="mt-2"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Describe what you want your page to include. Be as detailed as possible.
          </p>
        </div>
        <Button onClick={handleGenerate} disabled={generating || !prompt.trim()}>
          {generating ? (
            <>
              <Wand2 className="h-4 w-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Page
            </>
          )}
        </Button>

        {generatedPage && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="text-green-800">Generated Page Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Title: {generatedPage.title}</Label>
              </div>
              <div>
                <Label>Slug: /{generatedPage.slug}</Label>
              </div>
              <div>
                <Label>Sections: {generatedPage.sections.length}</Label>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSaveGeneratedPage} className="flex-1">
                  <Save className="h-4 w-4 mr-2" />
                  Save Page
                </Button>
                <Button variant="outline" onClick={() => setGeneratedPage(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}

function RoleBasedVisibilityTab() {
  const { user } = useUser();
  const [features, setFeatures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFeatures();
  }, []);

  const loadFeatures = async () => {
    setLoading(true);
    try {
      if (user) {
        const featuresDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'featureVisibility'));
        if (featuresDoc.exists()) {
          setFeatures(featuresDoc.data().features || []);
        } else {
          // Default features
          setFeatures([
            { id: 'invoices', name: 'Invoices', roles: ['owner', 'staff', 'customer'] },
            { id: 'clients', name: 'Clients', roles: ['owner', 'staff'] },
            { id: 'expenses', name: 'Expenses', roles: ['owner', 'staff'] },
            { id: 'reports', name: 'Reports', roles: ['owner', 'staff'] },
            { id: 'products', name: 'Products', roles: ['owner', 'staff', 'customer'] },
          ]);
        }
      }
    } catch (error) {
      console.error('Error loading features:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRole = async (featureId: string, role: string) => {
    if (!user) return;
    
    const updatedFeatures = features.map((f: any) => {
      if (f.id === featureId) {
        const roles = f.roles || [];
        const newRoles = roles.includes(role)
          ? roles.filter((r: string) => r !== role)
          : [...roles, role];
        return { ...f, roles: newRoles };
      }
      return f;
    });

    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'featureVisibility'), {
        features: updatedFeatures,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setFeatures(updatedFeatures);
      toast.success('Feature visibility updated!');
    } catch (error) {
      console.error('Error updating features:', error);
      toast.error('Failed to update feature visibility');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading feature visibility settings...</div>;
  }

  const roles = ['owner', 'staff', 'customer'];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Role-Based Feature Visibility</CardTitle>
        <CardDescription>Control which features are visible to different user roles</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-4 font-semibold text-sm border-b pb-2">
            <div>Feature</div>
            {roles.map(role => (
              <div key={role} className="text-center capitalize">{role}</div>
            ))}
          </div>
          {features.map((feature: any) => (
            <div key={feature.id} className="grid grid-cols-4 gap-4 items-center py-2 border-b">
              <div className="font-medium">{feature.name}</div>
              {roles.map(role => (
                <div key={role} className="flex justify-center">
                  <Switch
                    checked={feature.roles?.includes(role) || false}
                    onCheckedChange={() => handleToggleRole(feature.id, role)}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MediaManagerTab() {
  const { user } = useUser();
  const [files, setFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      const result = await lootopsStorageService.uploadFile(file);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload file');
      }
      
      const downloadURL = result.url;
      
      // Save file metadata to Firestore
      await addDoc(collection(db, `users/${user.uid}/media`), {
        name: file.name,
        url: downloadURL,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      });
      
      toast.success('File uploaded successfully!');
      loadFiles();
    } catch (error: any) {
      console.error('Error uploading file:', error);
      toast.error(error.message || 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const loadFiles = async () => {
    if (!user) return;
    try {
      const filesSnapshot = await getDocs(query(collection(db, `users/${user.uid}/media`), orderBy('uploadedAt', 'desc')));
      const filesData: any[] = [];
      filesSnapshot.forEach((doc) => {
        filesData.push({ id: doc.id, ...doc.data() });
      });
      setFiles(filesData);
    } catch (error) {
      console.error('Error loading files:', error);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [user]);

  const handleDeleteFile = async (fileId: string, fileUrl: string) => {
    if (!confirm('Delete this file?')) return;
    
    try {
      await deleteDoc(doc(db, `users/${user?.uid}/media`, fileId));
      
      toast.success('File deleted!');
      loadFiles();
    } catch (error) {
      console.error('Error deleting file:', error);
      toast.error('Failed to delete file');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>File & Media Manager</CardTitle>
        <CardDescription>Upload and manage media files for your pages</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="file-upload" className="cursor-pointer">
            <Button variant="outline" asChild disabled={uploading}>
              <span>
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? 'Uploading...' : 'Upload File'}
              </span>
            </Button>
          </Label>
          <input
            id="file-upload"
            type="file"
            onChange={handleFileUpload}
            className="hidden"
            accept="image/*,video/*,application/pdf"
          />
        </div>

        {files.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Folder className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>No files uploaded yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {files.map((file: any) => (
              <Card key={file.id} className="relative">
                <CardContent className="p-4">
                  {file.type?.startsWith('image/') ? (
                    <img src={file.url} alt={file.name} className="w-full h-32 object-cover rounded" />
                  ) : (
                    <div className="w-full h-32 bg-gray-100 rounded flex items-center justify-center">
                      <FileCode className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                  <p className="text-xs mt-2 truncate" title={file.name}>{file.name}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => {
                      navigator.clipboard.writeText(file.url);
                      toast.success('URL copied to clipboard!');
                    }}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy URL
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-red-600"
                    onClick={() => handleDeleteFile(file.id, file.url)}
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CustomScriptsTab() {
  const { user } = useUser();
  const [scripts, setScripts] = useState<any[]>([]);
  const [newScript, setNewScript] = useState({ name: '', code: '', position: 'head' });

  useEffect(() => {
    loadScripts();
  }, []);

  const loadScripts = async () => {
    if (!user) return;
    try {
      const scriptsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'customScripts'));
      if (scriptsDoc.exists()) {
        setScripts(scriptsDoc.data().scripts || []);
      }
    } catch (error) {
      console.error('Error loading scripts:', error);
    }
  };

  const handleAddScript = async () => {
    if (!newScript.name || !newScript.code || !user) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      const updatedScripts = [...scripts, { ...newScript, id: Date.now().toString(), enabled: true }];
      await setDoc(doc(db, `users/${user.uid}/settings`, 'customScripts'), {
        scripts: updatedScripts,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setScripts(updatedScripts);
      setNewScript({ name: '', code: '', position: 'head' });
      toast.success('Script added successfully!');
    } catch (error) {
      console.error('Error adding script:', error);
      toast.error('Failed to add script');
    }
  };

  const handleDeleteScript = async (scriptId: string) => {
    if (!confirm('Delete this script?')) return;
    if (!user) return;
    
    try {
      const updatedScripts = scripts.filter((s: any) => s.id !== scriptId);
      await setDoc(doc(db, `users/${user.uid}/settings`, 'customScripts'), {
        scripts: updatedScripts,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setScripts(updatedScripts);
      toast.success('Script deleted!');
    } catch (error) {
      console.error('Error deleting script:', error);
      toast.error('Failed to delete script');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom Scripts</CardTitle>
        <CardDescription>Inject tracking scripts (Google Analytics, Facebook Pixel, etc.) safely</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
          <div>
            <Label>Script Name</Label>
            <Input
              value={newScript.name}
              onChange={(e) => setNewScript({ ...newScript, name: e.target.value })}
              placeholder="e.g., Google Analytics"
            />
          </div>
          <div>
            <Label>Script Code</Label>
            <Textarea
              value={newScript.code}
              onChange={(e) => setNewScript({ ...newScript, code: e.target.value })}
              placeholder="Paste your script code here..."
              rows={6}
              className="font-mono text-sm"
            />
          </div>
          <div>
            <Label>Position</Label>
            <Select
              value={newScript.position}
              onValueChange={(value) => setNewScript({ ...newScript, position: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="head">Head (before &lt;/head&gt;)</SelectItem>
                <SelectItem value="body">Body (before &lt;/body&gt;)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleAddScript}>
            <Plus className="h-4 w-4 mr-2" />
            Add Script
          </Button>
        </div>

        {scripts.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No custom scripts added yet</p>
        ) : (
          <div className="space-y-2">
            {scripts.map((script: any) => (
              <Card key={script.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{script.name}</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteScript(script.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <CardDescription>Position: {script.position}</CardDescription>
                </CardHeader>
                <CardContent>
                  <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                    {script.code.substring(0, 200)}...
                  </pre>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LayoutPresetsTab() {
  const { user } = useUser();
  const [selectedPreset, setSelectedPreset] = useState<string>('default');

  const presets = [
    { id: 'default', name: 'Default', description: 'Standard sidebar layout' },
    { id: 'compact', name: 'Compact', description: 'Condensed sidebar with icons only' },
    { id: 'minimal', name: 'Minimal', description: 'Clean minimal interface' },
    { id: 'modern', name: 'Modern', description: 'Contemporary design with rounded corners' },
  ];

  useEffect(() => {
    loadPreset();
  }, []);

  const loadPreset = async () => {
    if (!user) return;
    try {
      const presetDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'layout'));
      if (presetDoc.exists()) {
        setSelectedPreset(presetDoc.data().preset || 'default');
      }
    } catch (error) {
      console.error('Error loading preset:', error);
    }
  };

  const handleSelectPreset = async (presetId: string) => {
    if (!user) return;
    
    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'layout'), {
        preset: presetId,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setSelectedPreset(presetId);
      toast.success('Layout preset applied! Refresh the page to see changes.');
    } catch (error) {
      console.error('Error saving preset:', error);
      toast.error('Failed to apply preset');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>App Layout Presets</CardTitle>
        <CardDescription>Switch between different layout styles for your application</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {presets.map((preset) => (
            <Card
              key={preset.id}
              className={`cursor-pointer transition-all hover:shadow-lg ${
                selectedPreset === preset.id ? 'border-purple-500 border-2' : ''
              }`}
              onClick={() => handleSelectPreset(preset.id)}
            >
              <CardHeader>
                <CardTitle className="text-lg">{preset.name}</CardTitle>
                <CardDescription>{preset.description}</CardDescription>
              </CardHeader>
              {selectedPreset === preset.id && (
                <CardContent>
                  <Badge className="bg-purple-600">Active</Badge>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function PluginSystemTab() {
  const { user } = useUser();
  const [plugins, setPlugins] = useState<any[]>([]);
  const [availablePlugins] = useState([
    { id: 'analytics', name: 'Analytics Dashboard', description: 'Advanced analytics and reporting', enabled: false },
    { id: 'chat', name: 'Live Chat', description: 'Real-time customer support chat', enabled: false },
    { id: 'email-marketing', name: 'Email Marketing', description: 'Send marketing emails to customers', enabled: false },
    { id: 'sms', name: 'SMS Notifications', description: 'Send SMS notifications', enabled: false },
  ]);

  useEffect(() => {
    loadPlugins();
  }, []);

  const loadPlugins = async () => {
    if (!user) return;
    try {
      const pluginsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'plugins'));
      if (pluginsDoc.exists()) {
        setPlugins(pluginsDoc.data().plugins || []);
      }
    } catch (error) {
      console.error('Error loading plugins:', error);
    }
  };

  const handleTogglePlugin = async (pluginId: string) => {
    if (!user) return;
    
    const plugin = plugins.find((p: any) => p.id === pluginId);
    const updatedPlugins = plugin
      ? plugins.filter((p: any) => p.id !== pluginId)
      : [...plugins, { id: pluginId, enabled: true, installedAt: new Date().toISOString() }];

    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'plugins'), {
        plugins: updatedPlugins,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setPlugins(updatedPlugins);
      toast.success(plugin ? 'Plugin disabled' : 'Plugin enabled!');
    } catch (error) {
      console.error('Error updating plugin:', error);
      toast.error('Failed to update plugin');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plugin System</CardTitle>
        <CardDescription>Install and manage plugins to extend functionality</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {availablePlugins.map((plugin) => {
            const isEnabled = plugins.some((p: any) => p.id === plugin.id);
            return (
              <Card key={plugin.id} className={isEnabled ? 'border-green-500' : ''}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{plugin.name}</CardTitle>
                      <CardDescription>{plugin.description}</CardDescription>
                    </div>
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={() => handleTogglePlugin(plugin.id)}
                    />
                  </div>
                </CardHeader>
                {isEnabled && (
                  <CardContent>
                    <Badge className="bg-green-600">Active</Badge>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground mt-4">
          More plugins coming soon! Enable plugins to add new features to your application.
        </p>
      </CardContent>
    </Card>
  );
}

