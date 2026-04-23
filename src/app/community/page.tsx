'use client';

import Link from 'next/link';
import { Users, MessageSquare, Github, BookOpen, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function CommunityPage() {
  const communityLinks = [
    {
      title: 'GitHub',
      description: 'Contribute to open-source projects and report issues',
      icon: Github,
      href: 'https://github.com',
      external: true,
    },
    {
      title: 'Discord',
      description: 'Join our Discord server for real-time discussions',
      icon: MessageSquare,
      href: '/contact',
      external: false,
    },
    {
      title: 'Blog',
      description: 'Read the latest updates, tips, and tutorials',
      icon: BookOpen,
      href: '/blog',
      external: false,
    },
    {
      title: 'Feature Requests',
      description: 'Share your ideas and vote on upcoming features',
      icon: Heart,
      href: '/features',
      external: false,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Join Our Community</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Connect with other BlizFlow users, share ideas, and get help
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {communityLinks.map((link) => {
            const Icon = link.icon;
            const LinkComponent = link.external ? 'a' : Link;
            const linkProps = link.external
              ? { href: link.href, target: '_blank', rel: 'noopener noreferrer' }
              : { href: link.href };

            return (
              <Card key={link.title} className="hover:shadow-lg transition-shadow">
                <LinkComponent {...linkProps}>
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <Icon className="h-6 w-6 text-blue-600" />
                      <CardTitle>{link.title}</CardTitle>
                    </div>
                    <CardDescription>{link.description}</CardDescription>
                  </CardHeader>
                </LinkComponent>
              </Card>
            );
          })}
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-6 w-6 text-blue-600" />
              Community Guidelines
            </CardTitle>
            <CardDescription>
              Help us maintain a welcoming and helpful community
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-gray-600">
              <li className="flex items-start gap-2">
                <span className="text-blue-600">•</span>
                <span>Be respectful and kind to all community members</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600">•</span>
                <span>Share knowledge and help others when you can</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600">•</span>
                <span>Provide constructive feedback and suggestions</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600">•</span>
                <span>Follow platform rules and guidelines</span>
              </li>
            </ul>
            <div className="mt-6">
              <Link href="/contact">
                <Button>Get Involved</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

