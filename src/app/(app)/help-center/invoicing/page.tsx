'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function InvoicingPage() {
  const articles = [
    { id: '1', title: 'Creating Your First Invoice', description: 'Step-by-step guide to creating invoices', readTime: '8 min', difficulty: 'Beginner' },
    { id: '2', title: 'Invoice Templates', description: 'Using and customizing invoice templates', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '3', title: 'Adding Line Items', description: 'How to add products and services to invoices', readTime: '6 min', difficulty: 'Beginner' },
    { id: '4', title: 'Invoice Customization', description: 'Customize invoice design and branding', readTime: '12 min', difficulty: 'Intermediate' },
    { id: '5', title: 'Sending Invoices', description: 'Send invoices via email and other methods', readTime: '7 min', difficulty: 'Beginner' },
    { id: '6', title: 'Recurring Invoices', description: 'Set up and manage recurring invoices', readTime: '9 min', difficulty: 'Intermediate' },
    { id: '7', title: 'Invoice Status Tracking', description: 'Track sent, viewed, and paid invoices', readTime: '6 min', difficulty: 'Beginner' },
    { id: '8', title: 'Payment Reminders', description: 'Automate payment reminder emails', readTime: '8 min', difficulty: 'Intermediate' },
    { id: '9', title: 'Partial Payments', description: 'Handle partial payments and installments', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '10', title: 'Invoice Discounts', description: 'Apply discounts and coupons to invoices', readTime: '7 min', difficulty: 'Beginner' },
    { id: '11', title: 'Tax Calculations', description: 'Configure and apply taxes to invoices', readTime: '11 min', difficulty: 'Intermediate' },
    { id: '12', title: 'Multi-Currency Invoices', description: 'Create invoices in different currencies', readTime: '9 min', difficulty: 'Advanced' },
    { id: '13', title: 'Invoice Numbering', description: 'Customize invoice numbering system', readTime: '6 min', difficulty: 'Beginner' },
    { id: '14', title: 'Invoice Attachments', description: 'Add files and documents to invoices', readTime: '5 min', difficulty: 'Beginner' },
    { id: '15', title: 'Bulk Invoice Operations', description: 'Create and manage multiple invoices at once', readTime: '12 min', difficulty: 'Advanced' },
    { id: '16', title: 'Invoice Estimates', description: 'Convert estimates to invoices', readTime: '7 min', difficulty: 'Beginner' },
    { id: '17', title: 'Invoice History', description: 'View and manage invoice history', readTime: '5 min', difficulty: 'Beginner' },
    { id: '18', title: 'Invoice Export', description: 'Export invoices to PDF and other formats', readTime: '6 min', difficulty: 'Beginner' },
    { id: '19', title: 'Client Portal Invoices', description: 'Allow clients to view and pay invoices online', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '20', title: 'Invoice Automation', description: 'Automate invoice creation and sending', readTime: '11 min', difficulty: 'Advanced' },
    { id: '21', title: 'Invoice Terms and Conditions', description: 'Add terms and conditions to invoices', readTime: '5 min', difficulty: 'Beginner' },
    { id: '22', title: 'Invoice Notes', description: 'Add internal and external notes to invoices', readTime: '4 min', difficulty: 'Beginner' },
    { id: '23', title: 'Invoice Approval Workflow', description: 'Set up approval workflows for invoices', readTime: '13 min', difficulty: 'Advanced' },
    { id: '24', title: 'Invoice Duplication', description: 'Duplicate and modify existing invoices', readTime: '5 min', difficulty: 'Beginner' },
    { id: '25', title: 'Invoice Archiving', description: 'Archive and restore invoices', readTime: '6 min', difficulty: 'Beginner' },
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
          Invoicing
        </h1>
        <p className="text-muted-foreground">Complete guide to creating and managing invoices</p>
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

