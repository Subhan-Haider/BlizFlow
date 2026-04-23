/**
 * Lazy icon loader to reduce bundle size
 * Only loads icons when needed
 */

import { lazy, ComponentType } from 'react';

// Create a dynamic icon loader
export function createIconLoader() {
  const iconCache = new Map<string, ComponentType<any>>();

  return function loadIcon(iconName: string) {
    if (iconCache.has(iconName)) {
      return iconCache.get(iconName)!;
    }

    const IconComponent = lazy(() =>
      import('lucide-react').then((mod) => {
        const Icon = (mod as any)[iconName];
        if (!Icon) {
          console.warn(`Icon ${iconName} not found`);
          return { default: () => null };
        }
        iconCache.set(iconName, Icon);
        return { default: Icon };
      })
    );

    return IconComponent;
  };
}

// Preload common icons
export const preloadCommonIcons = async () => {
  const commonIcons = [
    'Settings',
    'User',
    'FileText',
    'DollarSign',
    'Package',
    'Users',
    'ArrowRight',
    'CheckCircle',
    'X',
    'Search',
  ];

  const { default: lucide } = await import('lucide-react');
  commonIcons.forEach((icon) => {
    if ((lucide as any)[icon]) {
      // Preload icon
    }
  });
};

