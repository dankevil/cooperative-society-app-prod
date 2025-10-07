import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Sparkles,
  Zap,
  TrendingUp,
  Users,
  DollarSign,
  Target,
  Settings,
  Play,
  Pause,
  RotateCcw,
  Save,
  Eye,
  EyeOff
} from "lucide-react";

interface BetaFeature {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'testing' | 'planned';
  progress: number;
  users: number;
  impact: 'high' | 'medium' | 'low';
}

const betaFeatures: BetaFeature[] = [
  {
    id: 'ai-insights',
    name: 'AI-Powered Insights',
    description: 'Machine learning algorithms to predict member behavior and optimize loan approvals',
    status: 'testing',
    progress: 75,
    users: 45,
    impact: 'high'
  },
  {
    id: 'smart-notifications',
    name: 'Smart Notifications',
    description: 'Intelligent notification system that learns user preferences',
    status: 'active',
    progress: 90,
    users: 120,
    impact: 'medium'
  },
  {
    id: 'automated-underwriting',
    name: 'Automated Underwriting',
    description: 'AI-assisted loan approval process with risk assessment',
    status: 'planned',
    progress: 30,
    users: 0,
    impact: 'high'
  },
  {
    id: 'predictive-analytics',
    name: 'Predictive Analytics',
    description: 'Forecast future cash flows and member needs using historical data',
    status: 'testing',
    progress: 60,
    users: 25,
    impact: 'high'
  }
];

export const BetaLabs = () => {
  const [features, setFeatures] = useState(betaFeatures);
  const [selectedFeature, setSelectedFeature] = useState<BetaFeature | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const { toast } = useToast();

  const handleToggleFeature = (featureId: string, enabled: boolean) => {
    setFeatures(prev => prev.map(feature =>
      feature.id === featureId
        ? { ...feature, status: enabled ? 'active' : 'testing' }
        : feature
    ));

    toast({
      title: enabled ? "Feature Enabled" : "Feature Disabled",
      description: `Beta feature has been ${enabled ? 'activated' : 'deactivated'} for testing`,
    });
  };

  const handleFeaturePreview = (feature: BetaFeature) => {
    setSelectedFeature(feature);
    setShowPreview(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-500/10 text-emerald-600';
      case 'testing': return 'bg-amber-500/10 text-amber-600';
      default: return 'bg-slate-500/10 text-slate-600';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'bg-red-500/10 text-red-600';
      case 'medium': return 'bg-yellow-500/10 text-yellow-600';
      default: return 'bg-green-500/10 text-green-600';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-primary" />
            Beta Labs
          </h1>
          <p className="text-muted-foreground mt-1">
            Experimental features and cutting-edge capabilities under development
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button variant="outline" className="gap-2">
            <Settings className="h-4 w-4" />
            Lab Settings
          </Button>
          <Button className="gap-2">
            <Zap className="h-4 w-4" />
            Request Feature
          </Button>
        </div>
      </div>

      {/* Feature Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Features</p>
                <p className="text-2xl font-bold">{features.filter(f => f.status === 'active').length}</p>
              </div>
              <Zap className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Testing</p>
                <p className="text-2xl font-bold">{features.filter(f => f.status === 'testing').length}</p>
              </div>
              <Target className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border-blue-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold">{features.reduce((sum, f) => sum + f.users, 0)}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Progress</p>
                <p className="text-2xl font-bold">
                  {Math.round(features.reduce((sum, f) => sum + f.progress, 0) / features.length)}%
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="features" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
        </TabsList>

        <TabsContent value="features" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Beta Features Pipeline</CardTitle>
              <CardDescription>Track development progress and manage feature rollouts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {features.map((feature) => (
                <div key={feature.id} className="border rounded-lg p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{feature.name}</h3>
                        <Badge className={getStatusColor(feature.status)}>
                          {feature.status}
                        </Badge>
                        <Badge className={getImpactColor(feature.impact)}>
                          {feature.impact} impact
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{feature.description}</p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>Progress: {feature.progress}%</span>
                        <span>Users: {feature.users}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleFeaturePreview(feature)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Preview
                      </Button>
                      {feature.status !== 'planned' && (
                        <Switch
                          checked={feature.status === 'active'}
                          onCheckedChange={(checked) => handleToggleFeature(feature.id, checked)}
                        />
                      )}
                    </div>
                  </div>
                  <Progress value={feature.progress} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Feature Usage Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {features.filter(f => f.status !== 'planned').map((feature) => (
                    <div key={feature.id} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{feature.name}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${(feature.users / 150) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-8">{feature.users}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Success Rate</span>
                    <span className="font-semibold">94.2%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Avg Response Time</span>
                    <span className="font-semibold">1.2s</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Error Rate</span>
                    <span className="font-semibold">0.8%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">User Satisfaction</span>
                    <span className="font-semibold">4.6/5</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Beta Tester Feedback</CardTitle>
              <CardDescription>Collect insights from users testing new features</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="feedback">Share your experience</Label>
                  <Textarea
                    id="feedback"
                    placeholder="Tell us about your experience with beta features..."
                    className="mt-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Feature Rating</Label>
                    <Select>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Rate the feature" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">⭐⭐⭐⭐⭐ Excellent</SelectItem>
                        <SelectItem value="4">⭐⭐⭐⭐ Good</SelectItem>
                        <SelectItem value="3">⭐⭐⭐ Average</SelectItem>
                        <SelectItem value="2">⭐⭐ Poor</SelectItem>
                        <SelectItem value="1">⭐ Terrible</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Would Recommend</Label>
                    <Select>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Would you recommend?" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes, definitely</SelectItem>
                        <SelectItem value="maybe">Maybe</SelectItem>
                        <SelectItem value="no">Not yet</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button className="gap-2">
                  <Save className="h-4 w-4" />
                  Submit Feedback
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Feature Preview Modal */}
      {showPreview && selectedFeature && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                {selectedFeature.name} - Preview
              </CardTitle>
              <CardDescription>{selectedFeature.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/30 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  This is a preview of the {selectedFeature.name} feature.
                  {selectedFeature.status === 'active' && ' It is currently active and available to users.'}
                  {selectedFeature.status === 'testing' && ' It is currently in testing phase.'}
                  {selectedFeature.status === 'planned' && ' It is planned for future development.'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setShowPreview(false)}>
                  Close Preview
                </Button>
                {selectedFeature.status === 'testing' && (
                  <Button variant="outline">
                    Join Beta Test
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};