'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowRight, Target } from 'lucide-react';
import Link from 'next/link';

interface PricingCardProps {
  name: string;
  price: string;
  period: string;
  features: string[];
  popular?: boolean;
  gradient: string;
  delay?: number;
}

export function PricingCard({ name, price, period, features, popular = false, gradient, delay = 0 }: PricingCardProps) {
  return (
    <Card
      className={`h-full flex flex-col relative transition-all duration-300 hover:shadow-2xl hover:scale-105 ${
        popular ? 'border-2 border-blue-500 shadow-xl scale-105 z-10' : 'border-0 shadow-lg'
      } animate-fadeIn`}
      style={{ animationDelay: `${delay}s` }}
    >
      {popular && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-blue-600 to-emerald-600 text-white px-6 py-2 rounded-full text-sm font-semibold shadow-lg whitespace-nowrap">
          Most Popular
        </div>
      )}
      <CardHeader className="text-center pt-8 pb-4">
        <div className={`w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
          <Target className="h-8 w-8 text-white" />
        </div>
        <CardTitle className="text-2xl font-bold mb-2">{name}</CardTitle>
        <div className="mb-4">
          <span className="text-5xl font-bold text-gray-900 dark:text-white">{price}</span>
          <span className="text-gray-600 dark:text-gray-400 text-lg ml-1">{period}</span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        <ul className="space-y-4 mb-8 flex-1">
          {features.map((feature, i) => (
            <li key={i} className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
              <span className="text-gray-700 dark:text-gray-300 text-sm">{feature}</span>
            </li>
          ))}
        </ul>
        <Link href="/sign-up" className="block mt-auto">
          <Button
            className={`w-full py-6 text-lg font-semibold ${
              popular
                ? 'bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white shadow-lg'
                : ''
            }`}
            variant={popular ? 'default' : 'outline'}
          >
            Get Started
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

