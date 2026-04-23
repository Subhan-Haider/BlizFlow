'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Play, Save, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import videoDemoService, { VideoDemoConfig } from '@/services/videoDemoService';
import superAdminService from '@/services/superAdminService';

export default function VideoDemoPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const isAdmin = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isAdmin);
        if (isAdmin) {
          loadConfig();
        } else {
          router.push('/dashboard');
        }
      }
    };
    checkAdmin();
  }, [user, router]);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const config = await videoDemoService.getConfig();
      if (config) {
        setYoutubeUrl(config.youtubeUrl || '');
        setTitle(config.title || 'See BlizFlow in Action');
        setDescription(config.description || 'Watch how businesses like yours are using BlizFlow to streamline operations, save time, and increase revenue.');
        setEnabled(config.enabled !== false);
      }
    } catch (error) {
      console.error('Error loading video demo config:', error);
      toast.error('Failed to load video demo configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!youtubeUrl) {
      toast.error('Please enter a YouTube video URL');
      return;
    }

    setSaving(true);
    try {
      const result = await videoDemoService.updateConfig({
        youtubeUrl,
        title: title || 'See BlizFlow in Action',
        description: description || 'Watch how businesses like yours are using BlizFlow to streamline operations, save time, and increase revenue.',
        enabled,
      }, user?.uid);

      if (result.success) {
        toast.success('Video demo configuration saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save configuration');
      }
    } catch (error: any) {
      console.error('Error saving video demo config:', error);
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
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
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Video Demo Settings</h1>
        <p className="text-gray-600 mt-2">Manage the YouTube video displayed in the "See BlizFlow in Action" section on the homepage</p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">Loading...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Video Configuration</CardTitle>
              <CardDescription>Set up the YouTube video for the homepage demo section</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="youtubeUrl">YouTube Video URL *</Label>
                <Input
                  id="youtubeUrl"
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter the full YouTube URL (e.g., https://www.youtube.com/watch?v=VIDEO_ID)
                </p>
              </div>

              <div>
                <Label htmlFor="title">Section Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="See BlizFlow in Action"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Watch how businesses like yours are using BlizFlow..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Label htmlFor="enabled">Enable Video Demo</Label>
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
              </div>

              <Button
                onClick={handleSave}
                disabled={saving || !youtubeUrl}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Configuration'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Preview</CardTitle>
              <CardDescription>Preview how the video will appear on the homepage</CardDescription>
            </CardHeader>
            <CardContent>
              {videoId ? (
                <div className="space-y-4">
                  <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden">
                    <iframe
                      src={videoDemoService.getEmbedUrl(videoId)}
                      title="Video Demo Preview"
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <ExternalLink className="h-4 w-4" />
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-600"
                    >
                      Open in YouTube
                    </a>
                  </div>
                </div>
              ) : (
                <div className="aspect-video bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <div className="text-center text-white">
                    <Play className="h-12 w-12 mx-auto mb-2 opacity-80" />
                    <p className="text-sm">Enter a YouTube URL to preview</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

