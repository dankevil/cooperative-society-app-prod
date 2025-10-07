import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Rocket, Sparkles, Construction } from "lucide-react";

interface ComingSoonProps {
  title?: string;
  description?: string;
  icon?: "rocket" | "sparkles" | "construct";
  actionLabel?: string;
  onAction?: () => void;
}

const iconMap = {
  rocket: Rocket,
  sparkles: Sparkles,
  construct: Construction,
};

export const ComingSoon = ({
  title = "Feature in Progress",
  description = "We're crafting this experience. Check back shortly for updates!",
  icon = "rocket",
  actionLabel,
  onAction,
}: ComingSoonProps) => {
  const Icon = iconMap[icon];

  return (
    <div className="flex items-center justify-center py-16">
      <Card className="max-w-xl w-full text-center border-dashed border-2 border-primary/30 bg-primary/5">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription className="text-base leading-relaxed">{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This page will soon include detailed workflows, insights, and actionable dashboards tailored for your cooperative.
            </p>
            {actionLabel && (
              <Button onClick={onAction} className="gap-2 mx-auto">
                <Sparkles className="h-4 w-4" />
                {actionLabel}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
