'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Shield,
  Lock,
  Eye,
  FileLock,
  CheckCircle,
  ArrowRight,
  Key,
  Database,
  Globe,
} from 'lucide-react';

const securityFeatures = [
  {
    icon: Shield,
    title: 'Two-Factor Authentication',
    description: 'Protect your account with 2FA using TOTP or email verification',
  },
  {
    icon: Lock,
    title: 'Encrypted Storage',
    description: 'All data is encrypted at rest and in transit using industry-standard encryption',
  },
  {
    icon: Key,
    title: 'Role-Based Access Control',
    description: 'Control who can access what with granular permissions',
  },
  {
    icon: Database,
    title: 'Secure Database',
    description: 'Firebase Firestore with enterprise-grade security',
  },
  {
    icon: FileLock,
    title: 'IP & Country Blocking',
    description: 'Block access from specific IPs or countries',
  },
  {
    icon: Eye,
    title: 'Audit Logs',
    description: 'Track all system activities and changes',
  },
  {
    icon: Globe,
    title: 'SSL/TLS Encryption',
    description: 'All connections secured with SSL/TLS certificates',
  },
  {
    icon: Shield,
    title: 'Regular Security Audits',
    description: 'Continuous monitoring and security updates',
  },
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">Security First</h1>
          <p className="text-xl md:text-2xl mb-8 text-blue-100">Your data is protected with enterprise-grade security</p>
        </div>
      </section>

      {/* Security Features */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {securityFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="p-3 bg-blue-100 rounded-lg w-fit mb-4">
                      <Icon className="h-6 w-6 text-blue-600" />
                    </div>
                    <CardTitle>{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compliance */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-8 text-center">Compliance & Certifications</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { title: 'GDPR Compliant', description: 'Full compliance with EU data protection regulations' },
              { title: 'SOC 2 Certified', description: 'Enterprise-grade security standards' },
              { title: 'ISO 27001', description: 'Information security management' },
            ].map((item, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">Secure Your Business Today</h2>
          <Link href="/sign-up">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
              Get Started
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

