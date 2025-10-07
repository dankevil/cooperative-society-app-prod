import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { Calendar, Download, TrendingUp, TrendingDown, AlertCircle, Users } from "lucide-react";
import { apiClient } from "@/api/service";

// Real API integration - no mock data

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const MonthlyDuesCollections = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth().toString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [duesData, setDuesData] = useState([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { accounts, loans, loading: appLoading, refreshData } = useApp();

  // Load real dues data from API
  useEffect(() => {
    fetchDuesData();
  }, [selectedMonth, selectedYear]);

  const fetchDuesData = async () => {
    try {
      setLoading(true);
      const month = parseInt(selectedMonth) + 1; // Convert to 1-based month
      const year = parseInt(selectedYear);
      
      const response = await apiClient.getDuesReport({ month, year });
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format
        const transformedDues = dataArray.map((due: any) => ({
          id: due.id || due._id,
          accountNumber: due.account_number || due.accountNumber,
          customerName: due.customer_name || due.customerName,
          totalDue: due.total_due || due.totalDue || 0,
          collected: due.amount_collected || due.collected || 0,
          netDue: due.net_due || due.netDue || 0,
          status: due.status || 'Pending',
          rdDue: due.rd_installment || due.rdDue || 0,
          emiDue: due.emi_amount || due.emiDue || 0,
          penalty: due.penalty_amount || due.penalty || 0,
          rdCollected: due.rd_collected || due.rdCollected || 0,
          emiCollected: due.emi_collected || due.emiCollected || 0,
          penaltyCollected: due.penalty_collected || due.penaltyCollected || 0
        }));
        setDuesData(transformedDues);
      } else {
        setDuesData([]);
      }
    } catch (error) {
      console.error('Error fetching dues:', error);
      setDuesData([]);
      toast({
        title: "Error",
        description: "Failed to load monthly dues",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateDuesData = () => {
    setLoading(true);
    try {
      const dues = [];
      
      // Process RD accounts
      accounts.forEach(account => {
        const rdDue = account.monthlyInstallment || 0;
        const penalty = 0; // Calculate penalty based on overdue status
        const totalDue = rdDue + penalty;
        
        dues.push({
          id: account.id,
          accountNumber: account.accountNumber,
          customerName: account.customerName,
          totalDue,
          collected: 0, // This would come from payment submissions
          netDue: totalDue,
          status: "Pending",
          rdDue,
          emiDue: 0,
          penalty,
          rdCollected: 0,
          emiCollected: 0,
          penaltyCollected: 0
        });
      });

      // Process EMI loans
      loans.forEach(loan => {
        if ('monthlyEMI' in loan && loan.status === 'Active') {
          const emiDue = loan.monthlyEMI || 0;
          const penalty = 0; // Calculate penalty
          const totalDue = emiDue + penalty;
          
          dues.push({
            id: `loan-${loan.id}`,
            accountNumber: loan.accountNumber || loan.loanId,
            customerName: loan.customerName,
            totalDue,
            collected: 0,
            netDue: totalDue,
            status: "Pending",
            rdDue: 0,
            emiDue,
            penalty,
            rdCollected: 0,
            emiCollected: 0,
            penaltyCollected: 0
          });
        }
      });

      setDuesData(dues);
    } catch (error) {
      console.error('Error generating dues data:', error);
      toast({
        title: "Error",
        description: "Failed to generate dues data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = () => {
    generateDuesData();
    toast({
      title: "Report Generated",
      description: `Dues report generated for ${months[parseInt(selectedMonth)]} ${selectedYear}`,
    });
  };

  const handleExportReport = () => {
    try {
      // Prepare CSV content with detailed dues breakdown
      const headers = ['Account Number', 'Customer Name', 'RD Due', 'EMI Due', 'Penalty', 'Total Due', 'RD Collected', 'EMI Collected', 'Penalty Collected', 'Total Collected', 'Net Due', 'Status'];
      
      const rows = duesData.map(entry => [
        entry.accountNumber,
        entry.customerName,
        entry.rdDue || 0,
        entry.emiDue || 0,
        entry.penalty || 0,
        entry.totalDue,
        entry.rdCollected || 0,
        entry.emiCollected || 0,
        entry.penaltyCollected || 0,
        entry.collected,
        entry.netDue,
        entry.status
      ]);

      // Add summary row
      rows.push([]);
      rows.push(['', 'GRAND TOTALS', '', '', '', grandTotalDue, '', '', '', grandTotalCollected, grandNetDue, '']);

      const csvContent = [
        `Monthly Dues Collection Report - ${months[parseInt(selectedMonth)]} ${selectedYear}`,
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dues-collection-${selectedYear}-${selectedMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Dues collection report has been exported successfully",
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export dues collection report",
        variant: "destructive",
      });
    }
  };

  // Calculate totals
  const grandTotalDue = duesData.reduce((sum, item) => sum + item.totalDue, 0);
  const grandTotalCollected = duesData.reduce((sum, item) => sum + item.collected, 0);
  const grandNetDue = duesData.reduce((sum, item) => sum + item.netDue, 0);
  
  const paidCount = duesData.filter(item => item.status === "Paid").length;
  const partialCount = duesData.filter(item => item.status === "Partially Paid").length;
  const pendingCount = duesData.filter(item => item.status === "Pending").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Paid":
        return <Badge className="bg-success text-success-foreground">Paid</Badge>;
      case "Partially Paid":
        return <Badge variant="outline" className="border-warning text-warning">Partially Paid</Badge>;
      case "Pending":
        return <Badge variant="destructive">Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  if (appLoading.accounts || appLoading.loans || loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Monthly Dues & Collections</h1>
          <p className="text-muted-foreground mt-2">
            Track and manage monthly collection of RD installments and loan EMIs
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExportReport}>
            <Download className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Select Month and Year
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Month</label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue placeholder="Select month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month, index) => (
                    <SelectItem key={index} value={index.toString()}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Year</label>
              <Input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                min="2020"
                max="2030"
              />
            </div>
            <Button className="gap-2" onClick={handleGenerateReport}>
              <TrendingUp className="h-4 w-4" />
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Members</p>
                <p className="text-2xl font-bold">{duesData.length}</p>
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
                <p className="text-sm text-muted-foreground">Total Due</p>
                <p className="text-2xl font-bold">{formatCurrency(grandTotalDue)}</p>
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
                <p className="text-sm text-muted-foreground">Total Collected</p>
                <p className="text-2xl font-bold">{formatCurrency(grandTotalCollected)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
                <TrendingDown className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Outstanding</p>
                <p className="text-2xl font-bold">{formatCurrency(grandNetDue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-3xl font-bold text-success mb-2">{paidCount}</div>
            <div className="text-sm text-muted-foreground">Fully Paid</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-3xl font-bold text-warning mb-2">{partialCount}</div>
            <div className="text-sm text-muted-foreground">Partially Paid</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-3xl font-bold text-destructive mb-2">{pendingCount}</div>
            <div className="text-sm text-muted-foreground">Pending</div>
          </CardContent>
        </Card>
      </div>

      {/* Dues Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Dues & Collections for {months[parseInt(selectedMonth)]} {selectedYear}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Acc No.</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Customer Name</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Total Due</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Collected</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Net Due</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {duesData.map((item) => (
                  <tr key={item.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-mono text-sm">{item.accountNumber}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">{item.customerName}</div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="font-semibold">{formatCurrency(item.totalDue)}</span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="font-semibold text-success">{formatCurrency(item.collected)}</span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className={`font-semibold ${item.netDue > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {formatCurrency(item.netDue)}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {getStatusBadge(item.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-primary bg-muted/30">
                  <td className="py-4 px-4 font-bold" colSpan={2}>Grand Totals</td>
                  <td className="py-4 px-4 text-right font-bold">{formatCurrency(grandTotalDue)}</td>
                  <td className="py-4 px-4 text-right font-bold text-success">{formatCurrency(grandTotalCollected)}</td>
                  <td className="py-4 px-4 text-right font-bold text-destructive">{formatCurrency(grandNetDue)}</td>
                  <td className="py-4 px-4"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Collection Efficiency */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Collection Efficiency
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span>Collection Percentage:</span>
              <span className="text-2xl font-bold text-success">
                {((grandTotalCollected / grandTotalDue) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-secondary rounded-full h-3">
              <div 
                className="bg-success h-3 rounded-full transition-all duration-500"
                style={{ width: `${(grandTotalCollected / grandTotalDue) * 100}%` }}
              ></div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Collected: </span>
                <span className="font-semibold">{formatCurrency(grandTotalCollected)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Pending: </span>
                <span className="font-semibold">{formatCurrency(grandNetDue)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
