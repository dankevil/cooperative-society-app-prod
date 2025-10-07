import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Mail, MessageSquare, Smartphone, Send, CheckCircle } from "lucide-react";

interface InvoiceData {
  id: string;
  customerName: string;
  accountNumber: string;
  invoiceNumber: string;
  totalAmount: number;
  invoiceFor: string;
}

interface SendInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: InvoiceData[];
}

export const SendInvoiceModal = ({ isOpen, onClose, invoices }: SendInvoiceModalProps) => {
  const [sendViaEmail, setSendViaEmail] = useState(true);
  const [sendViaSms, setSendViaSms] = useState(false);
  const [sendViaWhatsapp, setSendViaWhatsapp] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSendInvoices = async () => {
    if (!sendViaEmail && !sendViaSms && !sendViaWhatsapp) {
      toast({
        title: "No Method Selected",
        description: "Please select at least one sending method",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/v1/invoices/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          invoice_ids: invoices.map(inv => inv.id),
          methods: {
            email: sendViaEmail,
            sms: sendViaSms,
            whatsapp: sendViaWhatsapp
          }
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const methods = [];
        if (sendViaEmail) methods.push('Email');
        if (sendViaSms) methods.push('SMS');
        if (sendViaWhatsapp) methods.push('WhatsApp');

        toast({
          title: "Invoices Sent Successfully",
          description: `${invoices.length} invoices have been queued for sending via ${methods.join(', ')}`,
        });

        onClose();
      } else {
        throw new Error(data.error || 'Failed to send invoices');
      }
    } catch (error: any) {
      console.error("Error sending invoices:", error);
      toast({
        title: "Sending Failed",
        description: error.message || "Failed to send invoices. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Generated Invoices
          </DialogTitle>
          <DialogDescription>
            Select the method(s) to notify customers. This will queue the invoices for delivery.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Invoice Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Invoices to Send</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {invoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div>
                    <p className="font-medium">{invoice.customerName}</p>
                    <p className="text-sm text-muted-foreground">
                      {invoice.accountNumber} • {invoice.invoiceNumber}
                    </p>
                  </div>
                  <Badge variant="outline">
                    ₹{invoice.totalAmount.toLocaleString('en-IN')}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Sending Methods */}
          <div className="space-y-4">
            <h4 className="font-medium">Select Sending Methods</h4>

            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="sendViaEmail"
                  checked={sendViaEmail}
                  onCheckedChange={(checked) => setSendViaEmail(checked === true)}
                />
                <label htmlFor="sendViaEmail" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <Mail className="h-4 w-4 text-blue-500" />
                  Send via Email
                </label>
              </div>

              <div className="flex items-center space-x-3">
                <Checkbox
                  id="sendViaSms"
                  checked={sendViaSms}
                  onCheckedChange={(checked) => setSendViaSms(checked === true)}
                />
                <label htmlFor="sendViaSms" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <Smartphone className="h-4 w-4 text-green-500" />
                  Send via SMS
                </label>
              </div>

              <div className="flex items-center space-x-3">
                <Checkbox
                  id="sendViaWhatsapp"
                  checked={sendViaWhatsapp}
                  onCheckedChange={(checked) => setSendViaWhatsapp(checked === true)}
                />
                <label htmlFor="sendViaWhatsapp" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <MessageSquare className="h-4 w-4 text-emerald-500" />
                  Send via WhatsApp
                </label>
              </div>
            </div>
          </div>

          {/* Information */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-blue-500 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900 mb-1">Sending Information</p>
                <p className="text-sm text-blue-700">
                  Invoices will be sent to customers' registered contact details. Email delivery may take a few minutes,
                  while SMS and WhatsApp are typically instant.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSendInvoices}
              disabled={loading}
              className="gap-2"
            >
              {loading ? (
                <>Sending...</>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Queue for Sending
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

