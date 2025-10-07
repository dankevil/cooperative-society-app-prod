import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/api/service";
import {
  FileText,
  Plus,
  Search,
  Download,
  Send,
  Eye,
  Calendar,
  User,
  DollarSign,
  PrinterIcon
} from "lucide-react";
import { SendInvoiceModal } from "./SendInvoiceModal";

interface Invoice {
  id: string;
  invoiceNumber: string;
  memberId: string;
  memberName: string;
  invoiceDate: string;
  dueDate: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  items: Array<{
    description: string;
    amount: number;
  }>;
}

export const InvoiceGeneration = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isNewInvoiceDialogOpen, setIsNewInvoiceDialogOpen] = useState(false);
  const [sendInvoiceModalOpen, setSendInvoiceModalOpen] = useState(false);
  const [selectedInvoices, setSelectedInvoices] = useState<Invoice[]>([]);
  const { toast } = useToast();

  // Load real invoice data from API
  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      // setLoading(true);
      const response = await apiClient.getInvoices();
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format
        const transformedInvoices = dataArray.map((invoice: any) => ({
          id: invoice.id || invoice._id,
          invoiceNumber: invoice.invoice_number || invoice.invoiceNumber,
          memberId: invoice.member_id || invoice.memberId,
          memberName: invoice.customer_name || invoice.memberName,
          invoiceDate: invoice.invoice_date || invoice.invoiceDate || new Date().toISOString(),
          dueDate: invoice.due_date || invoice.dueDate || new Date().toISOString(),
          amount: invoice.amount || 0,
          status: invoice.status || 'draft',
          items: invoice.items || []
        }));
        setInvoices(transformedInvoices);
      } else {
        setInvoices([]);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      setInvoices([]);
      toast({
        title: "Error",
        description: "Failed to load invoices",
        variant: "destructive",
      });
    } finally {
      // setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: "secondary",
      sent: "default",
      paid: "outline",
      overdue: "destructive"
    };
    const colors = {
      draft: "text-gray-600",
      sent: "text-blue-600",
      paid: "text-green-600",
      overdue: "text-red-600"
    };
    return (
      <Badge variant={variants[status as keyof typeof variants] as any} className={colors[status as keyof typeof colors]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const handleGenerateBulkInvoices = async () => {
    try {
      // Get all active members
      const membersResponse = await apiClient.getMembers({ status: 'Active' });
      
      if (!membersResponse.success || !membersResponse.data) {
        throw new Error('Failed to fetch members');
      }

      const members = Array.isArray(membersResponse.data) ? membersResponse.data : membersResponse.data.data || [];
      
      if (members.length === 0) {
        toast({
          title: "No Members Found",
          description: "No active members to generate invoices for",
          variant: "destructive",
        });
        return;
      }

      const today = new Date();
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);

      // Generate invoices for all members
      const invoicePromises = members.map((member: any) => {
        const amount = member.monthly_installment || member.monthlyInstallment || 1000;
        return apiClient.createInvoice({
          member_id: member.id || member._id,
          invoice_date: today.toISOString(),
          due_date: dueDate.toISOString(),
          amount: amount,
          status: 'draft',
          items: [
            {
              description: 'Monthly RD Installment',
              amount: amount
            }
          ]
        });
      });

      const results = await Promise.allSettled(invoicePromises);
      const successCount = results.filter(r => r.status === 'fulfilled').length;

      toast({
        title: "Bulk Generation Complete",
        description: `Generated ${successCount} invoices for active members`,
      });

      // Refresh invoices list
      await fetchInvoices();
    } catch (error: any) {
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate bulk invoices",
        variant: "destructive",
      });
    }
  };


  const totalSent = invoices.filter(inv => inv.status === 'sent').length;
  const totalPaid = invoices.filter(inv => inv.status === 'paid').length;
  const totalOverdue = invoices.filter(inv => inv.status === 'overdue').length;
  const totalAmount = invoices.reduce((sum, inv) => sum + inv.amount, 0);

  const filteredInvoices = invoices.filter(invoice =>
    (invoice.memberName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (invoice.invoiceNumber || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSendInvoices = () => {
    const unsentInvoices = filteredInvoices.filter(inv => inv.status === 'draft' || inv.status === 'sent');
    if (unsentInvoices.length === 0) {
      toast({
        title: "No Invoices to Send",
        description: "All invoices are already sent or there are no draft invoices",
        variant: "destructive",
      });
      return;
    }
    setSelectedInvoices(unsentInvoices);
    setSendInvoiceModalOpen(true);
  };

  const handleSendSuccess = () => {
    // Update invoice statuses to 'sent'
    setInvoices(prev => prev.map(inv =>
      selectedInvoices.some(selected => selected.id === inv.id)
        ? { ...inv, status: 'sent' as const }
        : inv
    ));
    setSelectedInvoices([]);
  };

  const handleViewInvoice = async (invoiceId: string) => {
    try {
      const response = await apiClient.getInvoice(invoiceId);
      if (response.success && response.data) {
        // Create a simple view of the invoice
        const invoice = response.data;
        const viewWindow = window.open('', '_blank');
        if (viewWindow) {
          viewWindow.document.write(`
            <html>
              <head>
                <title>Invoice ${invoice.invoice_number}</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 20px; }
                  .header { border-bottom: 2px solid #333; padding-bottom: 10px; }
                  .details { margin: 20px 0; }
                  .items { width: 100%; border-collapse: collapse; margin: 20px 0; }
                  .items th, .items td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                  .items th { background-color: #f2f2f2; }
                  .total { text-align: right; font-size: 18px; font-weight: bold; }
                </style>
              </head>
              <body>
                <div class="header">
                  <h1>INVOICE</h1>
                  <p>Invoice Number: ${invoice.invoice_number}</p>
                  <p>Date: ${new Date(invoice.invoice_date).toLocaleDateString()}</p>
                  <p>Due Date: ${new Date(invoice.due_date).toLocaleDateString()}</p>
                </div>
                <div class="details">
                  <p><strong>Customer:</strong> ${invoice.customer_name || 'N/A'}</p>
                  <p><strong>Account:</strong> ${invoice.account_number || 'N/A'}</p>
                </div>
                <table class="items">
                  <thead>
                    <tr><th>Description</th><th>Amount</th></tr>
                  </thead>
                  <tbody>
                    ${(invoice.items || []).map((item: any) => 
                      `<tr><td>${item.description}</td><td>₹${item.amount}</td></tr>`
                    ).join('')}
                  </tbody>
                </table>
                <p class="total">Total: ₹${invoice.amount}</p>
              </body>
            </html>
          `);
          viewWindow.document.close();
        }
      }
    } catch (error: any) {
      toast({
        title: "View Failed",
        description: error.message || "Failed to view invoice",
        variant: "destructive",
      });
    }
  };

  const handleDownloadInvoice = async (invoiceId: string) => {
    try {
      const response = await apiClient.getInvoice(invoiceId);
      if (response.success && response.data) {
        const invoice = response.data;
        
        // Create CSV content
        const csvContent = [
          ['Invoice Number', invoice.invoice_number],
          ['Customer', invoice.customer_name || 'N/A'],
          ['Account', invoice.account_number || 'N/A'],
          ['Date', new Date(invoice.invoice_date).toLocaleDateString()],
          ['Due Date', new Date(invoice.due_date).toLocaleDateString()],
          [''],
          ['Description', 'Amount'],
          ...(invoice.items || []).map((item: any) => [item.description, item.amount]),
          [''],
          ['Total', invoice.amount]
        ].map(row => row.join(',')).join('\n');

        // Create and download file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `invoice-${invoice.invoice_number}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast({
          title: "Download Complete",
          description: `Invoice ${invoice.invoice_number} downloaded`,
        });
      }
    } catch (error: any) {
      toast({
        title: "Download Failed",
        description: error.message || "Failed to download invoice",
        variant: "destructive",
      });
    }
  };

  const handlePrintInvoice = async (invoiceId: string) => {
    try {
      const response = await apiClient.getInvoice(invoiceId);
      if (response.success && response.data) {
        const invoice = response.data;
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>Print Invoice ${invoice.invoice_number}</title>
                <style>
                  @media print {
                    body { margin: 0; }
                    .no-print { display: none; }
                  }
                  body { font-family: Arial, sans-serif; padding: 20px; }
                  .header { border-bottom: 2px solid #333; padding-bottom: 10px; }
                  .details { margin: 20px 0; }
                  .items { width: 100%; border-collapse: collapse; margin: 20px 0; }
                  .items th, .items td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                  .items th { background-color: #f2f2f2; }
                  .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
                </style>
              </head>
              <body>
                <div class="header">
                  <h1>INVOICE</h1>
                  <p>Invoice Number: ${invoice.invoice_number}</p>
                  <p>Date: ${new Date(invoice.invoice_date).toLocaleDateString()}</p>
                  <p>Due Date: ${new Date(invoice.due_date).toLocaleDateString()}</p>
                </div>
                <div class="details">
                  <p><strong>Customer:</strong> ${invoice.customer_name || 'N/A'}</p>
                  <p><strong>Account:</strong> ${invoice.account_number || 'N/A'}</p>
                </div>
                <table class="items">
                  <thead>
                    <tr><th>Description</th><th>Amount</th></tr>
                  </thead>
                  <tbody>
                    ${(invoice.items || []).map((item: any) => 
                      `<tr><td>${item.description}</td><td>₹${item.amount}</td></tr>`
                    ).join('')}
                  </tbody>
                </table>
                <p class="total">Total: ₹${invoice.amount}</p>
                <script>window.print(); window.close();</script>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      }
    } catch (error: any) {
      toast({
        title: "Print Failed",
        description: error.message || "Failed to print invoice",
        variant: "destructive",
      });
    }
  };

  const handleCreateInvoice = async () => {
    // This would be handled by the dialog form
    setIsNewInvoiceDialogOpen(true);
  };

  const handleSaveAsDraft = async () => {
    try {
      // Get form data from the dialog - for now, show a message
      toast({
        title: "Save as Draft",
        description: "Please use the New Invoice dialog to create and save drafts",
      });
      setIsNewInvoiceDialogOpen(true);
    } catch (error: any) {
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save draft",
        variant: "destructive",
      });
    }
  };

  const handleAddInvoiceItem = () => {
    // This is handled within the New Invoice dialog
    toast({
      title: "Add Item",
      description: "Use the 'New Invoice' dialog to add items",
    });
    setIsNewInvoiceDialogOpen(true);
  };

  const handleSendInvoice = (invoiceId: string) => {
    const invoice = invoices.find(inv => inv.id === invoiceId);
    if (invoice) {
      setSelectedInvoices([invoice]);
      setSendInvoiceModalOpen(true);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Invoice Generation</h1>
          <p className="text-muted-foreground mt-2">
            Generate monthly invoices for customers and track payment status.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleSendInvoices} className="gap-2">
            <Send className="h-4 w-4" />
            Send Invoices
          </Button>
          <Button variant="outline" onClick={handleGenerateBulkInvoices} className="gap-2">
            <FileText className="h-4 w-4" />
            Bulk Generate
          </Button>
          <Dialog open={isNewInvoiceDialogOpen} onOpenChange={setIsNewInvoiceDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                New Invoice
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Invoice</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="member">Member</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select member" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="M001">John Doe</SelectItem>
                        <SelectItem value="M002">Jane Smith</SelectItem>
                        <SelectItem value="M003">Robert Johnson</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input id="dueDate" type="date" />
                  </div>
                </div>
                <div>
                  <Label>Invoice Items</Label>
                  <div className="space-y-2 mt-2">
                    <div className="flex gap-2">
                      <Input placeholder="Description" className="flex-1" />
                      <Input placeholder="Amount" type="number" className="w-32" />
                      <Button size="sm" onClick={handleAddInvoiceItem}>Add</Button>
                    </div>
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea id="notes" placeholder="Additional notes..." />
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={handleCreateInvoice}>Create Invoice</Button>
                  <Button variant="outline" className="flex-1" onClick={handleSaveAsDraft}>Save as Draft</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Total Invoices</p>
                <h3 className="text-2xl font-bold text-foreground">{invoices.length}</h3>
              </div>
              <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center">
                <FileText className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning/20 bg-gradient-to-br from-warning/5 to-warning/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Sent</p>
                <h3 className="text-2xl font-bold text-foreground">{totalSent}</h3>
              </div>
              <div className="h-12 w-12 bg-warning/10 rounded-full flex items-center justify-center">
                <Send className="h-6 w-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-success/20 bg-gradient-to-br from-success/5 to-success/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Paid</p>
                <h3 className="text-2xl font-bold text-foreground">{totalPaid}</h3>
              </div>
              <div className="h-12 w-12 bg-success/10 rounded-full flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-danger/20 bg-gradient-to-br from-danger/5 to-danger/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Overdue</p>
                <h3 className="text-2xl font-bold text-foreground">{totalOverdue}</h3>
              </div>
              <div className="h-12 w-12 bg-danger/10 rounded-full flex items-center justify-center">
                <Calendar className="h-6 w-6 text-danger" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invoice List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Invoices</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoices..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        {invoice.memberName}
                      </div>
                    </TableCell>
                    <TableCell>{invoice.invoiceDate}</TableCell>
                    <TableCell>{invoice.dueDate}</TableCell>
                    <TableCell className="text-right">₹{invoice.amount.toLocaleString()}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="View"
                          onClick={() => handleViewInvoice(invoice.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Download"
                          onClick={() => handleDownloadInvoice(invoice.id)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Print"
                          onClick={() => handlePrintInvoice(invoice.id)}
                        >
                          <PrinterIcon className="h-4 w-4" />
                        </Button>
                        {invoice.status === 'draft' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Send"
                            onClick={() => handleSendInvoice(invoice.id)}
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Send Invoice Modal */}
      <SendInvoiceModal
        isOpen={sendInvoiceModalOpen}
        onClose={() => {
          setSendInvoiceModalOpen(false);
          setSelectedInvoices([]);
        }}
        invoices={selectedInvoices.map(inv => ({
          id: inv.id,
          customerName: inv.memberName,
          accountNumber: inv.memberId,
          invoiceNumber: inv.invoiceNumber,
          totalAmount: inv.amount,
          invoiceFor: `${new Date(inv.invoiceDate).toLocaleDateString()} - ${new Date(inv.dueDate).toLocaleDateString()}`
        }))}
      />
    </div>
  );
};
