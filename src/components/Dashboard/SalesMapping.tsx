import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Compass, MapPin, Globe } from "lucide-react";

const regionStats = [
  {
    region: "West Zone",
    growth: "+12.5%",
    sales: 345000,
    status: "leading",
    color: "bg-blue-500/10 text-blue-600",
  },
  {
    region: "North Zone",
    growth: "+8.2%",
    sales: 289000,
    status: "expanding",
    color: "bg-emerald-500/10 text-emerald-600",
  },
  {
    region: "South Zone",
    growth: "+5.9%",
    sales: 240500,
    status: "stable",
    color: "bg-amber-500/10 text-amber-600",
  },
  {
    region: "East Zone",
    growth: "+3.4%",
    sales: 185600,
    status: "emerging",
    color: "bg-purple-500/10 text-purple-600",
  },
];

const countryHighlights = [
  { country: "India", highlight: "Mumbai & Pune showing record deposits" },
  { country: "UAE", highlight: "NRIs contributing 22% of remittances" },
  { country: "Singapore", highlight: "Rapid growth in cooperative members" },
];

export const SalesMapping = () => {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Sales Mapping</h1>
          <p className="text-muted-foreground mt-1">
            Visualize geographic performance across regions and global partners.
          </p>
        </div>
        <Button className="gap-2">
          <Compass className="h-4 w-4" />
          Update Territories
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Regional Performance</CardTitle>
            <CardDescription>Cooperative business impact across India.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {regionStats.map((region, index) => (
              <div key={region.region}>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold text-foreground">{region.region}</h3>
                      <Badge className={region.color}>{region.status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">Growth {region.growth}</p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Revenue: ₹{region.sales.toLocaleString()}
                  </div>
                </div>
                <div className="mt-4 h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/80"
                    style={{ width: `${Math.min(100, Math.round(region.sales / 4000))}%` }}
                  />
                </div>
                {index < regionStats.length - 1 && <Separator className="my-5" />}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>International Highlights</CardTitle>
            <CardDescription>Areas outside India contributing to growth.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {countryHighlights.map((entry) => (
              <div key={entry.country} className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-blue-500" />
                  <h4 className="text-base font-semibold text-foreground">{entry.country}</h4>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{entry.highlight}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
