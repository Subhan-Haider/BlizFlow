'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function ClientsPage() {
  const articles = [
    { id: '1', title: 'Adding Your First Client', description: 'Step-by-step guide to adding clients', readTime: '6 min', difficulty: 'Beginner' },
    { id: '2', title: 'Client Information Management', description: 'Organize and manage client details', readTime: '8 min', difficulty: 'Beginner' },
    { id: '3', title: 'Client Groups and Tags', description: 'Organize clients with groups and tags', readTime: '7 min', difficulty: 'Beginner' },
    { id: '4', title: 'Client Import', description: 'Import clients from CSV or Excel', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '5', title: 'Client Export', description: 'Export client data to various formats', readTime: '6 min', difficulty: 'Beginner' },
    { id: '6', title: 'Client Communication', description: 'Send emails and messages to clients', readTime: '8 min', difficulty: 'Beginner' },
    { id: '7', title: 'Client Portal Access', description: 'Set up client portal for self-service', readTime: '12 min', difficulty: 'Intermediate' },
    { id: '8', title: 'Client Payment History', description: 'View and track client payment history', readTime: '7 min', difficulty: 'Beginner' },
    { id: '9', title: 'Client Notes and Documents', description: 'Add notes and attach documents to clients', readTime: '6 min', difficulty: 'Beginner' },
    { id: '10', title: 'Client Activity Timeline', description: 'Track all client interactions and activities', readTime: '8 min', difficulty: 'Beginner' },
    { id: '11', title: 'Bulk Client Operations', description: 'Perform actions on multiple clients', readTime: '9 min', difficulty: 'Intermediate' },
    { id: '12', title: 'Client Custom Fields', description: 'Add custom fields to client records', readTime: '10 min', difficulty: 'Intermediate' },
    { id: '13', title: 'Client Search and Filters', description: 'Search and filter your client database', readTime: '6 min', difficulty: 'Beginner' },
    { id: '14', title: 'Client Archiving', description: 'Archive inactive clients', readTime: '5 min', difficulty: 'Beginner' },
    { id: '15', title: 'Client Merge', description: 'Merge duplicate client records', readTime: '7 min', difficulty: 'Intermediate' },
    { id: '16', title: 'Client Permissions', description: 'Manage client access and permissions', readTime: '9 min', difficulty: 'Intermediate' },
    { id: '17', title: 'Client Reports', description: 'Generate reports on client activity', readTime: '8 min', difficulty: 'Beginner' },
    { id: '18', title: 'Client API Integration', description: 'Integrate client data with external systems', readTime: '15 min', difficulty: 'Advanced' },
  ];

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Link href="/help-center" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Help Center
        </Link>
        <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
          <Users className="h-8 w-8" />
          Client Management
        </h1>
        <p className="text-muted-foreground">Manage your client database effectively</p>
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

