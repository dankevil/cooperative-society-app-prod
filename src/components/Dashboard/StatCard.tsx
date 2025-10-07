import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  type: 'positive' | 'negative' | 'neutral' | 'warning';
  description?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

const typeStyles = {
  positive: "border-success/20 bg-gradient-to-br from-success/5 to-success/10",
  negative: "border-danger/20 bg-gradient-to-br from-danger/5 to-danger/10", 
  neutral: "border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10",
  warning: "border-warning/20 bg-gradient-to-br from-warning/5 to-warning/10"
};

const iconStyles = {
  positive: "text-success",
  negative: "text-danger",
  neutral: "text-primary", 
  warning: "text-warning"
};

export const StatCard = ({ title, value, icon: Icon, type, description, trend }: StatCardProps) => {
  const formatValue = (val: string | number) => {
    if (typeof val === 'number') {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(val);
    }
    return val;
  };

  return (
    <Card className={cn(
      "transition-all duration-200 hover:shadow-lg hover:scale-[1.02]",
      typeStyles[type]
    )}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground mb-2">
              {title}
            </p>
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-bold text-foreground">
                {formatValue(value)}
              </h3>
              {trend && (
                <span className={cn(
                  "text-xs font-medium px-2 py-1 rounded-full",
                  trend.isPositive 
                    ? "bg-success/10 text-success" 
                    : "bg-danger/10 text-danger"
                )}>
                  {trend.isPositive ? '+' : ''}{trend.value}%
                </span>
              )}
            </div>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">
                {description}
              </p>
            )}
          </div>
          <div className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full",
            `bg-${type === 'positive' ? 'success' : type === 'negative' ? 'danger' : type === 'warning' ? 'warning' : 'primary'}/10`
          )}>
            <Icon className={cn("h-6 w-6", iconStyles[type])} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};