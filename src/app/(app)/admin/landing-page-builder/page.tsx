'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, deleteDoc } from 'firebase/firestore';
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
  Home,
  DollarSign,
  Star,
  Mail,
  Info,
  Plus,
  Trash2,
  Edit,
  Save,
  Move,
  Eye,
  Image as ImageIcon,
  Type,
  Video,
  Grid,
  Users,
  CheckCircle,
  ArrowRight,
} from 'lucide-react';

interface PageBlock {
  id: string;
  type: 'hero' | 'features' | 'pricing' | 'testimonials' | 'cta' | 'text' | 'image' | 'video' | 'form';
  content: any;
  order: number;
}

interface LandingPage {
  id: string;
  name: 'homepage' | 'pricing' | 'features' | 'contact' | 'about';
  title: string;
  blocks: PageBlock[];
  published: boolean;
  createdAt: string;
}

export default function LandingPageBuilderPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pages, setPages] = useState<LandingPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<LandingPage | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    try {
      const pagesRef = collection(db, 'landingPages');
      const snapshot = await getDocs(pagesRef);
      
      const pagesData: LandingPage[] = [];
      snapshot.forEach((doc) => {
        pagesData.push({
          id: doc.id,
          ...doc.data(),
        } as LandingPage);
      });
      
      // Initialize default pages if none exist
      if (pagesData.length === 0) {
        const defaultPages: Omit<LandingPage, 'id'>[] = [
          { name: 'homepage', title: 'Homepage', blocks: [], published: false, createdAt: new Date().toISOString() },
          { name: 'pricing', title: 'Pricing', blocks: [], published: false, createdAt: new Date().toISOString() },
          { name: 'features', title: 'Features', blocks: [], published: false, createdAt: new Date().toISOString() },
          { name: 'contact', title: 'Contact', blocks: [], published: false, createdAt: new Date().toISOString() },
          { name: 'about', title: 'About Us', blocks: [], published: false, createdAt: new Date().toISOString() },
        ];
        
        for (const page of defaultPages) {
          const newDoc = doc(collection(db, 'landingPages'));
          await setDoc(newDoc, { ...page, id: newDoc.id });
          pagesData.push({ ...page, id: newDoc.id } as LandingPage);
        }
      }
      
      setPages(pagesData);
    } catch (error: any) {
      console.error('Error loading pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const savePage = async (page: LandingPage) => {
    setSaving(true);
    try {
      if (page.id) {
        await setDoc(doc(db, 'landingPages', page.id), page);
      } else {
        const newDoc = doc(collection(db, 'landingPages'));
        await setDoc(newDoc, { ...page, id: newDoc.id });
      }
      toast.success('Page saved successfully');
      loadPages();
    } catch (error: any) {
      toast.error('Failed to save page');
    } finally {
      setSaving(false);
    }
  };

  const pageTypes = [
    { value: 'homepage', label: 'Homepage', icon: Home },
    { value: 'pricing', label: 'Pricing', icon: DollarSign },
    { value: 'features', label: 'Features', icon: Star },
    { value: 'contact', label: 'Contact', icon: Mail },
    { value: 'about', label: 'About Us', icon: Info },
  ];

  const blockTypes = [
    { value: 'hero', label: 'Hero Section', icon: Layout },
    { value: 'features', label: 'Features', icon: Grid },
    { value: 'pricing', label: 'Pricing Table', icon: DollarSign },
    { value: 'testimonials', label: 'Testimonials', icon: Users },
    { value: 'cta', label: 'Call to Action', icon: ArrowRight },
    { value: 'text', label: 'Text Block', icon: Type },
    { value: 'image', label: 'Image', icon: ImageIcon },
    { value: 'video', label: 'Video', icon: Video },
    { value: 'form', label: 'Contact Form', icon: Mail },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading landing page builder...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Layout className="h-10 w-10 text-blue-600" />
            Landing Page Builder
          </h1>
          <p className="text-gray-600 mt-2">Build homepage, pricing, features, contact, and about pages with drag & drop</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {pageTypes.map((pageType) => {
            const Icon = pageType.icon;
            const page = pages.find(p => p.name === pageType.value);
            return (
              <Card key={pageType.value} className="cursor-pointer hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-5 w-5" />
                      <CardTitle>{pageType.label}</CardTitle>
                    </div>
                    {page?.published && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Published</span>
                    )}
                  </div>
                  <CardDescription>{page?.blocks.length || 0} blocks</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      if (page) {
                        setSelectedPage(page);
                      } else {
                        const newPage: LandingPage = {
                          id: '',
                          name: pageType.value as any,
                          title: pageType.label,
                          blocks: [],
                          published: false,
                          createdAt: new Date().toISOString(),
                        };
                        setSelectedPage(newPage);
                      }
                      setShowBuilder(true);
                    }}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    {page ? 'Edit Page' : 'Create Page'}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {showBuilder && selectedPage && (
          <PageBuilderModal
            page={selectedPage}
            blockTypes={blockTypes}
            onClose={() => {
              setShowBuilder(false);
              setSelectedPage(null);
            }}
            onSave={savePage}
          />
        )}
      </div>
    </div>
  );
}

function PageBuilderModal({ page, blockTypes, onClose, onSave }: {
  page: LandingPage;
  blockTypes: any[];
  onClose: () => void;
  onSave: (page: LandingPage) => void;
}) {
  const [pageData, setPageData] = useState<LandingPage>(page);

  const addBlock = (type: string) => {
    const newBlock: PageBlock = {
      id: Math.random().toString(36).substr(2, 9),
      type: type as any,
      content: {},
      order: pageData.blocks.length,
    };
    setPageData({
      ...pageData,
      blocks: [...pageData.blocks, newBlock],
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{pageData.title}</h2>
            <Input
              value={pageData.title}
              onChange={(e) => setPageData({ ...pageData, title: e.target.value })}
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
            <h3 className="font-semibold mb-4">Add Blocks</h3>
            <div className="space-y-2">
              {blockTypes.map((blockType) => {
                const Icon = blockType.icon;
                return (
                  <Button
                    key={blockType.value}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => addBlock(blockType.value)}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {blockType.label}
                  </Button>
                );
              })}
            </div>
          </div>
          <div className="col-span-3">
            <h3 className="font-semibold mb-4">Page Blocks</h3>
            <div className="space-y-4">
              {pageData.blocks.map((block, index) => (
                <Card key={block.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">{block.type}</span>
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
                            blocks: pageData.blocks.filter(b => b.id !== block.id),
                          });
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500">Block {index + 1}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

