'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BlogEditor } from '@/components/BlogEditor';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Image as ImageIcon, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import blogService, { BlogPost } from '@/services/blogService';
import superAdminService from '@/services/superAdminService';
import Image from 'next/image';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/firebase';

const categories = ['Business Tips', 'CRM', 'Inventory', 'Finance', 'Productivity', 'Marketing', 'Tutorials', 'Updates'];
const defaultTags = ['business', 'productivity', 'tips', 'guide', 'tutorial', 'best-practices'];

export default function BlogManagementPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Business Tips');
  const [tags, setTags] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [published, setPublished] = useState(false);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');

  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const isAdmin = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isAdmin);
        if (isAdmin) {
          loadPosts();
        } else {
          router.push('/dashboard');
        }
      }
    };
    checkAdmin();
  }, [user, router]);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const postsList = await blogService.getBlogPosts(false);
      setPosts(postsList);
    } catch (error) {
      console.error('Error loading blog posts:', error);
      toast.error('Failed to load blog posts');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'featured' | 'gallery') => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Validate file size (max 10MB before optimization)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    setUploading(true);
    try {
      // Optimize image before upload
      const { optimizeImage, formatFileSize } = await import('@/lib/utils/imageOptimizer');
      
      if (file.size > 1024 * 1024) {
        toast.info('Optimizing image for faster upload...', { duration: 2000 });
      }

      const optimizedFile = await optimizeImage(file, {
        maxWidth: 1200, // Reduced for faster uploads
        maxHeight: 1200,
        quality: 0.65, // More aggressive compression
        maxSizeKB: 250, // Target 250KB max
        aggressiveCompression: true,
      });

      const optimizedSize = formatFileSize(optimizedFile.size);
      
      // Upload optimized image using Lootops Storage
      toast.info('Uploading image...', { duration: 2000 });
      
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      const result = await lootopsStorageService.uploadImage(optimizedFile);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload image');
      }
      
      const downloadURL = result.url;

      if (type === 'featured') {
        setFeaturedImage(downloadURL);
        toast.success(`Featured image uploaded! (${optimizedSize})`);
      } else {
        setImages([...images, downloadURL]);
        toast.success(`Image added to gallery! (${optimizedSize})`);
      }
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!title || !excerpt || !content) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      // Ensure content is properly formatted (trim and preserve HTML)
      const cleanedContent = content.trim();
      
      const postData: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt' | 'views' | 'likes' | 'comments'> = {
        title: title.trim(),
        slug: editingPost?.slug || '',
        excerpt: excerpt.trim(),
        content: cleanedContent, // Preserve HTML as-is
        author: user?.displayName || user?.email || 'Admin',
        authorId: user?.uid,
        category,
        tags: tags.split(',').map(t => t.trim()).filter(t => t),
        featuredImage: featuredImage || undefined,
        images: images.length > 0 ? images : undefined,
        published,
        seo: {
          metaTitle: metaTitle || undefined,
          metaDescription: metaDescription || undefined,
          keywords: tags.split(',').map(t => t.trim()).filter(t => t),
        },
        readTime: 0, // Will be calculated in service
      };

      if (editingPost?.id) {
        await blogService.saveBlogPost({ ...postData, id: editingPost.id });
        toast.success('Article updated');
      } else {
        await blogService.saveBlogPost(postData);
        toast.success('Article created');
      }

      setIsDialogOpen(false);
      resetForm();
      loadPosts();
    } catch (error: any) {
      console.error('Error saving blog post:', error);
      toast.error(error.message || 'Failed to save article');
    }
  };

  const handleEdit = (post: BlogPost) => {
    setEditingPost(post);
    setTitle(post.title);
    setExcerpt(post.excerpt);
    // Ensure content is properly decoded if it was encoded
    // Firestore stores HTML as-is, but we need to make sure it's displayed correctly
    const contentValue = typeof post.content === 'string' ? post.content : String(post.content || '');
    setContent(contentValue);
    setCategory(post.category);
    setTags(post.tags.join(', '));
    setFeaturedImage(post.featuredImage || '');
    setImages(post.images || []);
    setPublished(post.published);
    setMetaTitle(post.seo?.metaTitle || '');
    setMetaDescription(post.seo?.metaDescription || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this article?')) return;

    try {
      await blogService.deleteBlogPost(postId);
      toast.success('Article deleted');
      loadPosts();
    } catch (error: any) {
      console.error('Error deleting blog post:', error);
      toast.error('Failed to delete article');
    }
  };

  const resetForm = () => {
    setEditingPost(null);
    setTitle('');
    setExcerpt('');
    setContent('');
    setCategory('Business Tips');
    setTags('');
    setFeaturedImage('');
    setImages([]);
    setPublished(false);
    setMetaTitle('');
    setMetaDescription('');
  };

  if (!isSuperAdmin) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">You don't have permission to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Blog Management</h1>
          <p className="text-gray-600 mt-2">Create and manage blog articles</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              resetForm();
              setIsDialogOpen(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              New Article
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPost ? 'Edit' : 'Create'} Article</DialogTitle>
              <DialogDescription>
                {editingPost ? 'Update' : 'Create'} a new blog article with images and content
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter article title"
                />
              </div>

              <div>
                <Label htmlFor="excerpt">Excerpt *</Label>
                <Textarea
                  id="excerpt"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Brief description of the article"
                  rows={2}
                />
              </div>

              <div>
                <BlogEditor
                  value={content}
                  onChange={setContent}
                  placeholder="Write your article content here. Use the formatting toolbar to add bold, italic, headings, and more."
                  rows={15}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="tags">Tags (comma-separated)</Label>
                  <Input
                    id="tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="business, tips, guide"
                  />
                </div>
              </div>

              {/* Featured Image */}
              <div>
                <Label>Featured Image</Label>
                <div className="mt-2 space-y-2">
                  {featuredImage && (
                    <div className="relative w-full h-48 border rounded-lg overflow-hidden bg-gray-50">
                      <Image
                        src={featuredImage}
                        alt="Featured"
                        fill
                        className="object-cover"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={() => setFeaturedImage('')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'featured')}
                      disabled={uploading}
                      className="flex-1"
                    />
                    {uploading && (
                      <div className="text-sm text-gray-500">Uploading...</div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">Upload a featured image (max 5MB). Recommended: 1200x600px</p>
                </div>
              </div>

              {/* Gallery Images */}
              <div>
                <Label>Article Images (Gallery)</Label>
                <div className="mt-2 space-y-2">
                  {images.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {images.map((img, index) => (
                        <div key={index} className="relative w-full h-24 border rounded-lg overflow-hidden bg-gray-50">
                          <Image
                            src={img}
                            alt={`Gallery ${index + 1}`}
                            fill
                            className="object-cover"
                          />
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6"
                            onClick={() => removeImage(index)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'gallery')}
                      disabled={uploading}
                      className="flex-1"
                    />
                    {uploading && (
                      <div className="text-sm text-gray-500">Uploading...</div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">Add multiple images to your article (max 5MB each)</p>
                </div>
              </div>

              {/* SEO */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="metaTitle">SEO Title (optional)</Label>
                  <Input
                    id="metaTitle"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="SEO meta title"
                  />
                </div>
                <div>
                  <Label htmlFor="metaDescription">SEO Description (optional)</Label>
                  <Input
                    id="metaDescription"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="SEO meta description"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4">
                <div className="flex items-center gap-2">
                  <Label htmlFor="published">Published</Label>
                  <Switch
                    id="published"
                    checked={published}
                    onCheckedChange={setPublished}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => {
                  setIsDialogOpen(false);
                  resetForm();
                }}>
                  Cancel
                </Button>
                <Button onClick={handleSave}>
                  {editingPost ? 'Update' : 'Create'} Article
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">Loading...</p>
          </CardContent>
        </Card>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">No articles yet</p>
              <Button onClick={() => {
                resetForm();
                setIsDialogOpen(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Article
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    {post.featuredImage && (
                      <div className="relative w-32 h-32 rounded-lg overflow-hidden flex-shrink-0">
                        <Image
                          src={post.featuredImage}
                          alt={post.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{post.title}</h3>
                        <Badge>{post.category}</Badge>
                        {post.published ? (
                          <Badge variant="outline" className="bg-green-100 text-green-800">Published</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-gray-100 text-gray-800">Draft</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{post.excerpt}</p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>Views: {post.views || 0}</span>
                        <span>Likes: {post.likes || 0}</span>
                        <span>Read time: {post.readTime} min</span>
                        {post.publishedAt && (
                          <span>
                            {post.publishedAt.toDate?.()?.toLocaleDateString() || 'N/A'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(post)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => post.id && handleDelete(post.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

