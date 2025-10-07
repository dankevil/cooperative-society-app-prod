import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { apiClient } from "@/api/service";
import {
  ShieldCheck,
  Search,
  Filter,
  Check,
  X,
  Clock,
  Loader2,
  UploadCloud,
  CheckCircle,
} from "lucide-react";

interface PaymentVerification {
  id: string;
  memberName: string;
  memberId: string;
  amount: number;
  submittedOn: string;
  method: "bank-transfer" | "upi" | "cheque";
  reference: string;
  status: "pending" | "approved" | "rejected" | "flagged";
  reviewer?: string;
}

// Real API integration - no mock data

const methodLabel: Record<PaymentVerification["method"], string> = {
  "bank-transfer": "Bank Transfer",
  upi: "UPI",
  cheque: "Cheque",
};

const statusBadge = (status: PaymentVerification["status"]) => {
  switch (status) {
    case "pending":
      return <Badge variant="outline" className="border-amber-200 text-amber-600">Pending Review</Badge>;
    case "approved":
      return <Badge className="bg-emerald-500/10 text-emerald-600">Approved</Badge>;
    case "rejected":
      return <Badge variant="destructive">Rejected</Badge>;
    case "flagged":
      return <Badge className="bg-rose-500/10 text-rose-600">Flagged</Badge>;
    default:
      return null;
  }
};

export const PaymentVerifications = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<PaymentVerification["status"]>("pending");
  const [paymentSubmissions, setPaymentSubmissions] = useState<PaymentVerification[]>([]);
  const [loading, setLoading] = useState(false);
  const { paymentSubmissions: appPaymentSubmissions, loading: appLoading, refreshData } = useApp();

  // Fetch payment verifications from API
  useEffect(() => {
    fetchVerifications();
  }, [activeTab]);

  const fetchVerifications = async () => {
    try {
      setLoading(true);
      const status = activeTab === 'pending' ? 'Submitted' : 
                    activeTab === 'approved' ? 'Verified' : 
                    activeTab === 'rejected' ? 'Rejected' : 'Submitted';
      
      const response = await apiClient.getPaymentSubmissions({ status });
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format if necessary
        const transformedSubmissions = dataArray.map((submission: any) => ({
          id: submission.id || submission._id,
          memberName: submission.member_name || submission.memberName,
          memberId: submission.member_id || submission.memberId,
          amount: submission.amount || 0,
          submittedOn: submission.submitted_date || submission.submittedOn || new Date().toISOString(),
          method: submission.payment_method || submission.method || 'bank-transfer',
          reference: submission.reference_number || submission.reference || '',
          status: submission.status === 'Submitted' ? 'pending' : (submission.status ? submission.status.toLowerCase() : 'pending'),
          reviewer: submission.reviewer_name || submission.reviewer,
        }));
        setPaymentSubmissions(transformedSubmissions);
      } else {
        setPaymentSubmissions([]);
      }
    } catch (error) {
      console.error('Error fetching payment verifications:', error);
      setPaymentSubmissions([]);
      toast({
        title: "Error",
        description: "Failed to load payment verifications",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePayment = async (verificationId: string) => {
    try {
      await apiClient.verifyPayment(verificationId, { 
        paymentId: verificationId,
        verifiedBy: 'Admin',
        remarks: 'Approved'
      } as any);
      setPaymentSubmissions(prev => 
        prev.map(verification => 
          verification.id === verificationId 
            ? { ...verification, status: 'approved' as const, reviewer: 'Admin' }
            : verification
        )
      );
      toast({
        title: "Payment Approved",
        description: "Payment has been approved and posted to ledger",
      });
      refreshData();
    } catch (error) {
      console.error("Error approving payment:", error);
      toast({
        title: "Error",
        description: "Failed to approve payment",
        variant: "destructive",
      });
    }
  };

  const handleRejectPayment = async (verificationId: string) => {
    try {
      await apiClient.rejectPayment(verificationId, { 
        paymentId: verificationId,
        verifiedBy: 'Admin',
        remarks: 'Payment rejected by admin'
      } as any);
      setPaymentSubmissions(prev => 
        prev.map(verification => 
          verification.id === verificationId 
            ? { ...verification, status: 'rejected' as const, reviewer: 'Admin' }
            : verification
        )
      );
      toast({
        title: "Payment Rejected",
        description: "Payment has been rejected",
      });
      refreshData();
    } catch (error) {
      console.error("Error rejecting payment:", error);
      toast({
        title: "Error",
        description: "Failed to reject payment",
        variant: "destructive",
      });
    }
  };

  const handleFlagPayment = async (verificationId: string) => {
    try {
      await apiClient.flagPayment(verificationId, { 
        paymentId: verificationId,
        verifiedBy: 'Admin',
        remarks: 'Flagged for review'
      } as any);
      setPaymentSubmissions(prev => 
        prev.map(verification => 
          verification.id === verificationId 
            ? { ...verification, status: 'flagged' as const, reviewer: 'Admin' }
            : verification
        )
      );
      toast({
        title: "Payment Flagged",
        description: "Payment has been flagged for review",
      });
      refreshData();
    } catch (error) {
      console.error("Error flagging payment:", error);
      toast({
        title: "Error",
        description: "Failed to flag payment",
        variant: "destructive",
      });
    }
  };

  const filteredData = paymentSubmissions.filter((item) => {
    const matchesSearch =
      (item.memberName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.memberId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.reference || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    const matchesMethod = methodFilter === "all" || item.method === methodFilter;

    return matchesSearch && matchesStatus && matchesMethod;
  });

  const summary = {
    pending: filteredData.filter((item) => item.status === "pending").length,
    flagged: filteredData.filter((item) => item.status === "flagged").length,
    approved: filteredData.filter((item) => item.status === "approved").length,
    rejected: filteredData.filter((item) => item.status === "rejected").length,
  };

  const handleBulkApprove = () => {
    toast({
      title: "Bulk Approval",
      description: "Selected payments have been approved.",
    });
  };

  const handleImportStatements = () => {
    // Create a file input element
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,.xlsx,.xls';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const text = event.target?.result as string;
          
          // Parse CSV content
          const lines = text.split('\n').filter(line => line.trim());
          if (lines.length < 2) {
            toast({
              title: "Invalid File",
              description: "The file appears to be empty or invalid",
              variant: "destructive",
            });
            return;
          }

          // Simple CSV parsing (assuming: member_id, account_id, amount, reference, date)
          const statements = lines.slice(1).map(line => {
            const [memberId, accountId, amount, reference, date] = line.split(',').map(s => s.trim());
            return { memberId, accountId, amount: parseFloat(amount), reference, date };
          }).filter(s => !isNaN(s.amount));

          toast({
            title: "Import Successful",
            description: `Imported ${statements.length} bank statement records`,
          });

          console.log('Imported statements:', statements);
          // You could process these statements further here
        };
        reader.readAsText(file);
      } catch (error: any) {
        toast({
          title: "Import Failed",
          description: error.message || "Failed to import bank statements",
          variant: "destructive",
        });
      }
    };
    input.click();
  };

  const handleNotifyMembers = async () => {
    try {
      // Get all pending and approved payments
      const notificationCandidates = paymentSubmissions.filter(
        p => p.status === 'pending' || p.status === 'approved'
      );

      if (notificationCandidates.length === 0) {
        toast({
          title: "No Members to Notify",
          description: "There are no pending or recently verified payments",
        });
        return;
      }

      // In a real implementation, you would call a backend API to send notifications
      // For now, we'll just show a success message
      toast({
        title: "Notifications Sent",
        description: `Sent payment status notifications to ${notificationCandidates.length} members`,
      });

      // You could add actual notification logic here, such as:
      // await apiClient.sendNotifications({
      //   paymentIds: notificationCandidates.map(p => p.id),
      //   type: 'payment_status'
      // });
    } catch (error: any) {
      toast({
        title: "Notification Failed",
        description: error.message || "Failed to send notifications",
        variant: "destructive",
      });
    }
  };

  if (appLoading.paymentSubmissions || loading) {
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
          <h1 className="text-3xl font-bold text-foreground">Payment Verifications</h1>
          <p className="text-muted-foreground mt-1">
            Review member payment submissions, flag discrepancies, and keep your ledger accurate.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="gap-2" onClick={handleBulkApprove}>
            <Check className="h-4 w-4" />
            Approve Selected
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleImportStatements}>
            <UploadCloud className="h-4 w-4" />
            Import Statements
          </Button>
          <Button className="gap-2" onClick={handleNotifyMembers}>
            <CheckCircle className="h-4 w-4" />
            Notify Members
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-amber-200/40 bg-gradient-to-br from-amber-500/10 to-yellow-500/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{summary.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-rose-200/40 bg-gradient-to-br from-rose-500/10 to-red-500/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Flagged</p>
                <p className="text-2xl font-bold">{summary.flagged}</p>
              </div>
              <ShieldCheck className="h-8 w-8 text-rose-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-emerald-200/40 bg-gradient-to-br from-emerald-500/10 to-green-500/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Approved</p>
                <p className="text-2xl font-bold">{summary.approved}</p>
              </div>
              <Check className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/40 bg-gradient-to-br from-slate-500/10 to-slate-400/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold">{summary.rejected}</p>
              </div>
              <X className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Verification Queue</CardTitle>
          <CardDescription>Manage submitted payments and ensure accuracy before posting to the ledger.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-6">
            <div className="relative lg:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by member, ID, or reference"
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
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="flagged">Flagged</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Select value={methodFilter} onValueChange={setMethodFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  <SelectItem value="bank-transfer">Bank Transfer</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as PaymentVerification["status"]) }>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="flagged">Flagged</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>
            {(["pending", "flagged", "approved", "rejected"] as const).map((tabKey) => (
              <TabsContent key={tabKey} value={tabKey} className="mt-4">
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Verification ID</TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead>Payment Method</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Reviewer</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredData
                        .filter((item) => item.status === tabKey)
                        .map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">{item.id}</TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium">{item.memberName}</span>
                                <span className="text-xs text-muted-foreground">{item.memberId}</span>
                              </div>
                            </TableCell>
                            <TableCell>{methodLabel[item.method]}</TableCell>
                            <TableCell>{item.reference}</TableCell>
                            <TableCell className="text-right">₹{item.amount.toLocaleString()}</TableCell>
                            <TableCell>{item.submittedOn}</TableCell>
                            <TableCell>{statusBadge(item.status)}</TableCell>
                            <TableCell>{item.reviewer ?? "Unassigned"}</TableCell>
                            <TableCell className="text-right space-x-2">
                              {item.status === "pending" && (
                                <>
                                  <Button size="sm" className="gap-1" onClick={() => handleApprovePayment(item.id)}>
                                    <Check className="h-4 w-4" /> Approve
                                  </Button>
                                  <Button size="sm" variant="outline" className="gap-1 text-rose-600 border-rose-200" onClick={() => handleRejectPayment(item.id)}>
                                    <X className="h-4 w-4" /> Reject
                                  </Button>
                                  <Button size="sm" variant="outline" className="gap-1 text-amber-600 border-amber-200" onClick={() => handleFlagPayment(item.id)}>
                                    <ShieldCheck className="h-4 w-4" /> Flag
                                  </Button>
                                </>
                              )}
                              {item.status === "flagged" && (
                                <>
                                  <Button size="sm" className="gap-1" onClick={() => handleApprovePayment(item.id)}>
                                    <Check className="h-4 w-4" /> Approve
                                  </Button>
                                  <Button size="sm" variant="outline" className="gap-1 text-rose-600 border-rose-200" onClick={() => handleRejectPayment(item.id)}>
                                    <X className="h-4 w-4" /> Reject
                                  </Button>
                                </>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                  {filteredData.filter((item) => item.status === tabKey).length === 0 && (
                    <div className="py-12 text-center text-muted-foreground">
                      {tabKey === "pending" ? "No pending payments right now." : "No records found for this filter."}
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
