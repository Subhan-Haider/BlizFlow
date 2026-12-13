import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { type LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: { value: number; label: string };
  icon: LucideIcon;
  iconColor?: string;
  trend?: 'up' | 'down' | 'neutral';
  description?: string;
}

export function StatCard({
  title, value, change, icon: Icon, iconColor, trend, description,
}: StatCardProps) {
  const TrendIcon = trend === 'down' ? TrendingDown : TrendingUp;

  return (
    <Card className="min-w-0 rounded-2xl border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 px-4 pb-3 pt-4 sm:px-5">
        <CardTitle className="text-sm font-medium leading-snug text-muted-foreground">{title}</CardTitle>
        <span className={cn('shrink-0 rounded-lg bg-muted p-2', iconColor)}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </CardHeader>
      <CardContent className="px-4 pb-5 sm:px-5">
        <p className="break-words text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">{value}</p>
        {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        {change && (
          <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            {change.value !== 0 && trend !== 'neutral' && trend && <TrendIcon aria-hidden="true" className="size-3.5" />}
            <span className="font-semibold tabular-nums text-foreground">{change.value}%</span>
            <span>{change.label}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default StatCard;
