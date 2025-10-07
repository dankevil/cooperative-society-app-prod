import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Printer, Download, Filter } from "lucide-react";
import { apiClient } from "@/api/service";

interface LedgerEntry {
  id: string;
  date: string;
  type: string;
  description: string;
  amount: number;
  paymentMode: string;
  recordedBy: string;
  associated: string;
  flow: 'inflow' | 'outflow';
}

export const GeneralLedger = () => {
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchLedgerData();
  }, []);

  const fetchLedgerData = async () => {
    try {
      setLoading(true);
      
      // Fetch transactions data from API
      const response = await apiClient.getTransactions();
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform transactions to ledger entries
        const ledgerEntries: LedgerEntry[] = dataArray.map((transaction: any) => ({
          id: transaction.id || transaction._id,
          date: transaction.transaction_date || transaction.date || new Date().toISOString(),
          type: transaction.reference_type || transaction.type || 'General',
          description: transaction.description || '',
          amount: transaction.amount || 0,
          paymentMode: transaction.payment_method || transaction.paymentMode || 'Cash',
          recordedBy: transaction.verified_by || transaction.recordedBy || 'System',
          associated: `Account: ${transaction.account_number || transaction.accountNumber || 'N/A'}`,
          flow: transaction.transaction_type === 'CREDIT' ? 'inflow' : 'outflow'
        }));
        
        setLedgerEntries(ledgerEntries);
      } else {
        setLedgerEntries([]);
      }
    } catch (error) {
      console.error("Error fetching ledger:", error);
      setLedgerEntries([]);
      toast({
        title: "Error",
        description: "Failed to load general ledger",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-3xl font-bold text-foreground">General Ledger</h1>
          <p className="text-muted-foreground mt-2">
            Complete financial transaction log
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
          <Button className="gap-2" onClick={handlePrint}>
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* Print Header */}
      <div className="print-only print-header">
        <div className="society-name">Cooperative Society Management System</div>
        <div className="report-title">General Ledger Report</div>
        <div className="report-period">
          Generated on {new Date().toLocaleDateString('en-IN')}
        </div>
      </div>

      <div className="general-ledger">
        <Card className="no-print">
          <CardHeader>
            <CardTitle>All Financial Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Type</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Description</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Amount</th>
                      <th className="text-center py-3 px-4 font-medium text-muted-foreground">Payment Mode</th>
                      <th className="text-center py-3 px-4 font-medium text-muted-foreground">Recorded By</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Associated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerEntries.map((entry) => (
                      <tr key={entry.id} className="border-b border-border hover:bg-muted/50">
                        <td className="py-4 px-4 text-sm">
                          {new Date(entry.date).toLocaleString()}
                        </td>
                        <td className="py-4 px-4">
                          <Badge variant="outline">{entry.type}</Badge>
                        </td>
                        <td className="py-4 px-4">{entry.description}</td>
                        <td className={`py-4 px-4 text-right font-semibold ${
                          entry.flow === 'inflow' ? 'text-success' : 'text-danger'
                        }`}>
                          ₹{entry.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-4 px-4 text-center text-sm">{entry.paymentMode}</td>
                        <td className="py-4 px-4 text-center text-sm">{entry.recordedBy}</td>
                        <td className="py-4 px-4 text-sm">{entry.associated}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Print Table */}
        <div className="print-only ledger-entries">
          <h2>Financial Transaction Ledger</h2>
          <table className="w-full">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Description</th>
                <th className="text-right">Amount</th>
                <th>Payment Mode</th>
                <th>Recorded By</th>
                <th>Associated</th>
              </tr>
            </thead>
            <tbody>
              {ledgerEntries.map((entry) => (
                <tr key={entry.id}>
                  <td className="text-sm">
                    {new Date(entry.date).toLocaleDateString('en-IN')} <br />
                    {new Date(entry.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td>{entry.type}</td>
                  <td>{entry.description}</td>
                  <td className={`text-right font-semibold ${entry.flow === 'inflow' ? 'text-success' : 'text-danger'}`}>
                    ₹{entry.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="text-center">{entry.paymentMode}</td>
                  <td className="text-center">{entry.recordedBy}</td>
                  <td>{entry.associated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Footer */}
      <div className="print-only print-footer">
        <div>Report generated on {new Date().toLocaleDateString('en-IN')} at {new Date().toLocaleTimeString('en-IN')}</div>
        <div className="mt-2">Cooperative Society Management System</div>
      </div>
    </div>
  );
};


