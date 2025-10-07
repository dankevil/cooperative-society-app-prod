import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Phone, Mail, MessageCircle, LifeBuoy, CheckCircle } from "lucide-react";

interface SupportCenterProps {
  audience?: "admin" | "member";
}

const faqs = {
  admin: [
    {
      question: "How do I bulk approve loan applications?",
      answer:
        "Navigate to Loan Approvals, select the applications, and choose Bulk Approve. Ensure KYC and financial checks are completed before approval.",
    },
    {
      question: "Where can I download monthly financial reports?",
      answer:
        "Visit the Reports section to export financial statements, ledger summaries, and audit-ready documentation.",
    },
  ],
  member: [
    {
      question: "How can I view my loan statement?",
      answer:
        "Open My Loans from the sidebar, select the active loan, and click on View Statement to download the latest schedule.",
    },
    {
      question: "Where do I submit payment proofs?",
      answer:
        "Go to Make Payment and upload your payment receipt under the Proof of Payment section. The admin team will verify it.",
    },
  ],
};

export const SupportCenter = ({ audience = "admin" }: SupportCenterProps) => {
  const handleContactSupport = () => {
    // Open support contact modal or redirect to support page
    window.location.href = 'mailto:support@cooperative.com';
  };

  const handleSubmitTicket = () => {
    // Open ticket submission form or redirect to ticket system
    window.open('https://support.cooperative.com/tickets', '_blank');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Support Center</h1>
          <p className="text-muted-foreground mt-1">
            Get assistance, raise tickets, and explore knowledge base articles tailored for {audience === "admin" ? "admin" : "member"} needs.
          </p>
        </div>
        <Button className="gap-2" onClick={handleContactSupport}>
          <LifeBuoy className="h-4 w-4" />
          Contact Support
        </Button>
      </div>

      <Tabs defaultValue="help">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="help">Help Desk</TabsTrigger>
          <TabsTrigger value="faq">FAQs</TabsTrigger>
          <TabsTrigger value="ticket">Raise Ticket</TabsTrigger>
        </TabsList>

        <TabsContent value="help" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Support Channels</CardTitle>
              <CardDescription>Reach our support team through the channel that suits you best.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-blue-500" />
                  <h3 className="font-semibold">Phone</h3>
                </div>
                <p className="text-sm text-muted-foreground mt-2">+91 98765 55221</p>
                <p className="text-xs text-muted-foreground">Mon-Sat • 9:00 AM - 6:00 PM IST</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-emerald-500" />
                  <h3 className="font-semibold">Email</h3>
                </div>
                <p className="text-sm text-muted-foreground mt-2">support@jayjalarambapa.org</p>
                <p className="text-xs text-muted-foreground">We respond within 12 hours.</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-5 w-5 text-purple-500" />
                  <h3 className="font-semibold">WhatsApp</h3>
                </div>
                <p className="text-sm text-muted-foreground mt-2">+91 90000 22334</p>
                <p className="text-xs text-muted-foreground">Quick updates and receipts.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="faq" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Frequently Asked Questions</CardTitle>
              <CardDescription>Answers curated for {audience === "admin" ? "admin workflows" : "member journeys"}.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {faqs[audience].map((faq, index) => (
                <div key={faq.question}>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{faq.question}</h3>
                      <p className="text-sm text-muted-foreground mt-2">{faq.answer}</p>
                    </div>
                  </div>
                  {index < faqs[audience].length - 1 && <Separator className="my-5" />}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ticket" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Raise a Support Ticket</CardTitle>
              <CardDescription>Share your query and our support team will respond shortly.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Subject</label>
                <Input placeholder="Describe your issue" className="mt-2" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Details</label>
                <Textarea placeholder="Provide additional context" rows={5} className="mt-2" />
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline" className="border-primary text-primary">Support SLA</Badge>
                Response within 6 working hours.
              </div>
              <Button className="gap-2" onClick={handleSubmitTicket}>
                <LifeBuoy className="h-4 w-4" />
                Submit Ticket
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
