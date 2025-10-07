import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { BellRing, Check, Clock, AlertTriangle } from "lucide-react";

interface NotificationsCenterProps {
  audience?: "admin" | "member";
}

const notifications = {
  admin: [
    {
      id: "NOTIF-001",
      title: "New loan application pending",
      description: "2 loan applications require approval.",
      timestamp: "10 minutes ago",
      type: "warning",
    },
    {
      id: "NOTIF-002",
      title: "Monthly statement generation complete",
      description: "Statements are ready for download.",
      timestamp: "1 hour ago",
      type: "info",
    },
    {
      id: "NOTIF-003",
      title: "Payment batch verified",
      description: "₹1.2L credited from member payments.",
      timestamp: "Yesterday",
      type: "success",
    },
  ],
  member: [
    {
      id: "NOTIF-101",
      title: "Payment reminder",
      description: "Your monthly due is payable by 30 September.",
      timestamp: "1 hour ago",
      type: "warning",
    },
    {
      id: "NOTIF-102",
      title: "Document verified",
      description: "Your KYC documents were approved.",
      timestamp: "Yesterday",
      type: "success",
    },
    {
      id: "NOTIF-103",
      title: "Community update",
      description: "Society AGM scheduled for 15 October.",
      timestamp: "2 days ago",
      type: "info",
    },
  ],
};

const typeBadge = (type: string) => {
  switch (type) {
    case "success":
      return <Badge className="bg-emerald-500/10 text-emerald-600">Success</Badge>;
    case "warning":
      return <Badge className="bg-amber-500/10 text-amber-600">Attention</Badge>;
    case "error":
      return <Badge className="bg-rose-500/10 text-rose-600">Critical</Badge>;
    default:
      return <Badge variant="secondary">Info</Badge>;
  }
};

export const NotificationsCenter = ({ audience = "admin" }: NotificationsCenterProps) => {
  const data = useMemo(() => notifications[audience], [audience]);

  const handleMarkAllRead = () => {
    // Mark all notifications as read
    console.log('Marking all notifications as read');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
          <p className="text-muted-foreground mt-1">
            Stay on top of updates, reminders, and actions that require your attention.
          </p>
        </div>
        <Button className="gap-2" onClick={handleMarkAllRead}>
          <Check className="h-4 w-4" />
          Mark all read
        </Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="warning">Alerts</TabsTrigger>
          <TabsTrigger value="success">Success</TabsTrigger>
        </TabsList>

        {(["all", "warning", "success"] as const).map((tabKey) => (
          <TabsContent key={tabKey} value={tabKey} className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>{tabKey === "all" ? "All Notifications" : tabKey === "warning" ? "Alerts" : "Success"}</CardTitle>
                <CardDescription>
                  {tabKey === "all"
                    ? "Full timeline of updates"
                    : tabKey === "warning"
                    ? "Items that need follow-up"
                    : "Completed actions and approvals"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[420px] pr-4">
                  <div className="space-y-4">
                    {data
                      .filter((item) => tabKey === "all" || item.type === tabKey)
                      .map((item, index) => (
                        <div key={item.id}>
                          <div className="flex items-start gap-3">
                            <div className="mt-1 text-muted-foreground">
                              {item.type === "warning" ? (
                                <AlertTriangle className="h-5 w-5 text-amber-500" />
                              ) : item.type === "success" ? (
                                <Check className="h-5 w-5 text-emerald-500" />
                              ) : (
                                <BellRing className="h-5 w-5" />
                              )}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                                {typeBadge(item.type)}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                {item.timestamp}
                              </div>
                            </div>
                          </div>
                          {index < data.length - 1 && <Separator className="my-4" />}
                        </div>
                      ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};
