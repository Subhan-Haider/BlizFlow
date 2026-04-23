'use client';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: 'success' | 'error' | 'warning' | 'pending' | 'active' | 'inactive';
  label?: string;
  showIcon?: boolean;
  className?: string;
}

const statusConfig = {
  success: {
    className: 'bg-green-100 text-green-800 border-green-200',
    icon: CheckCircle2,
    defaultLabel: 'Active',
  },
  error: {
    className: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircle,
    defaultLabel: 'Error',
  },
  warning: {
    className: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: AlertCircle,
    defaultLabel: 'Warning',
  },
  pending: {
    className: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: Clock,
    defaultLabel: 'Pending',
  },
  active: {
    className: 'bg-green-100 text-green-800 border-green-200',
    icon: CheckCircle2,
    defaultLabel: 'Active',
  },
  inactive: {
    className: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: XCircle,
    defaultLabel: 'Inactive',
  },
};

export function StatusBadge({
  status,
  label,
  showIcon = true,
  className,
}: StatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn(
        'flex items-center gap-1.5 font-medium',
        config.className,
        className
      )}
    >
      {showIcon && <Icon className="h-3 w-3" />}
      {label || config.defaultLabel}
    </Badge>
  );
}

