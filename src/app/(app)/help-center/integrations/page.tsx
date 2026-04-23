'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function IntegrationsPage() {
  const articles = [
    { id: '1', title: 'Introduction to Integrations', description: 'Overview of available integrations', readTime: '5 min', difficulty: 'Beginner' },
    { id: '2', title: 'Stripe Integration', description: 'Connect Stripe for payment processing', readTime: '12 min', difficulty: 'Intermediate' },
    { id: '3', title: 'PayPal Integration', description: 'Set up PayPal payment gateway', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '4', title: 'Zapier Integration', description: 'Automate workflows with Zapier', readTime: '15 min', difficulty: 'Advanced' },
    { id: '5', title: 'QuickBooks Integration', description: 'Sync data with QuickBooks', readTime: '18 min', difficulty: 'Advanced' },
    { id: '6', title: 'Xero Integration', description: 'Connect with Xero accounting software', readTime: '16 min', difficulty: 'Advanced' },
    { id: '7', title: 'Google Calendar Integration', description: 'Sync events with Google Calendar', readTime: '8 min', difficulty: 'Intermediate' },
    { id: '8', title: 'Email Integration', description: 'Connect email accounts for automation', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '9', title: 'API Access', description: 'Use BlizFlow API for custom integrations', readTime: '20 min', difficulty: 'Advanced' },
    { id: '10', title: 'Webhook Configuration', description: 'Set up webhooks for real-time updates', readTime: '14 min', difficulty: 'Advanced' },
  ];

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Link href="/help-center" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Help Center
        </Link>
        <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
          <FileText className="h-8 w-8" />
          Integrations
        </h1>
        <p className="text-muted-foreground">Connect BlizFlow with your favorite tools</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {articles.map((article) => (
          <Link key={article.id} href={`/help-center/article/${article.id}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <Badge variant="outline" className="text-xs">{article.difficulty}</Badge>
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

