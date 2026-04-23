'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    label: string;
  };
  icon: LucideIcon;
  iconColor?: string;
  trend?: 'up' | 'down' | 'neutral';
  description?: string;
  delay?: number;
  gradient?: string;
}

export function StatCard({
  title,
  value,
  change,
  icon: Icon,
  iconColor = 'text-blue-600',
  trend,
  description,
  delay = 0,
  gradient,
}: StatCardProps) {
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, delay * 1000);

    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      ref={cardRef}
      className={cn(
        'transition-all duration-500 ease-out',
        isVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95',
        'hover:-translate-y-2'
      )}
    >
      <Card className={cn(
        "border-0 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden relative group backdrop-blur-sm",
        gradient || 'bg-white/80 dark:bg-gray-800/80'
      )}>
        {/* Gradient background overlay */}
        <div className={cn(
          "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300",
          gradient || 'bg-gradient-to-br from-gray-50/50 to-gray-100/50 dark:from-gray-700/50 dark:to-gray-800/50'
        )} />

        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 relative z-10">
          <CardTitle className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
            {title}
          </CardTitle>
          <div className={cn(
            'p-2.5 sm:p-3 rounded-xl shadow-sm backdrop-blur-md',
            gradient ? 'bg-white/20 dark:bg-black/20' : 'bg-gray-50 dark:bg-gray-700',
            iconColor,
            'dark:opacity-90 transition-transform duration-200 group-hover:scale-110'
          )}>
            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-current" />
          </div>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="text-3xl sm:text-4xl font-bold mb-2 dark:text-foreground bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
            {value}
          </div>
          {description && (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-3 font-medium">{description}</p>
          )}
          {change && (
            <div className="flex items-center gap-1.5 text-xs sm:text-sm">
              {trend === 'up' && (
                <div className="p-1 bg-green-100 dark:bg-green-900/30 rounded">
                  <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-green-600 dark:text-green-400" />
                </div>
              )}
              {trend === 'down' && (
                <div className="p-1 bg-red-100 dark:bg-red-900/30 rounded">
                  <TrendingDown className="h-3 w-3 sm:h-4 sm:w-4 text-red-600 dark:text-red-400" />
                </div>
              )}
              <span
                className={cn(
                  'font-semibold',
                  trend === 'up' && 'text-green-600 dark:text-green-400',
                  trend === 'down' && 'text-red-600 dark:text-red-400',
                  trend === 'neutral' && 'text-gray-600 dark:text-gray-400'
                )}
              >
                {change.value > 0 ? '+' : ''}
                {change.value}%
              </span>
              <span className="text-gray-500 dark:text-gray-400">{change.label}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default StatCard;
