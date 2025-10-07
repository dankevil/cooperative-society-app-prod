import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send, Mail, Filter, AlertCircle } from "lucide-react";

const messageTemplates = [
  {
    title: "Payment Reminder",
    content: "Dear member, this is a reminder for your pending monthly dues. Please complete the payment by the due date to avoid penalties.",
    type: "Important",
  },
  {
    title: "Loan Approval",
    content: "Congratulations! Your loan has been approved. Kindly log in to the portal to review the agreement and complete the formalities.",
    type: "Success",
  },
  {
    title: "Statement Availability",
    content: "Monthly statements have been generated. Access the detailed statement from your dashboard under Account Statement.",
    type: "Info",
  },
];

const recentMessages = [
  {
    id: "MSG-001",
    member: "Anil Kumar",
    subject: "Loan EMI Confirmation",
    timestamp: "2025-09-20 10:15 AM",
    status: "Sent",
  },
  {
    id: "MSG-002",
    member: "Sneha Patel",
    subject: "Pending Dues Reminder",
    timestamp: "2025-09-19 05:40 PM",
    status: "Opened",
  },
  {
    id: "MSG-003",
    member: "Arjun Mehta",
    subject: "Updated Interest Rates",
    timestamp: "2025-09-19 11:05 AM",
    status: "Queued",
  },
];

export const MessagesCenter = () => {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Messages Center</h1>
          <p className="text-muted-foreground mt-1">
            Manage announcements, reminders, and one-to-one communications with members.
          </p>
        </div>
        <Button className="gap-2">
          <Send className="h-4 w-4" />
          Compose Message
        </Button>
      </div>

      <Tabs defaultValue="recent">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="recent">Recent Messages</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="compose">Compose</TabsTrigger>
        </TabsList>

        <TabsContent value="recent" className="mt-6">
          <Card>
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Latest Communications</CardTitle>
                <CardDescription>Track delivered announcements and queued messages.</CardDescription>
              </div>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" />
                Filter
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentMessages.map((message, index) => (
                  <div key={message.id}>
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <MessageCircle className="h-4 w-4 text-muted-foreground" />
                          <h3 className="text-base font-semibold text-foreground">{message.subject}</h3>
                          <Badge variant="secondary">{message.status}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">To: {message.member}</p>
                      </div>
                      <span className="text-sm text-muted-foreground">{message.timestamp}</span>
                    </div>
                    {index < recentMessages.length - 1 && <Separator className="my-4" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Saved Templates</CardTitle>
              <CardDescription>Ready-to-send messages for common scenarios.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {messageTemplates.map((template) => (
                  <div key={template.title} className="rounded-xl border bg-muted/30 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <h3 className="text-base font-semibold text-foreground">{template.title}</h3>
                      </div>
                      <Badge>{template.type}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">{template.content}</p>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm" className="gap-1">
                        <Send className="h-4 w-4" /> Use Template
                      </Button>
                      <Button variant="outline" size="sm">Edit</Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compose" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Compose New Message</CardTitle>
              <CardDescription>Send targeted updates to members.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Subject</label>
                <Input placeholder="Enter subject" className="mt-2" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Message</label>
                <Textarea placeholder="Write your message..." rows={5} className="mt-2" />
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertCircle className="h-4 w-4" />
                Keep messages concise and actionable for better engagement.
              </div>
              <Button className="gap-2">
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
