'use client';

import Link from 'next/link';
import { Video, BookOpen, PlayCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function TutorialsPage() {
  const tutorialCategories = [
    {
      title: 'Getting Started',
      description: 'Learn the basics of BlizFlow',
      tutorials: [
        { title: 'Creating Your First Invoice', href: '/guides' },
        { title: 'Setting Up Your Account', href: '/guides' },
        { title: 'Adding Your First Client', href: '/guides' },
      ],
    },
    {
      title: 'Advanced Features',
      description: 'Master advanced features and workflows',
      tutorials: [
        { title: 'Automating Your Workflow', href: '/guides' },
        { title: 'Using the API', href: '/settings/security/api-keys' },
        { title: 'Custom Reports', href: '/guides' },
      ],
    },
    {
      title: 'Video Tutorials',
      description: 'Watch step-by-step video guides',
      tutorials: [
        { title: 'Complete Platform Overview', href: '/guides' },
        { title: 'Invoice Management', href: '/guides' },
        { title: 'CRM Best Practices', href: '/guides' },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Tutorials</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Learn how to get the most out of BlizFlow with our step-by-step tutorials
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {tutorialCategories.map((category) => (
            <Card key={category.title} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{category.title}</CardTitle>
                <CardDescription>{category.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {category.tutorials.map((tutorial) => (
                    <li key={tutorial.title}>
                      <Link
                        href={tutorial.href}
                        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        <ArrowRight className="h-4 w-4" />
                        {tutorial.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Video className="h-6 w-6 text-blue-600" />
              <CardTitle>Video Learning</CardTitle>
            </div>
            <CardDescription>
              Prefer watching? Check out our video tutorials and guides
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/guides">
              <Button className="w-full">
                <PlayCircle className="h-4 w-4 mr-2" />
                Browse Video Guides
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

