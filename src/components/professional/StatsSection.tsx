'use client';

import { useState, useEffect, useRef } from 'react';
import { TrendingUp, Users, DollarSign, Globe } from 'lucide-react';

interface Stat {
  icon: any;
  value: string;
  label: string;
  change?: string;
}

const stats: Stat[] = [
  { icon: Users, value: '10,000+', label: 'Active Users', change: '+25% this month' },
  { icon: DollarSign, value: '$50M+', label: 'Processed', change: '+40% growth' },
  { icon: Globe, value: '150+', label: 'Countries', change: 'Worldwide' },
  { icon: TrendingUp, value: '99.9%', label: 'Uptime', change: 'Reliable' },
];

export function StatsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
        }
      },
      { threshold: 0.1, rootMargin: '-100px' }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, []);

  return (
    <section ref={ref} className="py-16 sm:py-20 lg:py-24 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`text-center transition-all duration-500 ${isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-500 mb-4 shadow-lg">
                  <Icon className="h-8 w-8 text-white" />
                </div>
                <div
                  className={`text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent mb-2 transition-all duration-500 ${isInView ? 'scale-100' : 'scale-0'}`}
                  style={{ transitionDelay: `${index * 100 + 200}ms` }}
                >
                  {stat.value}
                </div>
                <div className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {stat.label}
                </div>
                {stat.change && (
                  <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                    {stat.change}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

