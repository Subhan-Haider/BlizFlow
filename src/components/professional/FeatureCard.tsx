'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  delay?: number;
  gradient?: string;
}

export function FeatureCard({ icon: Icon, title, description, delay = 0, gradient = 'from-blue-500 to-emerald-500' }: FeatureCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="opacity-0 animate-fadeIn"
      style={{ animationDelay: `${delay}s` }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Card className="h-full transition-all duration-300 hover:shadow-xl hover:scale-105 border-2 hover:border-blue-300 dark:hover:border-blue-700">
        <CardHeader>
          <div
            className={`w-14 h-14 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-4 shadow-lg transition-transform duration-600 ${hovered ? 'rotate-360' : ''}`}
          >
            <Icon className="h-7 w-7 text-white" />
          </div>
          <CardTitle className="text-xl mb-2">{title}</CardTitle>
          <CardDescription className="text-base">{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className={`flex items-center text-blue-600 dark:text-blue-400 font-medium text-sm transition-transform duration-300 ${hovered ? 'translate-x-1' : ''}`}>
            Learn more
            <svg
              className={`w-4 h-4 ml-1 transition-transform duration-300 ${hovered ? 'translate-x-1' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
