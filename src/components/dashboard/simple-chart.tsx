/**
 * Simple Bar Chart Component
 * Fallback chart that doesn't require recharts
 */

interface ChartData {
  month: string;
  revenue: number;
}

interface SimpleChartProps {
  data: ChartData[];
  height?: number;
}

export function SimpleChart({ data, height = 300 }: SimpleChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <p className="text-muted-foreground">No data available</p>
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map(d => d.revenue), 1);

  return (
    <div className="w-full" style={{ height }}>
      <div className="flex items-end justify-between h-full gap-2">
        {data.map((item, index) => {
          const barHeight = (item.revenue / maxRevenue) * 100;
          return (
            <div key={index} className="flex-1 flex flex-col items-center justify-end">
              <div
                className="w-full bg-blue-600 rounded-t transition-all hover:bg-blue-700"
                style={{
                  height: `${barHeight}%`,
                  minHeight: barHeight > 0 ? '4px' : '0',
                }}
                title={`${item.month}: $${(item.revenue * 1000).toLocaleString()}`}
              />
              <span className="text-xs text-muted-foreground mt-2">{item.month}</span>
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mt-4 px-2">
        <span>$0K</span>
        <span>${Math.ceil(maxRevenue)}K</span>
      </div>
    </div>
  );
}

