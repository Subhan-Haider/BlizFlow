'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function BillingPage() {
  const articles = [
    { id: '1', title: 'Payment Methods Overview', description: 'Introduction to payment methods', readTime: '5 min', difficulty: 'Beginner' },
    { id: '2', title: 'Setting Up Stripe', description: 'Configure Stripe payment gateway', readTime: '12 min', difficulty: 'Intermediate' },
    { id: '3', title: 'Setting Up PayPal', description: 'Configure PayPal payment gateway', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '4', title: 'Payment Processing', description: 'How payments are processed and received', readTime: '8 min', difficulty: 'Beginner' },
    { id: '5', title: 'Payment Reminders', description: 'Set up automated payment reminders', readTime: '9 min', difficulty: 'Intermediate' },
    { id: '6', title: 'Subscription Management', description: 'Manage subscription plans and billing', readTime: '11 min', difficulty: 'Intermediate' },
    { id: '7', title: 'Payment History', description: 'View and track payment history', readTime: '6 min', difficulty: 'Beginner' },
    { id: '8', title: 'Refund Processing', description: 'Process refunds for payments', readTime: '10 min', difficulty: 'Intermediate' },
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
          Billing & Payments
        </h1>
        <p className="text-muted-foreground">Manage payments and billing settings</p>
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

