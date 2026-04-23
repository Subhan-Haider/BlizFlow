'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Calendar, Tag } from 'lucide-react';

export default function ChangelogPage() {
  const updates = [
    {
      version: '2.0.0',
      date: '2024-12-06',
      type: 'major',
      title: 'Major Update: 100+ New Features',
      changes: [
        'Added Workflow Automation',
        'Added Help Center',
        'Improved performance by 50%',
        'Enhanced security features',
      ],
    },
    {
      version: '1.9.0',
      date: '2024-12-01',
      type: 'feature',
      title: 'New Features & Improvements',
      changes: [
        'Added Calendar integration',
        'Added File Manager',
        'Added Notes feature',
        'Improved invoice templates',
        'Enhanced client management',
      ],
    },
    {
      version: '1.8.0',
      date: '2024-11-25',
      type: 'feature',
      title: 'AI Features Update',
      changes: [
        'Added AI Email Generation',
        'Added AI Invoice Assistant',
        'Improved AI Assistant',
        'Enhanced automation',
      ],
    },
    {
      version: '1.7.0',
      date: '2024-11-20',
      type: 'improvement',
      title: 'Performance & Security',
      changes: [
        'Improved page load times',
        'Enhanced security measures',
        'Fixed various bugs',
        'Updated dependencies',
      ],
    },
  ];

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'major':
        return 'bg-purple-500';
      case 'feature':
        return 'bg-blue-500';
      case 'improvement':
        return 'bg-green-500';
      case 'fix':
        return 'bg-orange-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
          <Sparkles className="h-8 w-8" />
          Changelog
        </h1>
        <p className="text-muted-foreground">See what's new and improved in BlizFlow</p>
      </div>

      <div className="space-y-6">
        {updates.map((update, index) => (
          <Card key={index}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={getTypeColor(update.type)}>{update.type}</Badge>
                    <CardTitle className="text-xl">{update.title}</CardTitle>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Tag className="h-4 w-4" />
                      <span>v{update.version}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      <span>{new Date(update.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {update.changes.map((change, changeIndex) => (
                  <li key={changeIndex} className="flex items-start gap-2">
                    <span className="text-green-500 mt-1">✓</span>
                    <span>{change}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

