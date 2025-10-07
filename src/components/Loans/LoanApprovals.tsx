import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import type { PostpaidLoan } from "@/types";
import { apiClient } from "@/api/service";
import {
  CheckCircle2,
  Clock,
  Search,
  Users,
  ShieldCheck,
  AlertTriangle,
  Filter,
  FileText,
} from "lucide-react";

interface LoanApproval {
  id: string;
  applicant: string;
  memberId: string;
  amount: number;
  loanType: string;
  submittedOn: string;
  status: "pending" | "in-review" | "approved" | "rejected";
  riskScore: "low" | "medium" | "high";
  analyst: string;
}

// Real API integration - no mock data

export const LoanApprovals = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [loanApplications, setLoanApplications] = useState<LoanApproval[]>([]);
  const [loading, setLoading] = useState(false);
  const { loans, members, loading: appLoading, refreshData } = useApp();

  // Load real loan applications from API
  useEffect(() => {
    fetchLoanApplications();
  }, []);

  const fetchLoanApplications = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getLoanApplications();
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format
        const transformedApplications = dataArray.map((application: any) => ({
          id: application.id || application._id,
          applicant: application.applicant_name || application.applicant || application.customerName,
          memberId: application.member_id || application.memberId,
          amount: application.loan_amount || application.amount || 0,
          loanType: application.loan_type || application.loanType || 'EMI Loan',
          submittedOn: application.submitted_date || application.submittedOn || new Date().toISOString(),
          status: application.status || 'pending',
          riskScore: application.risk_score || application.riskScore || 'medium',
          analyst: application.analyst || 'System'
        }));
        setLoanApplications(transformedApplications);
      } else {
        setLoanApplications([]);
      }
    } catch (error) {
      console.error('Error fetching loan applications:', error);
      setLoanApplications([]);
      toast({
        title: "Error",
        description: "Failed to load loan applications",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveLoan = async (applicationId: string) => {
    try {
      await apiClient.approveLoanApplication(applicationId, {
        applicationId: applicationId,
        status: 'Approved' as const,
        remarks: 'Approved by admin'
      });
      setLoanApplications(prev => 
        prev.map(app => 
          app.id === applicationId 
            ? { ...app, status: 'approved' as const }
            : app
        )
      );
      toast({
        title: "Loan Approved",
        description: "Loan application has been approved successfully",
      });
      refreshData();
    } catch (error) {
      console.error("Error approving loan:", error);
      toast({
        title: "Error",
        description: "Failed to approve loan application",
        variant: "destructive"
      });
    }
  };

  const handleRejectLoan = async (applicationId: string) => {
    try {
      await apiClient.rejectLoanApplication(applicationId, { reason: 'Rejected by admin' });
      setLoanApplications(prev => 
        prev.map(app => 
          app.id === applicationId 
            ? { ...app, status: 'rejected' as const }
            : app
        )
      );
      toast({
        title: "Loan Rejected",
        description: "Loan application has been rejected",
      });
      refreshData();
    } catch (error) {
      console.error("Error rejecting loan:", error);
      toast({
        title: "Error",
        description: "Failed to reject loan application",
        variant: "destructive"
      });
    }
  };

  const filteredApprovals = useMemo(() => {
    return loanApplications.filter((approval) => {
      const matchesSearch =
        (approval.applicant || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (approval.memberId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (approval.id || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ? true : approval.status === statusFilter;

      const matchesRisk =
        riskFilter === "all" ? true : approval.riskScore === riskFilter;

      return matchesSearch && matchesStatus && matchesRisk;
    });
  }, [searchTerm, statusFilter, riskFilter]);

  const summary = useMemo(() => ({
    pending: loanApplications.filter((item) => item.status === "pending").length,
    inReview: loanApplications.filter((item) => item.status === "in-review").length,
    approved: loanApplications.filter((item) => item.status === "approved").length,
    rejected: loanApplications.filter((item) => item.status === "rejected").length,
  }), [loanApplications]);

  const handleBulkApprove = async () => {
    try {
      // Get all pending applications
      const pendingApplications = loanApplications.filter(app => app.status === 'pending');
      
      if (pendingApplications.length === 0) {
        toast({
          title: "No Pending Applications",
          description: "There are no pending loan applications to approve",
        });
        return;
      }

      // Confirm with user
      const confirmed = window.confirm(`Are you sure you want to approve ${pendingApplications.length} pending loan applications?`);
      if (!confirmed) return;

      // Approve each application
      const approvalPromises = pendingApplications
        .filter(app => app.riskScore === 'low' || app.riskScore === 'medium') // Only auto-approve low/medium risk
        .map(app => 
          apiClient.approveLoanApplication(app.id, {
            applicationId: app.id,
            status: 'Approved',
            approvedAmount: app.amount,
            approvedInterestRate: 10,
            remarks: 'Auto-approved via bulk approval'
          })
        );

      const results = await Promise.allSettled(approvalPromises);
      const successCount = results.filter(r => r.status === 'fulfilled').length;

      toast({
        title: "Bulk Approval Complete",
        description: `Approved ${successCount} loan applications successfully`,
      });

      // Refresh the list
      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Approval Failed",
        description: error.message || "Failed to approve loan applications",
        variant: "destructive",
      });
    }
  };

  const statusBadge = (status: LoanApproval["status"]) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="border-amber-200 text-amber-600">Pending</Badge>;
      case "in-review":
        return <Badge variant="outline" className="border-blue-200 text-blue-600">In Review</Badge>;
      case "approved":
        return <Badge variant="outline" className="border-emerald-200 text-emerald-600">Approved</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return null;
    }
  };

  const riskBadge = (risk: LoanApproval["riskScore"]) => {
    switch (risk) {
      case "low":
        return <Badge className="bg-emerald-500/10 text-emerald-600">Low</Badge>;
      case "medium":
        return <Badge className="bg-amber-500/10 text-amber-600">Medium</Badge>;
      case "high":
        return <Badge className="bg-rose-500/10 text-rose-600">High</Badge>;
      default:
        return null;
    }
  };

  if (appLoading.loans || loading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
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
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Loan Approvals</h1>
          <p className="text-muted-foreground mt-1">
            Review pending EMI loan applications and make approval decisions with confidence.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button variant="outline" className="gap-2" onClick={handleBulkApprove}>
            <CheckCircle2 className="h-4 w-4" />
            Bulk Approve
          </Button>
          <Button variant="outline" className="gap-2">
            <FileText className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border-blue-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{summary.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-sky-500/10 to-cyan-500/10 border-sky-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Review</p>
                <p className="text-2xl font-bold">{summary.inReview}</p>
              </div>
              <Users className="h-8 w-8 text-sky-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Approved Today</p>
                <p className="text-2xl font-bold">{summary.approved}</p>
              </div>
              <ShieldCheck className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-rose-500/10 to-red-500/10 border-rose-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold">{summary.rejected}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-rose-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Applications Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-6">
            <div className="relative lg:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by member, ID, or loan type"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in-review">In Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Risk" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risk Scores</SelectItem>
                  <SelectItem value="low">Low Risk</SelectItem>
                  <SelectItem value="medium">Medium Risk</SelectItem>
                  <SelectItem value="high">High Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Tabs defaultValue="pending">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="in-review">In Review</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>
            {(["pending", "in-review", "approved", "rejected"] as const).map((tabKey) => (
              <TabsContent key={tabKey} value={tabKey} className="mt-4">
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Application ID</TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead>Loan Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Risk</TableHead>
                        <TableHead>Analyst</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredApprovals
                        .filter((approval) => approval.status === tabKey)
                        .map((approval) => (
                          <TableRow key={approval.id}>
                            <TableCell className="font-medium">{approval.id}</TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium">{approval.applicant}</span>
                                <span className="text-xs text-muted-foreground">{approval.memberId}</span>
                              </div>
                            </TableCell>
                            <TableCell>{approval.loanType}</TableCell>
                            <TableCell className="text-right">₹{approval.amount.toLocaleString()}</TableCell>
                            <TableCell>{riskBadge(approval.riskScore)}</TableCell>
                            <TableCell>{approval.analyst}</TableCell>
                            <TableCell>{approval.submittedOn}</TableCell>
                            <TableCell>{statusBadge(approval.status)}</TableCell>
                            <TableCell className="text-right space-x-2">
                              <Button size="sm" variant="outline">Review</Button>
                              {(approval.status === "pending" || approval.status === "in-review") && (
                                <>
                                  <Button size="sm" onClick={() => handleApproveLoan(approval.id)}>Approve</Button>
                                  <Button size="sm" variant="destructive" onClick={() => handleRejectLoan(approval.id)}>Reject</Button>
                                </>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                  {filteredApprovals.filter((approval) => approval.status === tabKey).length === 0 && (
                    <div className="py-12 text-center text-muted-foreground">
                      No applications in this stage right now.
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
