import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Gift, TrendingUp, TrendingDown } from "lucide-react";

const topProducts = [
  {
    id: 1,
    name: "Home Decor Range",
    popularity: 68,
    sales: 24500,
    trend: "up",
  },
  {
    id: 2,
    name: "Disney Princess Pink Bag 18",
    popularity: 42,
    sales: 18350,
    trend: "down",
  },
  {
    id: 3,
    name: "Bathroom Essentials",
    popularity: 31,
    sales: 15990,
    trend: "up",
  },
  {
    id: 4,
    name: "Apple Smartwatches",
    popularity: 54,
    sales: 22110,
    trend: "up",
  },
];

const categories = [
  { label: "Lifestyle", share: 32 },
  { label: "Kids", share: 24 },
  { label: "Home & Living", share: 18 },
  { label: "Electronics", share: 16 },
  { label: "Others", share: 10 },
];

export const TopProducts = () => {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Top Products</h1>
          <p className="text-muted-foreground mt-1">
            Analyze best performing products, popularity trends, and revenue contributions.
          </p>
        </div>
        <Button className="gap-2">
          <Gift className="h-4 w-4" />
          Manage Catalog
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Product Performance</CardTitle>
            <CardDescription>Popularity and sales contribution for the current quarter.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {topProducts.map((product, index) => (
              <div key={product.id}>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                      <h3 className="text-lg font-semibold text-foreground">{product.name}</h3>
                      <Badge variant={product.trend === "up" ? "default" : "secondary"} className="gap-1">
                        {product.trend === "up" ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {product.trend === "up" ? "Rising" : "Slip"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Sales contribution: ₹{product.sales.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-foreground">{product.popularity}% popularity</span>
                </div>
                <Progress value={product.popularity} className="mt-3 h-2" />
                {index < topProducts.length - 1 && <Separator className="my-4" />}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Mix</CardTitle>
            <CardDescription>Revenue share by product category.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {categories.map((category) => (
              <div key={category.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{category.label}</span>
                  <span className="text-muted-foreground">{category.share}%</span>
                </div>
                <Progress value={category.share} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
