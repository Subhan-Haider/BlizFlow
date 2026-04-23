'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Star } from 'lucide-react';

interface TestimonialCardProps {
  name: string;
  role: string;
  text: string;
  rating: number;
  avatar?: string;
  delay?: number;
}

export function TestimonialCard({ name, role, text, rating, avatar, delay = 0 }: TestimonialCardProps) {
  return (
    <Card
      className="h-full transition-all duration-300 hover:shadow-2xl hover:scale-105 border-0 shadow-lg animate-fadeIn"
      style={{ animationDelay: `${delay}s` }}
    >
      <CardContent className="p-8">
        <div className="flex mb-4">
          {[...Array(rating)].map((_, i) => (
            <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
          ))}
        </div>
        <p className="text-gray-700 dark:text-gray-300 mb-6 text-lg italic leading-relaxed">"{text}"</p>
        <div className="flex items-center gap-3">
          {avatar && <div className="text-4xl">{avatar}</div>}
          <div>
            <div className="font-bold text-lg">{name}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{role}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

