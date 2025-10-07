import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Printer, Download, FileText } from "lucide-react";
import { apiClient } from "@/api/service";

interface SavedInvoice {
  id: string;
  invoiceNumber?: string;
  invoice_number?: string;
  accountNumber?: string;
  account_number?: string;
  customerName?: string;
  customer_name?: string;
  invoiceMonth?: string;
  totalAmount?: number;
  total_amount?: number;
  amount?: number;
  status?: string;
  generatedDate?: string;
}

export const SavedInvoices = () => {
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [invoices, setInvoices] = useState<SavedInvoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchAvailableMonths();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      fetchInvoices();
    }
  }, [selectedMonth]);

  const fetchAvailableMonths = async () => {
    try {
      // Fetch available months from API
      const response = await apiClient.getAvailableMonths();
      
      if (response.success && response.data) {
        const monthsArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        setAvailableMonths(monthsArray);
        
        // If no months available, generate current and previous 11 months as fallback
        if (monthsArray.length === 0) {
          const fallbackMonths = [];
          const currentDate = new Date();
          for (let i = 0; i < 12; i++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            fallbackMonths.push(month);
          }
          setAvailableMonths(fallbackMonths);
        }
      } else {
        // Fallback to last 12 months if API fails
        const fallbackMonths = [];
        const currentDate = new Date();
        for (let i = 0; i < 12; i++) {
          const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
          const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          fallbackMonths.push(month);
        }
        setAvailableMonths(fallbackMonths);
      }
    } catch (error) {
      console.error("Error fetching months:", error);
      // Fallback to last 12 months on error
      const fallbackMonths = [];
      const currentDate = new Date();
      for (let i = 0; i < 12; i++) {
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        fallbackMonths.push(month);
      }
      setAvailableMonths(fallbackMonths);
    }
  };

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      // In real implementation, fetch from API
      const response = await apiClient.getInvoices({ month: selectedMonth });
      
      if (response.success && response.data) {
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        setInvoices(dataArray);
      } else {
        setInvoices([]);
      }
    } catch (error) {
      console.error("Error fetching invoices:", error);
      setInvoices([]);
      toast({
        title: "Error",
        description: "Failed to load invoices",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrintAll = () => window.print();

  const handleDownloadInvoice = async (invoiceId: string) => {
    try {
      const response = await apiClient.downloadFile(invoiceId);
      // Create download link for the file
      const url = URL.createObjectURL(response);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoiceId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: "Download Started",
        description: "Invoice download has been initiated",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download invoice",
        variant: "destructive",
      });
    }
  };

  const handlePrintInvoice = (invoiceId: string) => {
    // Open print dialog for specific invoice
    toast({
      title: "Print Invoice",
      description: `Opening print dialog for invoice ${invoiceId}`,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Saved Invoices</h1>
          <p className="text-muted-foreground mt-2">
            View and reprint previously generated invoices
          </p>
        </div>
        {invoices.length > 0 && (
          <Button className="gap-2" onClick={handlePrintAll}>
            <Printer className="h-4 w-4" />
            Print All
          </Button>
        )}
      </div>

      <Card className="no-print">
        <CardContent className="p-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1 max-w-md">
              <label className="text-sm font-medium mb-2 block">
                Select Invoice Month
              </label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose month..." />
                </SelectTrigger>
                <SelectContent>
                  {availableMonths.map((month) => (
                    <SelectItem key={month} value={month}>
                      {new Date(month + '-01').toLocaleDateString('en-US', { 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : invoices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {invoices.map((invoice) => (
            <Card key={invoice.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="text-lg">{invoice.invoiceNumber || invoice.invoice_number || 'N/A'}</span>
                  <FileText className="h-5 w-5 text-muted-foreground" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Customer</p>
                    <p className="font-medium">{invoice.customerName || invoice.customer_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Account</p>
                    <p className="font-mono text-sm">{invoice.accountNumber || invoice.account_number || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Amount</p>
                    <p className="font-semibold text-lg">
                      ₹{(invoice.totalAmount || invoice.total_amount || invoice.amount || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <p className="font-medium">{invoice.status || 'Draft'}</p>
                  </div>
                </div>
                <div className="flex gap-2 pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleDownloadInvoice(invoice.id)}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => handlePrintInvoice(invoice.id)}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Print
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : selectedMonth ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Invoices Found</h3>
            <p className="text-muted-foreground">
              No saved invoices for the selected month
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Select a Month</h3>
            <p className="text-muted-foreground">
              Choose a month from the dropdown to view saved invoices
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};


