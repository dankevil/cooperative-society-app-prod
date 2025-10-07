import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Smile, Meh, Frown, MessageSquare, Star, RefreshCw } from "lucide-react";

const satisfactionScores = {
  current: 94,
  lastMonth: 90,
  responseTime: "2h 15m",
  nps: 72,
};

const feedbackChannels = [
  { channel: "In-App Surveys", positive: 78, neutral: 15, negative: 7 },
  { channel: "Helpdesk", positive: 65, neutral: 22, negative: 13 },
  { channel: "WhatsApp", positive: 82, neutral: 12, negative: 6 },
];

const recentFeedback = [
  {
    member: "Anshul Mehta",
    rating: "Excellent support! Payment issue resolved within minutes.",
    score: 5,
    time: "2 hours ago",
  },
  {
    member: "Ritika Shah",
    rating: "Loan statement clarity improved, thankful for the update.",
    score: 4,
    time: "Yesterday",
  },
  {
    member: "Vijay Kumar",
    rating: "Waiting for cheque confirmation, please speed up.",
    score: 2,
    time: "2 days ago",
  },
];

const scoreToBadge = (score: number) => {
  if (score >= 4) {
    return <Badge className="bg-emerald-500/10 text-emerald-600">Positive</Badge>;
  }
  if (score === 3) {
    return <Badge variant="secondary">Neutral</Badge>;
  }
  return <Badge className="bg-rose-500/10 text-rose-600">Needs Attention</Badge>;
};

export const CustomerSatisfaction = () => {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Customer Satisfaction</h1>
          <p className="text-muted-foreground mt-1">
            Monitor member sentiment, track support responsiveness, and act on feedback trends.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh Scores
          </Button>
          <Button className="gap-2">
            <MessageSquare className="h-4 w-4" />
            Launch Survey
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Satisfaction Score</p>
                <p className="text-3xl font-bold">{satisfactionScores.current}%</p>
                <p className="text-xs text-emerald-600 mt-1">+4% vs last month</p>
              </div>
              <Smile className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border-blue-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Net Promoter Score</p>
                <p className="text-3xl font-bold">{satisfactionScores.nps}</p>
                <p className="text-xs text-blue-600 mt-1">+6 vs last month</p>
              </div>
              <Star className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg. Response Time</p>
                <p className="text-3xl font-bold">{satisfactionScores.responseTime}</p>
                <p className="text-xs text-amber-600 mt-1">Target: under 3 hours</p>
              </div>
              <Meh className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-rose-500/10 to-red-500/10 border-rose-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Escalations</p>
                <p className="text-3xl font-bold">3</p>
                <p className="text-xs text-rose-600 mt-1">-1 vs last month</p>
              </div>
              <Frown className="h-8 w-8 text-rose-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Channel Performance</CardTitle>
          <CardDescription>Understand how each support channel is performing in terms of sentiment.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="surveys">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="surveys">In-App Surveys</TabsTrigger>
              <TabsTrigger value="helpdesk">Helpdesk</TabsTrigger>
              <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
            </TabsList>

            {feedbackChannels.map((channel) => (
              <TabsContent key={channel.channel} value={channel.channel.split(" ")[0].toLowerCase()} className="mt-6">
                <div className="grid gap-4">
                  <div>
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Positive Feedback</span>
                      <span>{channel.positive}%</span>
                    </div>
                    <Progress value={channel.positive} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Neutral Feedback</span>
                      <span>{channel.neutral}%</span>
                    </div>
                    <Progress value={channel.neutral} className="h-2 bg-amber-100" indicatorClassName="bg-amber-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Negative Feedback</span>
                      <span>{channel.negative}%</span>
                    </div>
                    <Progress value={channel.negative} className="h-2 bg-rose-100" indicatorClassName="bg-rose-400" />
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Feedback</CardTitle>
          <CardDescription>Highlights from member comments in the past few days.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {recentFeedback.map((feedback, index) => (
            <div key={feedback.member}>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-foreground">{feedback.member}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{feedback.rating}</p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {scoreToBadge(feedback.score)}
                  <span className="text-muted-foreground">{feedback.time}</span>
                </div>
              </div>
              {index < recentFeedback.length - 1 && <Separator className="my-4" />}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
