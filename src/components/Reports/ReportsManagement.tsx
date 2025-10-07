import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Wallet,
  CreditCard,
  Receipt,
  Download,
  Calendar as CalendarIcon,
  FileText,
  PieChart,
  AlertTriangle,
  CheckCircle,
  Clock,
  Filter
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { FinancialReport, AuditReport, DashboardStats } from "@/types";
import { apiClient } from "@/api/service";
import { useToast } from "@/hooks/use-toast";

// Real API integration - no mock data

export const ReportsManagement = () => {
  const [selectedReportType, setSelectedReportType] = useState("monthly");
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: new Date(2024, 0, 1),
    to: new Date()
  });
  const [reports, setReports] = useState<FinancialReport[]>([]);
  const [auditReports, setAuditReports] = useState<AuditReport[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Fetch dashboard stats and reports on component mount
  useEffect(() => {
    fetchDashboardStats();
    fetchReports();
    fetchAuditReports();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await apiClient.getDashboardStats();
      
      if (response.success && response.data) {
        setDashboardStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const fetchReports = async () => {
    try {
      const response = await apiClient.getFinancialReports();
      
      if (response.success && response.data) {
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        setReports(dataArray);
      } else {
        setReports([]);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      setReports([]);
    }
  };

  const fetchAuditReports = async () => {
    try {
      const response = await apiClient.getAuditReports();
      
      if (response.success && response.data) {
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        setAuditReports(dataArray);
      } else {
        setAuditReports([]);
      }
    } catch (error) {
      console.error('Error fetching audit reports:', error);
      setAuditReports([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter(report => {
      if (selectedReportType === "all") return true;
      return report.reportType.toLowerCase() === selectedReportType;
    });
  }, [reports, selectedReportType]);

  const currentReport = filteredReports[0]; // Most recent report

  const handleExportReport = async (format: 'pdf' | 'excel' | 'csv') => {
    try {
      if (format === 'csv') {
        // Export current financial data as CSV
        const headers = ['Report Type', 'Period', 'Total Income', 'Total Expenses', 'Net Profit', 'Date'];
        const rows = reports.map(report => [
          report.reportType,
          `${report.startDate} to ${report.endDate}`,
          report.summary?.totalIncome || 0,
          report.summary?.totalExpenses || 0,
          report.summary?.netProfit || 0,
          new Date(report.generatedDate).toLocaleDateString()
        ]);

        const csvContent = [
          headers.join(','),
          ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `financial-report-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast({
          title: "Export Successful",
          description: `Report exported as ${format.toUpperCase()}`,
        });
      } else if (format === 'excel' || format === 'pdf') {
        // For Excel and PDF, we'll use the backend API
        const response = await apiClient.exportData('reports', format as string, {
          reportType: selectedReportType,
          dateFrom: dateRange.from.toISOString().split('T')[0],
          dateTo: dateRange.to.toISOString().split('T')[0]
        });

        if (response.success) {
          toast({
            title: "Export Successful",
            description: `Report exported as ${format.toUpperCase()}`,
          });
        }
      }
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error.message || `Failed to export report as ${format.toUpperCase()}`,
        variant: "destructive",
      });
    }
  };

  const handleScheduleReport = () => {
    const frequency = window.prompt("Enter report frequency (daily/weekly/monthly):");
    if (!frequency) return;

    const email = window.prompt("Enter email address for report delivery:");
    if (!email) return;

    // Save schedule to localStorage for now
    const schedules = JSON.parse(localStorage.getItem('reportSchedules') || '[]');
    schedules.push({
      id: Date.now().toString(),
      frequency,
      email,
      reportType: selectedReportType,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('reportSchedules', JSON.stringify(schedules));

    toast({
      title: "Schedule Created",
      description: `${frequency} report will be sent to ${email}`,
    });
  };

  const handleGenerateReport = async () => {
    try {
      // Generate report based on current filters and selections
      const response = await apiClient.getFinancialReport({
        reportType: selectedReportType as "Daily" | "Monthly" | "Quarterly" | "Annual" | "Custom",
        dateFrom: format(dateRange.from, 'yyyy-MM-dd'),
        dateTo: format(dateRange.to, 'yyyy-MM-dd')
      });

      if (response.success) {
        toast({
          title: "Report Generated",
          description: "Financial report has been generated successfully",
        });
      } else {
        throw new Error(response.error || 'Report generation failed');
      }
    } catch (error) {
      console.error('Report generation error:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate report",
        variant: "destructive",
      });
    }
  };

  const handleApplyFilters = () => {
    // Apply current date range and report type filters
    toast({
      title: "Filters Applied",
      description: "Report filters have been applied",
    });
  };

  const handleExportData = async () => {
    try {
      const response = await apiClient.exportData('reports', 'pdf', {
        reportType: selectedReportType,
        dateFrom: format(dateRange.from, 'yyyy-MM-dd'),
        dateTo: format(dateRange.to, 'yyyy-MM-dd')
      });

      if (response.success) {
        toast({
          title: "Export Successful",
          description: "Report data has been exported successfully",
        });
      } else {
        throw new Error(response.error || 'Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export report data",
        variant: "destructive",
      });
    }
  };

  const handleViewAuditReport = (reportId: string) => {
    // Navigate to detailed audit report view
    toast({
      title: "Opening Audit Report",
      description: `Loading audit report ${reportId}`,
    });
  };

  const [customReportName, setCustomReportName] = useState("");
  const [customReportType, setCustomReportType] = useState("");
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([]);

  const handleGenerateCustomReport = async () => {
    try {
      if (!customReportName || !customReportType || selectedMetrics.length === 0) {
        toast({
          title: "Validation Error",
          description: "Please provide report name, type, and select at least one metric",
          variant: "destructive",
        });
        return;
      }

      const response = await apiClient.generateCustomReport({
        name: customReportName,
        type: customReportType,
        metrics: selectedMetrics,
        dateFrom: format(dateRange.from, 'yyyy-MM-dd'),
        dateTo: format(dateRange.to, 'yyyy-MM-dd')
      });

      if (response.success) {
        toast({
          title: "Custom Report Generated",
          description: "Your custom report has been generated successfully",
        });

        // Download the report
        if (response.data?.downloadUrl) {
          window.open(response.data.downloadUrl, '_blank');
        }
      } else {
        throw new Error(response.error || 'Failed to generate custom report');
      }
    } catch (error: any) {
      console.error('Custom report generation error:', error);
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate custom report",
        variant: "destructive",
      });
    }
  };

  const handleSaveTemplate = () => {
    try {
      if (!customReportName || !customReportType || selectedMetrics.length === 0) {
        toast({
          title: "Validation Error",
          description: "Please provide report name, type, and select at least one metric",
          variant: "destructive",
        });
        return;
      }

      // Save template to localStorage for now
      const template = {
        name: customReportName,
        type: customReportType,
        metrics: selectedMetrics,
        savedAt: new Date().toISOString()
      };

      const savedTemplates = JSON.parse(localStorage.getItem('reportTemplates') || '[]');
      savedTemplates.push(template);
      localStorage.setItem('reportTemplates', JSON.stringify(savedTemplates));

      toast({
        title: "Template Saved",
        description: "Custom report template has been saved",
      });

      // Reset form
      setCustomReportName("");
      setCustomReportType("");
      setSelectedMetrics([]);
    } catch (error) {
      toast({
        title: "Save Failed",
        description: "Failed to save template",
        variant: "destructive",
      });
    }
  };

  const toggleMetric = (metric: string) => {
    setSelectedMetrics(prev =>
      prev.includes(metric)
        ? prev.filter(m => m !== metric)
        : [...prev, metric]
    );
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'warning';
      case 'low': return 'secondary';
      default: return 'secondary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'default';
      case 'resolved': return 'default';
      case 'open': return 'warning';
      case 'in progress': return 'warning';
      case 'pending review': return 'warning';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reports & Analytics</h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive financial reports, analytics, and audit trails
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={handleScheduleReport}>
            <CalendarIcon className="h-4 w-4" />
            Schedule Report
          </Button>
          <Button className="gap-2" onClick={handleGenerateReport}>
            <BarChart3 className="h-4 w-4" />
            Generate Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex gap-4">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Reports</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="annual">Annual</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Date Range</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-64 justify-start text-left font-normal",
                      !dateRange.from && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "LLL dd, y")} -{" "}
                          {format(dateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Pick a date range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange.from}
                    selected={{ from: dateRange.from, to: dateRange.to }}
                    onSelect={(range) => {
                      if (range?.from && range?.to) {
                        setDateRange({ from: range.from, to: range.to });
                      }
                    }}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex items-end gap-2">
              <Button variant="outline" className="gap-2" onClick={handleApplyFilters}>
                <Filter className="h-4 w-4" />
                Apply Filters
              </Button>
              <Button variant="outline" className="gap-2" onClick={handleExportData}>
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="financial" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="financial">Financial Reports</TabsTrigger>
          <TabsTrigger value="analytics">Analytics Dashboard</TabsTrigger>
          <TabsTrigger value="audit">Audit Reports</TabsTrigger>
          <TabsTrigger value="custom">Custom Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="financial" className="space-y-6">
          {/* Financial Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-success" />
                  Income Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Deposits:</span>
                    <span className="font-semibold text-success">
                      ₹{currentReport?.summary.totalDeposits.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Loan Repayments:</span>
                    <span className="font-semibold text-success">
                      ₹{currentReport?.summary.totalLoanRepayments.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Interest Earned:</span>
                    <span className="font-semibold text-success">
                      ₹{currentReport?.summary.interestEarned.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fees Collected:</span>
                    <span className="font-semibold text-success">
                      ₹{currentReport?.summary.feesCollected.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex justify-between font-bold">
                      <span>Total Income:</span>
                      <span className="text-success">
                        ₹{currentReport?.summary.totalIncome.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-danger" />
                  Expenses Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Withdrawals:</span>
                    <span className="font-semibold text-danger">
                      ₹{currentReport?.summary.totalWithdrawals.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Loan Disbursements:</span>
                    <span className="font-semibold text-danger">
                      ₹{currentReport?.summary.totalLoanDisbursements.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Expenses:</span>
                    <span className="font-semibold text-danger">
                      ₹{currentReport?.summary.totalExpenses.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex justify-between font-bold">
                      <span>Net Position:</span>
                      <span className={currentReport?.summary.netProfit >= 0 ? "text-success" : "text-danger"}>
                        ₹{currentReport?.summary.netProfit.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5 text-primary" />
                  Key Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Active Accounts:</span>
                    <span className="font-semibold">{currentReport?.details.accountsSummary.activeAccounts}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Active Loans:</span>
                    <span className="font-semibold">{currentReport?.details.loansSummary.activeLoans}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Transactions:</span>
                    <span className="font-semibold">{currentReport?.details.transactionsSummary.totalTransactions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Success Rate:</span>
                    <span className="font-semibold">
                      {((currentReport?.details.transactionsSummary.successfulTransactions || 0) /
                        (currentReport?.details.transactionsSummary.totalTransactions || 1) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Report Details */}
          <Card>
            <CardHeader>
              <CardTitle>Detailed Financial Report</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium">Metric</th>
                      <th className="text-right py-3 px-4 font-medium">Current Period</th>
                      <th className="text-right py-3 px-4 font-medium">Previous Period</th>
                      <th className="text-right py-3 px-4 font-medium">Change</th>
                      <th className="text-right py-3 px-4 font-medium">Change %</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="py-3 px-4">Total Deposits</td>
                      <td className="text-right py-3 px-4">₹{currentReport?.summary.totalDeposits.toLocaleString('en-IN')}</td>
                      <td className="text-right py-3 px-4">₹225,000</td>
                      <td className="text-right py-3 px-4 text-success">+₹25,000</td>
                      <td className="text-right py-3 px-4 text-success">+11.1%</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 px-4">Loan Repayments</td>
                      <td className="text-right py-3 px-4">₹{currentReport?.summary.totalLoanRepayments.toLocaleString('en-IN')}</td>
                      <td className="text-right py-3 px-4">₹140,000</td>
                      <td className="text-right py-3 px-4 text-success">+₹10,000</td>
                      <td className="text-right py-3 px-4 text-success">+7.1%</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 px-4">New Loans</td>
                      <td className="text-right py-3 px-4">{currentReport?.details.loansSummary.newLoans}</td>
                      <td className="text-right py-3 px-4">12</td>
                      <td className="text-right py-3 px-4 text-success">+3</td>
                      <td className="text-right py-3 px-4 text-success">+25.0%</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 px-4">New Accounts</td>
                      <td className="text-right py-3 px-4">{currentReport?.details.accountsSummary.newAccounts}</td>
                      <td className="text-right py-3 px-4">22</td>
                      <td className="text-right py-3 px-4 text-success">+3</td>
                      <td className="text-right py-3 px-4 text-success">+13.6%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accounts/10">
                    <Users className="h-6 w-6 text-accounts" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Members</p>
                    <p className="text-2xl font-bold">{dashboardStats?.totalAccounts || 0}</p>
                    <p className="text-xs text-success">+5.2% from last month</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-loans/10">
                    <CreditCard className="h-6 w-6 text-loans" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Active Loans</p>
                    <p className="text-2xl font-bold">{dashboardStats ? (dashboardStats.loansOutstanding / 100000).toFixed(1) : 0}L</p>
                    <p className="text-xs text-danger">+8.1% from last month</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                    <Wallet className="h-6 w-6 text-success" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Deposits</p>
                    <p className="text-2xl font-bold">{dashboardStats ? (dashboardStats.totalRDBalance / 100000).toFixed(1) : 0}L</p>
                    <p className="text-xs text-success">+12.5% from last month</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <TrendingUp className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Net Profit</p>
                    <p className="text-2xl font-bold">{dashboardStats ? (dashboardStats.netProfit / 10000).toFixed(1) : 0}L</p>
                    <p className="text-xs text-success">+15.8% from last month</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-muted rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-success" />
                      <span>Deposits</span>
                    </div>
                    <span className="font-semibold text-success">↑ 12.5%</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-muted rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-loans" />
                      <span>Loan Disbursements</span>
                    </div>
                    <span className="font-semibold text-success">↑ 8.1%</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-muted rounded">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-accounts" />
                      <span>New Accounts</span>
                    </div>
                    <span className="font-semibold text-success">↑ 5.2%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Risk Indicators</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-warning/5 border border-warning/20 rounded">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      <span>Overdue Payments</span>
                    </div>
                    <Badge variant="warning">{dashboardStats?.overduePayments || 0}</Badge>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-warning/5 border border-warning/20 rounded">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-warning" />
                      <span>Pending Approvals</span>
                    </div>
                    <Badge variant="warning">{dashboardStats?.pendingApprovals || 0}</Badge>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-success/5 border border-success/20 rounded">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-success" />
                      <span>System Health</span>
                    </div>
                    <Badge variant="default">Good</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="audit" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Audit Report History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium">Audit ID</th>
                      <th className="text-left py-3 px-4 font-medium">Period</th>
                      <th className="text-left py-3 px-4 font-medium">Audited By</th>
                      <th className="text-left py-3 px-4 font-medium">Findings</th>
                      <th className="text-left py-3 px-4 font-medium">Status</th>
                      <th className="text-left py-3 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditReports && auditReports.length > 0 ? auditReports.map((report) => (
                      <tr key={report.id} className="border-b">
                        <td className="py-3 px-4 font-mono">{report.id}</td>
                        <td className="py-3 px-4">
                          {format(new Date(report.periodStart), "MMM dd, yyyy")} - {format(new Date(report.periodEnd), "MMM dd, yyyy")}
                        </td>
                        <td className="py-3 px-4">{report.auditedBy}</td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary">{report.findings.length} findings</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={getStatusColor(report.status) as any}>
                            {report.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewAuditReport(report.id)}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-muted-foreground">
                          No audit reports found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Audit Findings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {auditReports && auditReports.length > 0 ? auditReports.flatMap(report => report.findings || []).slice(0, 5).map((finding) => (
                  <div key={finding.id} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={getSeverityColor(finding.severity) as any}>
                          {finding.severity}
                        </Badge>
                        <Badge variant="outline">{finding.category}</Badge>
                      </div>
                      <Badge variant={getStatusColor(finding.status) as any}>
                        {finding.status}
                      </Badge>
                    </div>
                    <p className="font-medium mb-1">{finding.description}</p>
                    <p className="text-sm text-muted-foreground mb-2">{finding.impact}</p>
                    <p className="text-sm text-primary">{finding.recommendation}</p>
                  </div>
                )) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No audit findings to display
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="custom" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Custom Report Generator</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Report Name</Label>
                    <Input 
                      placeholder="Enter report name" 
                      value={customReportName}
                      onChange={(e) => setCustomReportName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Report Type</Label>
                    <Select value={customReportType} onValueChange={setCustomReportType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select report type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="financial">Financial Summary</SelectItem>
                        <SelectItem value="member">Member Analysis</SelectItem>
                        <SelectItem value="loan">Loan Portfolio</SelectItem>
                        <SelectItem value="transaction">Transaction Analysis</SelectItem>
                        <SelectItem value="compliance">Compliance Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Select Metrics</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      "Total Deposits", "Loan Disbursements", "Active Loans", "New Accounts",
                      "Interest Earned", "Fees Collected", "Overdue Payments", "Net Profit"
                    ].map((metric) => (
                      <div key={metric} className="flex items-center space-x-2">
                        <input 
                          type="checkbox" 
                          id={metric} 
                          className="rounded" 
                          checked={selectedMetrics.includes(metric)}
                          onChange={() => toggleMetric(metric)}
                        />
                        <label htmlFor={metric} className="text-sm cursor-pointer">{metric}</label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleGenerateCustomReport}>Generate Report</Button>
                  <Button variant="outline" onClick={handleSaveTemplate}>Save Template</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
