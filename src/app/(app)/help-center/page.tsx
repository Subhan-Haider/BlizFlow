'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { HelpCircle, Search, Book, Video, FileText, MessageCircle, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    { id: 'getting-started', name: 'Getting Started', icon: Book, count: 12 },
    { id: 'invoicing', name: 'Invoicing', icon: FileText, count: 25 },
    { id: 'clients', name: 'Client Management', icon: FileText, count: 18 },
    { id: 'reports', name: 'Reports & Analytics', icon: FileText, count: 15 },
    { id: 'integrations', name: 'Integrations', icon: FileText, count: 10 },
    { id: 'billing', name: 'Billing & Payments', icon: FileText, count: 8 },
  ];

  const popularArticles = [
    { id: '1', title: 'How to Create Your First Invoice', category: 'Invoicing', views: 1250 },
    { id: '2', title: 'Setting Up Payment Methods', category: 'Billing', views: 980 },
    { id: '3', title: 'Managing Clients and Contacts', category: 'Clients', views: 850 },
    { id: '4', title: 'Understanding Reports', category: 'Reports', views: 720 },
    { id: '5', title: 'Integrating with Stripe', category: 'Integrations', views: 650 },
  ];

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
          <HelpCircle className="h-8 w-8" />
          Help Center
        </h1>
        <p className="text-muted-foreground">Find answers to your questions</p>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for help articles..."
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {categories.map((category) => {
          const Icon = category.icon;
          return (
            <Link key={category.id} href={`/help-center/${category.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Icon className="h-6 w-6 text-blue-500" />
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <CardTitle className="text-lg">{category.name}</CardTitle>
                  <CardDescription>{category.count} articles</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Popular Articles</CardTitle>
          <CardDescription>Most viewed help articles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {popularArticles.map((article) => (
              <Link
                key={article.id}
                href={`/help-center/article/${article.id}`}
                className="block p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">{article.title}</h3>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{article.category}</Badge>
                      <span className="text-sm text-muted-foreground">{article.views} views</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4 mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="h-5 w-5" />
              Video Tutorials
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">Watch step-by-step video guides</p>
            <Button asChild>
              <Link href="/help-center/videos">Watch Videos</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Contact Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">Need more help? Contact our support team</p>
            <Button asChild variant="outline">
              <Link href="/help-center/contact">Get Support</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

