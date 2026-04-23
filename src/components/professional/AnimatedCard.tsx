'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';

interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  hover?: boolean;
}

export function AnimatedCard({ children, className, delay = 0, hover = true }: AnimatedCardProps) {
  // Use CSS animation delay instead of JS state to prevent hydration mismatches
  const style = { animationDelay: `${delay}s` };

  return (
    <div
      style={style}
      className={cn(
        'animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-backwards',
        hover && 'hover:-translate-y-1 hover:shadow-lg transition-all duration-300',
        className
      )}
    >
      <Card className={cn('h-full border-0 shadow-sm transition-shadow duration-200', hover && 'hover:shadow-lg')}>
        {children}
      </Card>
    </div>
  );
}

export default AnimatedCard;
