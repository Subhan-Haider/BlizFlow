'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import landingPageBuilderService, { PageType, LandingPage, Block } from '@/services/landingPageBuilderService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Layout,
  Edit,
  Eye,
  Plus,
  Trash2,
  Save,
  X,
  GripVertical,
  Image as ImageIcon,
  Type,
  Video,
  Mail,
  FileText,
  Settings,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';

const pageTypes: { type: PageType; label: string; icon: any }[] = [
  { type: 'homepage', label: 'Homepage', icon: Layout },
  { type: 'pricing', label: 'Pricing', icon: FileText },
  { type: 'features', label: 'Features', icon: Settings },
  { type: 'contact', label: 'Contact', icon: Mail },
  { type: 'about', label: 'About Us', icon: FileText },
];

export default function LandingPageBuilderPage() {
  const { user } = useUser();
  const router = useRouter();
  const [pages, setPages] = useState<LandingPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPage, setSelectedPage] = useState<PageType | null>(null);
  const [editingPage, setEditingPage] = useState<LandingPage | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [draggedBlock, setDraggedBlock] = useState<string | null>(null);

  useEffect(() => {
    loadPages();
  }, []);

  useEffect(() => {
    if (selectedPage && editingPage) {
      setBlocks([...editingPage.blocks].sort((a, b) => a.order - b.order));
    }
  }, [selectedPage, editingPage]);

  const loadPages = async () => {
    setLoading(true);
    try {
      const allPages = await landingPageBuilderService.getAllPages();
      setPages(allPages);
    } catch (error) {
      console.error('Error loading pages:', error);
      toast.error('Failed to load pages');
    } finally {
      setLoading(false);
    }
  };

  const getPageForType = (pageType: PageType): LandingPage | null => {
    return pages.find(p => p.pageType === pageType) || null;
  };

  const handleEditPage = async (pageType: PageType) => {
    let page = getPageForType(pageType);
    
    if (!page) {
      // Create new page with default blocks
      const defaultBlocks = landingPageBuilderService.getDefaultBlocks(pageType);
      page = {
        id: '',
        pageType: pageType,
        title: pageTypes.find(pt => pt.type === pageType)?.label || pageType,
        slug: pageType,
        blocks: defaultBlocks,
        published: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: user?.uid || '',
      };
    }

    setSelectedPage(pageType);
    setEditingPage(page);
    setBlocks([...page.blocks].sort((a, b) => a.order - b.order));
  };

  const handleAddBlock = (blockType: Block['type']) => {
    const newBlock: Block = {
      id: `${blockType}-${Date.now()}`,
      type: blockType,
      order: blocks.length,
      data: getDefaultBlockData(blockType),
    };
    setBlocks([...blocks, newBlock]);
  };

  const getDefaultBlockData = (blockType: Block['type']): Record<string, any> => {
    const defaults: Record<Block['type'], Record<string, any>> = {
      hero: {
        title: 'Welcome',
        subtitle: 'Subtitle here',
        description: 'Description text',
        primaryButton: { text: 'Button', link: '#' },
        secondaryButton: { text: 'Button', link: '#' },
      },
      features: {
        title: 'Features',
        description: 'Feature description',
        features: [],
      },
      pricing: {
        title: 'Pricing',
        description: 'Pricing description',
        plans: [],
      },
      testimonials: {
        title: 'Testimonials',
        testimonials: [],
      },
      cta: {
        title: 'Call to Action',
        description: 'CTA description',
        button: { text: 'Button', link: '#' },
      },
      'contact-form': {
        title: 'Contact Us',
        description: 'Get in touch',
        fields: ['name', 'email', 'message'],
      },
      about: {
        title: 'About',
        description: 'About content',
        content: '',
      },
      faq: {
        title: 'FAQ',
        questions: [],
      },
      stats: {
        title: 'Statistics',
        stats: [],
      },
      gallery: {
        title: 'Gallery',
        images: [],
      },
      text: {
        content: 'Text content',
      },
      image: {
        src: '',
        alt: '',
        caption: '',
      },
      video: {
        src: '',
        title: '',
      },
      button: {
        text: 'Button',
        link: '#',
      },
      divider: {},
    };

    return defaults[blockType] || {};
  };

  const handleDeleteBlock = (blockId: string) => {
    setBlocks(blocks.filter(b => b.id !== blockId).map((b, index) => ({ ...b, order: index })));
  };

  const handleUpdateBlock = (blockId: string, data: Record<string, any>) => {
    setBlocks(blocks.map(b => b.id === blockId ? { ...b, data: { ...b.data, ...data } } : b));
  };

  const handleDragStart = (blockId: string) => {
    setDraggedBlock(blockId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (targetIndex: number) => {
    if (!draggedBlock) return;

    const draggedIndex = blocks.findIndex(b => b.id === draggedBlock);
    if (draggedIndex === -1) return;

    const newBlocks = [...blocks];
    const [removed] = newBlocks.splice(draggedIndex, 1);
    newBlocks.splice(targetIndex, 0, removed);

    setBlocks(newBlocks.map((b, index) => ({ ...b, order: index })));
    setDraggedBlock(null);
  };

  const handleSave = async () => {
    if (!editingPage || !user) return;

    try {
      const pageToSave: LandingPage = {
        ...editingPage,
        blocks: blocks.map((b, index) => ({ ...b, order: index })),
        updatedAt: new Date(),
      };

      const result = await landingPageBuilderService.savePage(pageToSave);
      
      if (result.success) {
        toast.success('Page saved successfully!');
        if (result.id) {
          setEditingPage({ ...pageToSave, id: result.id });
        }
        loadPages();
      } else {
        toast.error(result.error || 'Failed to save page');
      }
    } catch (error: any) {
      console.error('Error saving page:', error);
      toast.error('Failed to save page');
    }
  };

  const handleTogglePublish = async (pageId: string, published: boolean) => {
    try {
      const result = await landingPageBuilderService.togglePublish(pageId, !published);
      if (result.success) {
        toast.success(published ? 'Page unpublished' : 'Page published');
        loadPages();
      } else {
        toast.error(result.error || 'Failed to update publish status');
      }
    } catch (error) {
      toast.error('Failed to update publish status');
    }
  };

  const getBlockIcon = (type: Block['type']) => {
    switch (type) {
      case 'hero':
      case 'cta':
        return <Layout className="h-4 w-4" />;
      case 'image':
        return <ImageIcon className="h-4 w-4" />;
      case 'text':
        return <Type className="h-4 w-4" />;
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'contact-form':
        return <Mail className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  if (selectedPage && editingPage) {
    return (
      <div className="container mx-auto py-4 lg:py-8 px-2 sm:px-4 max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">Edit {editingPage.title}</h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Drag blocks to reorder, click to edit
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setSelectedPage(null); setEditingPage(null); }}>
              <X className="h-4 w-4 mr-2" />
              Back
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              Save Page
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Block Library */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Add Blocks</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(['hero', 'text', 'image', 'features', 'pricing', 'testimonials', 'cta', 'contact-form', 'faq', 'stats', 'video', 'button', 'divider'] as Block['type'][]).map((type) => (
                  <Button
                    key={type}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => handleAddBlock(type)}
                  >
                    {getBlockIcon(type)}
                    <span className="ml-2 capitalize">{type.replace('-', ' ')}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Page Builder */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Page Content</CardTitle>
                <CardDescription>
                  {blocks.length} block{blocks.length !== 1 ? 's' : ''}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {blocks.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <p>No blocks yet. Add blocks from the sidebar.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {blocks.map((block, index) => (
                      <BlockEditor
                        key={block.id}
                        block={block}
                        index={index}
                        onUpdate={(data) => handleUpdateBlock(block.id, data)}
                        onDelete={() => handleDeleteBlock(block.id)}
                        onDragStart={() => handleDragStart(block.id)}
                        onDragOver={handleDragOver}
                        onDrop={() => handleDrop(index)}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-4 lg:py-8 px-2 sm:px-4 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Landing Page Builder</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Build homepage, pricing, features, contact, and about pages with drag & drop
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Loading pages...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pageTypes.map((pageType) => {
            const page = getPageForType(pageType.type);
            const Icon = pageType.icon;
            
            return (
              <Card key={pageType.type} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5" />
                      <CardTitle>{pageType.label}</CardTitle>
                    </div>
                    {page?.published ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                  <CardDescription>
                    {page ? `${page.blocks.length} blocks` : '0 blocks'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button
                      variant="default"
                      className="flex-1"
                      onClick={() => handleEditPage(pageType.type)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Page
                    </Button>
                    {page && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleTogglePublish(page.id, page.published)}
                        title={page.published ? 'Unpublish' : 'Publish'}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Block Editor Component
function BlockEditor({
  block,
  index,
  onUpdate,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
}: {
  block: Block;
  index: number;
  onUpdate: (data: Record<string, any>) => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-gray-400 cursor-move" />
          <span className="text-sm font-medium capitalize">{block.type.replace('-', ' ')}</span>
          <span className="text-xs text-muted-foreground">#{index + 1}</span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {isEditing ? (
        <BlockEditorForm block={block} onUpdate={onUpdate} onClose={() => setIsEditing(false)} />
      ) : (
        <BlockPreview block={block} />
      )}
    </div>
  );
}

// Block Editor Form
function BlockEditorForm({
  block,
  onUpdate,
  onClose,
}: {
  block: Block;
  onUpdate: (data: Record<string, any>) => void;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState(block.data);

  const handleSave = () => {
    onUpdate(formData);
    onClose();
  };

  return (
    <div className="space-y-3">
      {Object.keys(formData).map((key) => {
        const value = formData[key];
        if (typeof value === 'string' || typeof value === 'number') {
          return (
            <div key={key}>
              <Label className="text-xs capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</Label>
              <Input
                value={value}
                onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                className="mt-1"
              />
            </div>
          );
        }
        return null;
      })}
      <div className="flex gap-2 pt-2">
        <Button size="sm" onClick={handleSave}>
          Save
        </Button>
        <Button size="sm" variant="outline" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

// Block Preview
function BlockPreview({ block }: { block: Block }) {
  return (
    <div className="text-sm text-muted-foreground">
      {block.type === 'hero' && (
        <div>
          <p className="font-medium">{block.data.title || 'Hero Block'}</p>
          <p className="text-xs">{block.data.subtitle || 'Subtitle'}</p>
        </div>
      )}
      {block.type === 'text' && (
        <p>{block.data.content || 'Text content'}</p>
      )}
      {block.type === 'image' && (
        <p>Image: {block.data.alt || 'No image'}</p>
      )}
      {block.type === 'button' && (
        <p>Button: {block.data.text || 'Button'}</p>
      )}
      {!['hero', 'text', 'image', 'button'].includes(block.type) && (
        <p className="capitalize">{block.type.replace('-', ' ')} block</p>
      )}
    </div>
  );
}

