'use client';

import Link from 'next/link';
import { BookOpen, FileText, Code, Video, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DocsPage() {
  const docCategories = [
    {
      title: 'Getting Started',
      description: 'Learn the basics and get up and running quickly',
      icon: BookOpen,
      links: [
        { title: 'Quick Start Guide', href: '/guides' },
        { title: 'Account Setup', href: '/guides' },
        { title: 'First Steps', href: '/guides' },
      ],
    },
    {
      title: 'Features',
      description: 'Explore all features and capabilities',
      icon: FileText,
      links: [
        { title: 'Invoicing', href: '/guides' },
        { title: 'CRM', href: '/guides' },
        { title: 'Inventory', href: '/guides' },
        { title: 'Reports', href: '/guides' },
      ],
    },
    {
      title: 'API Reference',
      description: 'Integrate with our API',
      icon: Code,
      links: [
        { title: 'Authentication', href: '/settings/security/api-keys' },
        { title: 'Endpoints', href: '/settings/security/api-keys' },
        { title: 'Webhooks', href: '/settings/security/api-keys' },
      ],
    },
    {
      title: 'Video Tutorials',
      description: 'Watch step-by-step tutorials',
      icon: Video,
      links: [
        { title: 'Getting Started Videos', href: '/guides' },
        { title: 'Advanced Features', href: '/guides' },
        { title: 'Tips & Tricks', href: '/guides' },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Documentation</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Everything you need to know about using BlizFlow
          </p>
        </div>

        <div className="mb-8 max-w-2xl mx-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search documentation..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {docCategories.map((category) => {
            const Icon = category.icon;
            return (
              <Card key={category.title} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <Icon className="h-6 w-6 text-blue-600" />
                    <CardTitle>{category.title}</CardTitle>
                  </div>
                  <CardDescription>{category.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {category.links.map((link) => (
                      <li key={link.title}>
                        <Link
                          href={link.href}
                          className="text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          {link.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
              <CardDescription>
                Can't find what you're looking for? Our support team is here to help.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 justify-center">
                <Link href="/contact">
                  <Button>Contact Support</Button>
                </Link>
                <Link href="/guides">
                  <Button variant="outline">View Guides</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

