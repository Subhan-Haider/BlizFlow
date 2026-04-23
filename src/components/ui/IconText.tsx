/**
 * IconText Component
 * 
 * A reusable component for displaying icons and text side by side
 * with proper spacing and vertical alignment.
 * 
 * @example
 * <IconText icon={User} spacing="md">
 *   User Profile
 * </IconText>
 */

import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface IconTextProps {
  icon: LucideIcon;
  children: React.ReactNode;
  spacing?: 'sm' | 'md' | 'lg';
  iconSize?: string;
  className?: string;
  iconClassName?: string;
  textClassName?: string;
}

export function IconText({
  icon: Icon,
  children,
  spacing = 'md',
  iconSize = 'h-5 w-5',
  className,
  iconClassName,
  textClassName,
}: IconTextProps) {
  return (
    <div className={cn('flex items-center', {
      'gap-1.5': spacing === 'sm',
      'gap-3': spacing === 'md',
      'gap-4': spacing === 'lg',
    }, className)}>
      <Icon className={cn(iconSize, 'flex-shrink-0', iconClassName)} />
      <span className={cn('flex-1 min-w-0', textClassName)}>
        {children}
      </span>
    </div>
  );
}

