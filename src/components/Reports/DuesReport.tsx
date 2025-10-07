import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Printer, Calendar, TrendingDown, TrendingUp, Download } from "lucide-react";
import { apiClient } from "@/api";

interface DueEntry {
  accountNumber: string;
  customerName: string;
  rdDue: number;
  emiDue: number;
  postpaidDue: number;
  penaltyDue: number;
  totalDue: number;
  collected: number;
  netDue: number;
  status: 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue';
}

export const DuesReport = () => {
  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [duesData, setDuesData] = useState<DueEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({
    totalDue: 0,
    totalCollected: 0,
    totalPending: 0
  });
  const { toast } = useToast();

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  useEffect(() => {
    fetchDuesReport();
  }, [selectedMonth]);

  const fetchDuesReport = async () => {
    try {
      setLoading(true);

      // Parse month and year from selectedMonth (format: YYYY-MM)
      const [year, month] = selectedMonth.split('-');

      // Call real API
      const response = await apiClient.getDuesReport({
        month: parseInt(month),
        year: parseInt(year)
      });

      if (response.success && response.data) {
        const reportData = response.data.data || response.data;
        const duesArray = Array.isArray(reportData) ? reportData : (reportData.dues || []);
        setDuesData(duesArray);

        // Update summary with real data
        if (reportData.summary) {
          setSummary({
            totalDue: reportData.summary.totalDue || 0,
            totalCollected: reportData.summary.totalCollected || 0,
            totalPending: reportData.summary.totalPending || 0
          });
        } else {
          // Calculate summary from dues data
          const totalDue = duesArray.reduce((sum: number, due: any) => sum + (due.totalDue || 0), 0);
          const totalCollected = duesArray.reduce((sum: number, due: any) => sum + (due.collected || 0), 0);
          setSummary({
            totalDue,
            totalCollected,
            totalPending: totalDue - totalCollected
          });
        }
      } else {
        setDuesData([]);
        setSummary({ totalDue: 0, totalCollected: 0, totalPending: 0 });
      }
    } catch (error: any) {
      console.error("Error fetching dues report:", error);
      setDuesData([]);
      setSummary({ totalDue: 0, totalCollected: 0, totalPending: 0 });
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to load dues report",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportReport = () => {
    try {
      // Prepare CSV content
      const headers = ['Account No.', 'Customer Name', 'RD Due', 'EMI Due', 'Postpaid Due', 'Penalty Due', 'Total Due', 'Collected', 'Net Due', 'Status'];
      
      const rows = duesData.map(entry => [
        entry.accountNumber,
        entry.customerName,
        entry.rdDue || 0,
        entry.emiDue || 0,
        entry.postpaidDue || 0,
        entry.penaltyDue || 0,
        entry.totalDue,
        entry.collected,
        entry.netDue,
        entry.status
      ]);

      // Add summary row
      rows.push([]);
      rows.push(['', 'GRAND TOTALS', '', '', '', '', summary.totalDue, summary.totalCollected, summary.totalPending, '']);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dues-report-${selectedMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Dues report has been exported successfully",
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export dues report",
        variant: "destructive",
      });
    }
  };

  const getStatusBadgeVariant = (status: DueEntry['status']) => {
    switch (status) {
      case 'Paid':
        return 'default';
      case 'Partially Paid':
        return 'secondary';
      case 'Pending':
        return 'outline';
      case 'Overdue':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dues Report</h1>
          <p className="text-muted-foreground mt-2">
            Monthly dues and collection status
          </p>
        </div>
        <Button className="gap-2" onClick={handlePrint}>
          <Printer className="h-4 w-4" />
          Print Report
        </Button>
      </div>

      {/* Print Header */}
      <div className="print-only print-header">
        <div className="society-name">Cooperative Society Management System</div>
        <div className="report-title">Monthly Dues & Collections Report</div>
        <div className="report-period">
          For the month of {selectedMonth && new Date(selectedMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </div>
      </div>

      {/* Filters */}
      <Card className="no-print">
        <CardContent className="p-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1 max-w-md">
              <label className="text-sm font-medium mb-2 block">
                <Calendar className="h-4 w-4 inline mr-2" />
                Select Month
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
            <Button onClick={handleExportReport} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Due</p>
                <p className="text-2xl font-bold">₹{summary.totalDue.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Collected</p>
                <p className="text-2xl font-bold text-success">₹{summary.totalCollected.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10">
                <TrendingDown className="h-6 w-6 text-danger" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-danger">₹{summary.totalPending.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Print Summary Section */}
      <div className="print-only summary-section">
        <h2 className="text-center mb-4">Summary for {selectedMonth && new Date(selectedMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
        <div className="summary-grid">
          <div className="summary-card">
            <div className="text-sm">Total Due</div>
            <div className="amount">₹{summary.totalDue.toLocaleString('en-IN')}</div>
          </div>
          <div className="summary-card">
            <div className="text-sm">Collected</div>
            <div className="amount">₹{summary.totalCollected.toLocaleString('en-IN')}</div>
          </div>
          <div className="summary-card">
            <div className="text-sm">Pending</div>
            <div className="amount">₹{summary.totalPending.toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      {/* Dues Table */}
      <div className="dues-report">
        <Card className="no-print">
          <CardHeader>
            <CardTitle>
              Dues for {selectedMonth && new Date(selectedMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Account No.</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Customer Name</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Total Due</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Collected</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Net Due</th>
                      <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {duesData.length > 0 ? (
                      duesData.map((entry, index) => (
                        <tr key={index} className="border-b border-border hover:bg-muted/50">
                          <td className="py-4 px-4 font-mono text-sm">{entry.accountNumber}</td>
                          <td className="py-4 px-4 font-medium">{entry.customerName}</td>
                          <td className="py-4 px-4 text-right font-semibold">
                            ₹{entry.totalDue.toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 text-right text-success font-semibold">
                            ₹{entry.collected.toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 text-right font-semibold">
                            ₹{entry.netDue.toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Badge variant={getStatusBadgeVariant(entry.status)}>
                              {entry.status}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-muted-foreground">
                          No dues data found for the selected period
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {duesData.length > 0 && (
                    <tfoot className="bg-muted/30">
                      <tr className="border-t-2 border-border font-bold">
                        <td colSpan={2} className="py-4 px-4">Grand Totals</td>
                        <td className="py-4 px-4 text-right">₹{summary.totalDue.toLocaleString('en-IN')}</td>
                        <td className="py-4 px-4 text-right text-success">₹{summary.totalCollected.toLocaleString('en-IN')}</td>
                        <td className="py-4 px-4 text-right">₹{summary.totalPending.toLocaleString('en-IN')}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Print Table */}
        <div className="print-only dues-table">
          <h2>Detailed Dues Statement</h2>
          <table className="w-full">
            <thead>
              <tr>
                <th>Account No.</th>
                <th>Customer Name</th>
                <th className="text-right">Total Due</th>
                <th className="text-right">Collected</th>
                <th className="text-right">Net Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {duesData.length > 0 ? (
                duesData.map((entry, index) => (
                  <tr key={index}>
                    <td className="font-mono text-sm">{entry.accountNumber}</td>
                    <td>{entry.customerName}</td>
                    <td className="text-right">₹{entry.totalDue.toLocaleString('en-IN')}</td>
                    <td className="text-right">₹{entry.collected.toLocaleString('en-IN')}</td>
                    <td className="text-right">₹{entry.netDue.toLocaleString('en-IN')}</td>
                    <td className="text-center">
                      <span className={`status-badge ${entry.status.toLowerCase().replace(' ', '-')}`}>
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8">
                    No dues data found for the selected period
                  </td>
                </tr>
              )}
            </tbody>
            {duesData.length > 0 && (
              <tfoot>
                <tr className="font-bold">
                  <td colSpan={2}>Grand Totals</td>
                  <td className="text-right">₹{summary.totalDue.toLocaleString('en-IN')}</td>
                  <td className="text-right">₹{summary.totalCollected.toLocaleString('en-IN')}</td>
                  <td className="text-right">₹{summary.totalPending.toLocaleString('en-IN')}</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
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

