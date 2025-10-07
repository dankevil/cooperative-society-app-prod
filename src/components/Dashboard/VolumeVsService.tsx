import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BarChart3, ShieldCheck, Timer, Users } from "lucide-react";

const weeklyVolume = [
  { day: "Monday", volume: 1136, services: 685 },
  { day: "Tuesday", volume: 980, services: 612 },
  { day: "Wednesday", volume: 1250, services: 710 },
  { day: "Thursday", volume: 1185, services: 690 },
  { day: "Friday", volume: 1050, services: 655 },
  { day: "Saturday", volume: 920, services: 630 },
  { day: "Sunday", volume: 860, services: 580 },
];

const serviceMetrics = [
  { label: "Payment Processing", value: 92, target: 95 },
  { label: "Support Response", value: 88, target: 90 },
  { label: "Loan Approvals", value: 85, target: 88 },
  { label: "Document Verification", value: 94, target: 96 },
];

export const VolumeVsService = () => {
  const totalVolume = weeklyVolume.reduce((sum, item) => sum + item.volume, 0);
  const totalServices = weeklyVolume.reduce((sum, item) => sum + item.services, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Volume vs Service Levels</h1>
          <p className="text-muted-foreground mt-1">
            Balance operational load with service quality metrics to maintain member trust.
          </p>
        </div>
        <Button className="gap-2">
          <BarChart3 className="h-4 w-4" />
          Generate Weekly Report
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border-blue-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Weekly Volume</p>
                <p className="text-3xl font-bold">{totalVolume.toLocaleString()}</p>
                <p className="text-xs text-blue-500 mt-1">+6.3% vs last week</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Service Actions</p>
                <p className="text-3xl font-bold">{totalServices.toLocaleString()}</p>
                <p className="text-xs text-emerald-500 mt-1">+4.1% vs last week</p>
              </div>
              <ShieldCheck className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg. Resolution</p>
                <p className="text-3xl font-bold">3h 20m</p>
                <p className="text-xs text-amber-500 mt-1">Goal: under 3h</p>
              </div>
              <Timer className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-rose-500/10 to-red-500/10 border-rose-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Backlog</p>
                <p className="text-3xl font-bold">28</p>
                <p className="text-xs text-rose-500 mt-1">-3 vs last week</p>
              </div>
              <ShieldCheck className="h-8 w-8 text-rose-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily Breakdown</CardTitle>
          <CardDescription>How member interactions translate into service workloads.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  <TableHead className="text-right">Volume</TableHead>
                  <TableHead className="text-right">Service Actions</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {weeklyVolume.map((entry) => {
                  const ratio = Math.round((entry.services / entry.volume) * 100);
                  return (
                    <TableRow key={entry.day}>
                      <TableCell className="font-medium">{entry.day}</TableCell>
                      <TableCell className="text-right">{entry.volume}</TableCell>
                      <TableCell className="text-right">{entry.services}</TableCell>
                      <TableCell>
                        <Badge className={ratio >= 60 ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}>
                          {ratio}% coverage
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Service Metric Health</CardTitle>
          <CardDescription>Keep the balance between growth and member experience.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {serviceMetrics.map((metric, index) => (
            <div key={metric.label}>
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">{metric.label}</h4>
                <div className="text-xs text-muted-foreground">
                  {metric.value}% / Target {metric.target}%
                </div>
              </div>
              <Progress value={metric.value} className="mt-2 h-2" />
              {index < serviceMetrics.length - 1 && <Separator className="my-4" />}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
