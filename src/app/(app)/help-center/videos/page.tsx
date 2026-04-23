'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Play, Clock, Eye, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function VideosPage() {
  const videoCategories = [
    { id: 'getting-started', name: 'Getting Started', count: 5 },
    { id: 'invoicing', name: 'Invoicing', count: 8 },
    { id: 'clients', name: 'Client Management', count: 6 },
    { id: 'reports', name: 'Reports & Analytics', count: 4 },
    { id: 'integrations', name: 'Integrations', count: 7 },
    { id: 'automation', name: 'Automation & Workflows', count: 5 },
  ];

  const videos = [
    {
      id: '1',
      title: 'Getting Started with BlizFlow',
      description: 'Learn the basics of BlizFlow and how to set up your account',
      duration: '8:32',
      views: 1250,
      category: 'Getting Started',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '2',
      title: 'Creating Your First Invoice',
      description: 'Step-by-step guide to creating and sending invoices',
      duration: '12:15',
      views: 980,
      category: 'Invoicing',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '3',
      title: 'Managing Clients and Contacts',
      description: 'How to add, organize, and manage your client database',
      duration: '10:45',
      views: 850,
      category: 'Client Management',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '4',
      title: 'Understanding Reports and Analytics',
      description: 'Navigate through reports and understand your business metrics',
      duration: '15:20',
      views: 720,
      category: 'Reports & Analytics',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '5',
      title: 'Setting Up Payment Methods',
      description: 'Configure Stripe, PayPal, and other payment gateways',
      duration: '9:30',
      views: 650,
      category: 'Billing & Payments',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '6',
      title: 'Workflow Automation Basics',
      description: 'Create automated workflows to streamline your business',
      duration: '14:50',
      views: 580,
      category: 'Automation & Workflows',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '7',
      title: 'Integrating with Third-Party Apps',
      description: 'Connect BlizFlow with Zapier, QuickBooks, and more',
      duration: '11:25',
      views: 520,
      category: 'Integrations',
      thumbnail: '/api/placeholder/400/225',
    },
    {
      id: '8',
      title: 'Advanced Invoice Customization',
      description: 'Customize invoice templates and branding',
      duration: '13:40',
      views: 480,
      category: 'Invoicing',
      thumbnail: '/api/placeholder/400/225',
    },
  ];

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Link href="/help-center" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Help Center
        </Link>
        <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
          <Video className="h-8 w-8" />
          Video Tutorials
        </h1>
        <p className="text-muted-foreground">Watch step-by-step video guides to master BlizFlow</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {videoCategories.map((category) => (
          <Card key={category.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-lg">{category.name}</CardTitle>
              <CardDescription>{category.count} videos</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="mb-6">
        <h2 className="text-2xl font-semibold mb-4">All Videos</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <Card key={video.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="relative aspect-video bg-muted">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-16 w-16 rounded-full bg-black/70 flex items-center justify-center">
                    <Play className="h-8 w-8 text-white ml-1" />
                  </div>
                </div>
                <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {video.duration}
                </div>
              </div>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-lg flex-1">{video.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{video.description}</p>
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{video.category}</Badge>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Eye className="h-3 w-3" />
                    {video.views.toLocaleString()}
                  </div>
                </div>
                <Button className="w-full mt-4" variant="outline">
                  <Play className="h-4 w-4 mr-2" />
                  Watch Video
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

