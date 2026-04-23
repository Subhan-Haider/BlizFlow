'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, ArrowLeft, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function ReportsPage() {
  const articles = [
    {
      id: '1',
      title: 'Understanding Reports Overview',
      description: 'Introduction to the reports section and available report types',
      readTime: '6 min',
      difficulty: 'Beginner',
    },
    {
      id: '2',
      title: 'Revenue Reports',
      description: 'How to generate and interpret revenue reports',
      readTime: '8 min',
      difficulty: 'Beginner',
    },
    {
      id: '3',
      title: 'Expense Reports',
      description: 'Track and analyze your business expenses',
      readTime: '7 min',
      difficulty: 'Beginner',
    },
    {
      id: '4',
      title: 'Profit & Loss Statements',
      description: 'Generate comprehensive P&L statements',
      readTime: '10 min',
      difficulty: 'Intermediate',
    },
    {
      id: '5',
      title: 'Client Reports',
      description: 'Analyze client activity and payment history',
      readTime: '8 min',
      difficulty: 'Beginner',
    },
    {
      id: '6',
      title: 'Invoice Reports',
      description: 'Track invoice status, aging, and collections',
      readTime: '9 min',
      difficulty: 'Beginner',
    },
    {
      id: '7',
      title: 'Tax Reports',
      description: 'Generate reports for tax filing purposes',
      readTime: '12 min',
      difficulty: 'Intermediate',
    },
    {
      id: '8',
      title: 'Custom Report Builder',
      description: 'Create custom reports with specific criteria',
      readTime: '15 min',
      difficulty: 'Advanced',
    },
    {
      id: '9',
      title: 'Exporting Reports',
      description: 'Export reports to PDF, Excel, and CSV formats',
      readTime: '5 min',
      difficulty: 'Beginner',
    },
    {
      id: '10',
      title: 'Scheduled Reports',
      description: 'Set up automatic report generation and delivery',
      readTime: '8 min',
      difficulty: 'Intermediate',
    },
    {
      id: '11',
      title: 'Dashboard Analytics',
      description: 'Understanding the analytics dashboard',
      readTime: '7 min',
      difficulty: 'Beginner',
    },
    {
      id: '12',
      title: 'Advanced Analytics',
      description: 'Deep dive into advanced analytics features',
      readTime: '12 min',
      difficulty: 'Advanced',
    },
    {
      id: '13',
      title: 'Report Filters and Date Ranges',
      description: 'How to filter reports and select date ranges',
      readTime: '6 min',
      difficulty: 'Beginner',
    },
    {
      id: '14',
      title: 'Sharing Reports',
      description: 'Share reports with team members and clients',
      readTime: '5 min',
      difficulty: 'Beginner',
    },
    {
      id: '15',
      title: 'Report Templates',
      description: 'Use and customize report templates',
      readTime: '9 min',
      difficulty: 'Intermediate',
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
          <FileText className="h-8 w-8" />
          Reports & Analytics
        </h1>
        <p className="text-muted-foreground">Learn how to generate, analyze, and export reports</p>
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

