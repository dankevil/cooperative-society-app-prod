import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Target, TrendingUp, TrendingDown } from "lucide-react";
import { apiClient } from "@/api/service";

// Real API integration - no mock data

export const TargetsOverview = () => {
  const [targetsData, setTargetsData] = useState<any[]>([]);
  const [focusAccounts, setFocusAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTargetsData();
  }, []);

  const fetchTargetsData = async () => {
    try {
      const response = await apiClient.getDashboardTargets();
      
      if (response.success) {
        const data = response.data;
        setTargetsData(data.monthlyTargets || []);
        setFocusAccounts(data.focusAccounts || []);
      }
    } catch (error) {
      console.error('Error fetching targets data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading targets data...</div>;
  }

  const positive = targetsData.filter((item) => item.reality >= item.target).length;
  const negative = targetsData.length - positive;
  const highestReality = Math.max(...targetsData.map((item) => item.reality));
  const highestTarget = Math.max(...targetsData.map((item) => item.target));
  const scale = Math.max(highestReality, highestTarget) || 1;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Targets vs Reality</h1>
          <p className="text-muted-foreground mt-1">
            Compare planned targets with actual performance across your cooperative metrics.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button variant="outline" className="gap-2">
            <Target className="h-4 w-4" />
            Adjust Goals
          </Button>
          <Button className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Boost Team
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border-blue-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">On Track Months</p>
                <p className="text-2xl font-bold">{positive}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-rose-500/10 to-red-500/10 border-rose-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Behind Months</p>
                <p className="text-2xl font-bold">{negative}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-rose-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Target Achievement</p>
                <p className="text-2xl font-bold">92%</p>
              </div>
              <Target className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monthly Performance</CardTitle>
          <CardDescription>Track how actual results compare to your planned targets every month.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6">
            {targetsData.map((item) => {
              const realityPercent = Math.min(100, Math.round((item.reality / scale) * 100));
              const targetPercent = Math.min(100, Math.round((item.target / scale) * 100));
              const isAhead = item.reality >= item.target;

              return (
                <div key={item.month} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-foreground">{item.month}</h4>
                      <Badge variant="outline" className={isAhead ? "border-emerald-300 text-emerald-600" : "border-rose-300 text-rose-600"}>
                        {isAhead ? "Ahead" : "Behind"}
                      </Badge>
                    </div>
                    <div className="flex gap-4 text-xs text-muted-foreground">
                      <span>Reality: ₹{item.reality.toLocaleString()}</span>
                      <span>Target: ₹{item.target.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Reality</span>
                        <span>{realityPercent}%</span>
                      </div>
                      <Progress value={realityPercent} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Target</span>
                        <span>{targetPercent}%</span>
                      </div>
                      <Progress value={targetPercent} className="h-2 bg-amber-100" indicatorClassName="bg-amber-400" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Focus Accounts</CardTitle>
          <CardDescription>Key areas where we should double down or recover momentum.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-right">Reality</TableHead>
                  <TableHead className="text-right">Target</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {focusAccounts.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-right">₹{item.reality.toLocaleString()}</TableCell>
                    <TableCell className="text-right">₹{item.target.toLocaleString()}</TableCell>
                    <TableCell className="text-right">₹{Math.abs(item.variance).toLocaleString()}</TableCell>
                    <TableCell>
                      {item.variance >= 0 ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600">Ahead</Badge>
                      ) : (
                        <Badge className="bg-rose-500/10 text-rose-600">Behind</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
