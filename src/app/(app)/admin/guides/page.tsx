'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Video, FileText, Download, Play, BookOpen, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import guidesService, { Guide, GuideType, GuideDifficulty } from '@/services/guidesService';
import superAdminService from '@/services/superAdminService';

export default function GuidesPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGuide, setEditingGuide] = useState<Guide | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<GuideType>('video');
  const [category, setCategory] = useState('Getting Started');
  const [difficulty, setDifficulty] = useState<GuideDifficulty>('Beginner');
  const [author, setAuthor] = useState('BlizFlow Team');
  const [duration, setDuration] = useState('');
  const [rating, setRating] = useState('');
  const [tags, setTags] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [articleUrl, setArticleUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [interactiveUrl, setInteractiveUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [order, setOrder] = useState(0);

  const categories = ['Getting Started', 'Invoicing', 'CRM', 'Inventory', 'Reports', 'Marketing', 'Analytics', 'Integrations'];

  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const isAdmin = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isAdmin);
        if (isAdmin) {
          loadGuides();
        } else {
          router.push('/dashboard');
        }
      }
    };
    checkAdmin();
  }, [user, router]);

  const loadGuides = async () => {
    setLoading(true);
    try {
      const guidesList = await guidesService.getGuides(false);
      setGuides(guidesList);
    } catch (error) {
      console.error('Error loading guides:', error);
      toast.error('Failed to load guides');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!title || !description) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (type === 'video' && !youtubeUrl) {
      toast.error('Please provide a YouTube URL for video guides');
      return;
    }

    if (type === 'article' && !articleUrl) {
      toast.error('Please provide an article URL');
      return;
    }

    if (type === 'pdf' && !pdfUrl) {
      toast.error('Please provide a PDF URL');
      return;
    }

    if (type === 'interactive' && !interactiveUrl) {
      toast.error('Please provide an interactive URL');
      return;
    }

    try {
      const guideData: Partial<Guide> = {
        title,
        description,
        type,
        category,
        difficulty,
        author,
        ...(duration && { duration }),
        ...(rating && { rating: parseFloat(rating) }),
        tags: tags.split(',').map(t => t.trim()).filter(t => t),
        ...(type === 'video' && youtubeUrl && { youtubeUrl }),
        ...(type === 'article' && articleUrl && { articleUrl }),
        ...(type === 'pdf' && pdfUrl && { pdfUrl }),
        ...(type === 'interactive' && interactiveUrl && { interactiveUrl }),
        ...(thumbnailUrl && { thumbnailUrl }),
        enabled,
        order: parseInt(order.toString()) || 0,
      };

      if (editingGuide) {
        await guidesService.updateGuide(editingGuide.id!, guideData);
        toast.success('Guide updated');
      } else {
        await guidesService.createGuide(guideData as any);
        toast.success('Guide created');
      }
      
      setIsDialogOpen(false);
      resetForm();
      loadGuides();
    } catch (error: any) {
      console.error('Error saving guide:', error);
      toast.error(error.message || 'Failed to save guide');
    }
  };

  const handleEdit = (guide: Guide) => {
    setEditingGuide(guide);
    setTitle(guide.title);
    setDescription(guide.description);
    setType(guide.type);
    setCategory(guide.category);
    setDifficulty(guide.difficulty);
    setAuthor(guide.author);
    setDuration(guide.duration || '');
    setRating(guide.rating?.toString() || '');
    setTags(guide.tags.join(', '));
    setYoutubeUrl(guide.youtubeUrl || '');
    setArticleUrl(guide.articleUrl || '');
    setPdfUrl(guide.pdfUrl || '');
    setInteractiveUrl(guide.interactiveUrl || '');
    setThumbnailUrl(guide.thumbnailUrl || '');
    setEnabled(guide.enabled);
    setOrder(guide.order || 0);
    setIsDialogOpen(true);
  };

  const handleDelete = async (guideId: string) => {
    if (!confirm('Are you sure you want to delete this guide?')) return;

    try {
      await guidesService.deleteGuide(guideId);
      toast.success('Guide deleted');
      loadGuides();
    } catch (error: any) {
      console.error('Error deleting guide:', error);
      toast.error('Failed to delete guide');
    }
  };

  const handleMove = async (guideId: string, direction: 'up' | 'down') => {
    const index = guides.findIndex(g => g.id === guideId);
    if (index === -1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= guides.length) return;

    const guide = guides[index];
    const swapGuide = guides[newIndex];

    try {
      await Promise.all([
        guidesService.updateGuide(guideId, { order: swapGuide.order || 0 }),
        guidesService.updateGuide(swapGuide.id!, { order: guide.order || 0 }),
      ]);
      loadGuides();
    } catch (error: any) {
      console.error('Error moving guide:', error);
      toast.error('Failed to move guide');
    }
  };

  const resetForm = () => {
    setEditingGuide(null);
    setTitle('');
    setDescription('');
    setType('video');
    setCategory('Getting Started');
    setDifficulty('Beginner');
    setAuthor('BlizFlow Team');
    setDuration('');
    setRating('');
    setTags('');
    setYoutubeUrl('');
    setArticleUrl('');
    setPdfUrl('');
    setInteractiveUrl('');
    setThumbnailUrl('');
    setEnabled(true);
    setOrder(0);
  };

  const getTypeIcon = (type: GuideType) => {
    switch (type) {
      case 'video':
        return <Video className="h-5 w-5" />;
      case 'article':
        return <FileText className="h-5 w-5" />;
      case 'pdf':
        return <Download className="h-5 w-5" />;
      case 'interactive':
        return <Play className="h-5 w-5" />;
    }
  };

  const extractVideoId = (url: string): string => {
    if (!url) return '';
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/);
    return match ? match[1] : '';
  };

  const videoId = extractVideoId(youtubeUrl);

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
          <h1 className="text-3xl font-bold">Learning Center Guides</h1>
          <p className="text-gray-600 mt-2">Manage guides, tutorials, and learning resources</p>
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
              Add Guide
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingGuide ? 'Edit' : 'Add'} Guide</DialogTitle>
              <DialogDescription>
                Add a new guide, tutorial, or learning resource to the Learning Center
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Getting Started with BlizFlow"
                />
              </div>

              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of the guide"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Content Type *</Label>
                  <Select value={type} onValueChange={(value) => setType(value as GuideType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="article">Article</SelectItem>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="interactive">Interactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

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
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="difficulty">Difficulty *</Label>
                  <Select value={difficulty} onValueChange={(value) => setDifficulty(value as GuideDifficulty)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Beginner">Beginner</SelectItem>
                      <SelectItem value="Intermediate">Intermediate</SelectItem>
                      <SelectItem value="Advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="author">Author</Label>
                  <Input
                    id="author"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="BlizFlow Team"
                  />
                </div>
              </div>

              {type === 'video' && (
                <div>
                  <Label htmlFor="youtubeUrl">YouTube Video URL *</Label>
                  <Input
                    id="youtubeUrl"
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                  {videoId && (
                    <div className="mt-2">
                      <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
                        <iframe
                          src={guidesService.getYouTubeEmbedUrl(videoId)}
                          title="Preview"
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                      <a
                        href={youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline mt-2 inline-flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open in YouTube
                      </a>
                    </div>
                  )}
                </div>
              )}

              {type === 'article' && (
                <div>
                  <Label htmlFor="articleUrl">Article URL *</Label>
                  <Input
                    id="articleUrl"
                    type="url"
                    value={articleUrl}
                    onChange={(e) => setArticleUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              )}

              {type === 'pdf' && (
                <div>
                  <Label htmlFor="pdfUrl">PDF URL *</Label>
                  <Input
                    id="pdfUrl"
                    type="url"
                    value={pdfUrl}
                    onChange={(e) => setPdfUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              )}

              {type === 'interactive' && (
                <div>
                  <Label htmlFor="interactiveUrl">Interactive URL *</Label>
                  <Input
                    id="interactiveUrl"
                    type="url"
                    value={interactiveUrl}
                    onChange={(e) => setInteractiveUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="duration">Duration (optional)</Label>
                  <Input
                    id="duration"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g., 15 min"
                  />
                </div>

                <div>
                  <Label htmlFor="rating">Rating (optional)</Label>
                  <Input
                    id="rating"
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    placeholder="e.g., 4.8"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input
                  id="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="beginner, setup, tutorial"
                />
              </div>

              <div>
                <Label htmlFor="thumbnailUrl">Thumbnail URL (optional)</Label>
                <Input
                  id="thumbnailUrl"
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="order">Display Order</Label>
                  <Input
                    id="order"
                    type="number"
                    value={order}
                    onChange={(e) => setOrder(parseInt(e.target.value) || 0)}
                    placeholder="0"
                  />
                </div>

                <div className="flex items-center justify-between pt-6">
                  <Label htmlFor="enabled">Enabled</Label>
                  <Switch
                    id="enabled"
                    checked={enabled}
                    onCheckedChange={setEnabled}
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
                  {editingGuide ? 'Update' : 'Create'}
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
      ) : guides.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No guides yet</p>
              <Button onClick={() => {
                resetForm();
                setIsDialogOpen(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Guide
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {guides.map((guide, index) => (
            <Card key={guide.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${
                      guide.type === 'video' ? 'from-blue-500 to-purple-600' :
                      guide.type === 'article' ? 'from-green-500 to-blue-600' :
                      guide.type === 'pdf' ? 'from-red-500 to-pink-600' :
                      'from-purple-500 to-pink-600'
                    } flex items-center justify-center text-white flex-shrink-0`}>
                      {getTypeIcon(guide.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{guide.title}</h3>
                        <Badge>{guide.category}</Badge>
                        <Badge variant="outline">{guide.difficulty}</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{guide.description}</p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>Type: {guide.type}</span>
                        {guide.duration && <span>Duration: {guide.duration}</span>}
                        {guide.rating && <span>Rating: {guide.rating}</span>}
                        {guide.views !== undefined && <span>Views: {guide.views}</span>}
                        <span className={guide.enabled ? 'text-green-600' : 'text-gray-400'}>
                          {guide.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      {guide.youtubeUrl && (
                        <a
                          href={guide.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 mt-1"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {guide.youtubeUrl}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleMove(guide.id!, 'up')}
                      disabled={index === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleMove(guide.id!, 'down')}
                      disabled={index === guides.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(guide)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(guide.id!)}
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

