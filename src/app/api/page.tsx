'use client';

import Link from 'next/link';
import { Code, Key, Webhook, BookOpen, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function APIPage() {
  const apiSections = [
    {
      title: 'Get Started',
      description: 'Learn how to authenticate and make your first API call',
      icon: Zap,
      href: '/settings/security/api-keys',
    },
    {
      title: 'API Keys',
      description: 'Manage your API keys and access tokens',
      icon: Key,
      href: '/settings/security/api-keys',
    },
    {
      title: 'Webhooks',
      description: 'Set up webhooks to receive real-time events',
      icon: Webhook,
      href: '/settings/security/api-keys',
    },
    {
      title: 'API Reference',
      description: 'Complete API endpoint documentation',
      icon: Code,
      href: '/settings/security/api-keys',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">API Documentation</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Integrate BlizFlow with your applications using our powerful REST API
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {apiSections.map((section) => {
            const Icon = section.icon;
            return (
              <Card key={section.title} className="hover:shadow-lg transition-shadow">
                <Link href={section.href}>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <Icon className="h-6 w-6 text-blue-600" />
                      <CardTitle>{section.title}</CardTitle>
                    </div>
                    <CardDescription>{section.description}</CardDescription>
                  </CardHeader>
                </Link>
              </Card>
            );
          })}
        </div>

        <Card className="max-w-4xl mx-auto mb-8">
          <CardHeader>
            <CardTitle>Quick Start</CardTitle>
            <CardDescription>Get started with the BlizFlow API in minutes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <div className="mb-2">
                <span className="text-green-400">#</span> Get your API key from Settings
              </div>
              <div className="mb-2">
                <span className="text-green-400">$</span> curl -X GET https://api.blizflow.online/v1/invoices \
              </div>
              <div className="ml-4 mb-2">
                -H "Authorization: Bearer YOUR_API_KEY"
              </div>
            </div>
            <div className="mt-4">
              <Link href="/settings/security/api-keys">
                <Button>Get Your API Key</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
              <CardDescription>
                Check out our documentation or contact our developer support team.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 justify-center">
                <Link href="/docs">
                  <Button>View Documentation</Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline">Contact Support</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

