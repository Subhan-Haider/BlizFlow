'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Book, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function GettingStartedPage() {
  const articles = [
    {
      id: '1',
      title: 'Welcome to BlizFlow',
      description: 'An introduction to BlizFlow and what you can accomplish',
      readTime: '5 min',
      difficulty: 'Beginner',
    },
    {
      id: '2',
      title: 'Setting Up Your Account',
      description: 'Complete guide to configuring your account settings',
      readTime: '8 min',
      difficulty: 'Beginner',
    },
    {
      id: '3',
      title: 'Navigating the Dashboard',
      description: 'Learn how to navigate and use the main dashboard',
      readTime: '6 min',
      difficulty: 'Beginner',
    },
    {
      id: '4',
      title: 'Creating Your First Invoice',
      description: 'Step-by-step guide to creating and sending your first invoice',
      readTime: '10 min',
      difficulty: 'Beginner',
    },
    {
      id: '5',
      title: 'Adding Your First Client',
      description: 'How to add and manage clients in your account',
      readTime: '7 min',
      difficulty: 'Beginner',
    },
    {
      id: '6',
      title: 'Setting Up Payment Methods',
      description: 'Configure payment gateways to accept online payments',
      readTime: '12 min',
      difficulty: 'Intermediate',
    },
    {
      id: '7',
      title: 'Understanding Your Subscription',
      description: 'Learn about plans, features, and billing',
      readTime: '5 min',
      difficulty: 'Beginner',
    },
    {
      id: '8',
      title: 'Customizing Your Branding',
      description: 'Add your logo and customize invoice templates',
      readTime: '9 min',
      difficulty: 'Intermediate',
    },
    {
      id: '9',
      title: 'Mobile App Setup',
      description: 'Download and set up the BlizFlow mobile app',
      readTime: '6 min',
      difficulty: 'Beginner',
    },
    {
      id: '10',
      title: 'Security Best Practices',
      description: 'Keep your account secure with these tips',
      readTime: '8 min',
      difficulty: 'Beginner',
    },
    {
      id: '11',
      title: 'Keyboard Shortcuts',
      description: 'Speed up your workflow with keyboard shortcuts',
      readTime: '5 min',
      difficulty: 'Beginner',
    },
    {
      id: '12',
      title: 'Getting Help and Support',
      description: 'Learn how to get help when you need it',
      readTime: '4 min',
      difficulty: 'Beginner',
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
          <Book className="h-8 w-8" />
          Getting Started
        </h1>
        <p className="text-muted-foreground">Everything you need to know to get started with BlizFlow</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {articles.map((article) => (
          <Link key={article.id} href={`/help-center/article/${article.id}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">
                      {article.difficulty}
                    </Badge>
                  </div>
                </div>
                <CardTitle className="text-lg mb-2">{article.title}</CardTitle>
                <CardDescription>{article.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {article.readTime} read
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

