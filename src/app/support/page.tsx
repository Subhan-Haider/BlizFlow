'use client';

import Link from 'next/link';
import { HelpCircle, MessageSquare, Mail, BookOpen, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SupportPage() {
  const supportOptions = [
    {
      title: 'Help Center',
      description: 'Browse our knowledge base for answers to common questions',
      icon: BookOpen,
      href: '/guides',
      color: 'text-blue-600',
    },
    {
      title: 'Contact Us',
      description: 'Reach out to our support team for personalized assistance',
      icon: Mail,
      href: '/contact',
      color: 'text-green-600',
    },
    {
      title: 'Live Chat',
      description: 'Chat with our support team in real-time',
      icon: MessageSquare,
      href: '/contact',
      color: 'text-purple-600',
    },
    {
      title: 'Documentation',
      description: 'Comprehensive guides and API documentation',
      icon: HelpCircle,
      href: '/docs',
      color: 'text-orange-600',
    },
  ];

  const faqs = [
    {
      question: 'How do I get started?',
      answer: 'Check out our getting started guide in the Help Center.',
      link: '/guides',
    },
    {
      question: 'How do I reset my password?',
      answer: 'Use the forgot password link on the sign-in page.',
      link: '/forgot-password',
    },
    {
      question: 'How do I contact support?',
      answer: 'You can reach us through the contact form or email.',
      link: '/contact',
    },
    {
      question: 'Where can I find API documentation?',
      answer: 'Visit our API documentation page for complete details.',
      link: '/settings/security/api-keys',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Support Center</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            We're here to help you succeed with BlizFlow
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {supportOptions.map((option) => {
            const Icon = option.icon;
            return (
              <Card key={option.title} className="hover:shadow-lg transition-shadow cursor-pointer">
                <Link href={option.href}>
                  <CardHeader>
                    <Icon className={`h-8 w-8 ${option.color} mb-2`} />
                    <CardTitle className="text-lg">{option.title}</CardTitle>
                    <CardDescription>{option.description}</CardDescription>
                  </CardHeader>
                </Link>
              </Card>
            );
          })}
        </div>

        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6 text-center">Frequently Asked Questions</h2>
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {faqs.map((faq, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="text-lg">{faq.question}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-3">{faq.answer}</p>
                  <Link href={faq.link}>
                    <Button variant="link" className="p-0">
                      Learn more →
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Still need help?</CardTitle>
            <CardDescription>
              Our support team is available 24/7 to assist you with any questions or issues.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 justify-center">
              <Link href="/contact">
                <Button>Contact Support</Button>
              </Link>
              <Link href="/guides">
                <Button variant="outline">Browse Guides</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

