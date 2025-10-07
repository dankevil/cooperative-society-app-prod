import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { NOCModal } from "./NOCModal";
import { apiClient } from "@/api/service";
import {
  CreditCard,
  TrendingUp,
  TrendingDown,
  Search,
  Filter,
  CalendarClock,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
} from "lucide-react";

interface PostpaidLoan {
  id: string;
  member: string;
  memberId: string;
  creditLimit: number;
  utilised: number;
  dueThisMonth: number;
  nextBillingDate: string;
  status: "active" | "overdue" | "closed" | "suspended";
  riskLevel: "low" | "medium" | "high";
}

// Real API integration - no mock data

const statusBadge = (status: PostpaidLoan["status"]) => {
  switch (status) {
    case "active":
      return <Badge className="bg-emerald-500/10 text-emerald-600">Active</Badge>;
    case "overdue":
      return <Badge className="bg-rose-500/10 text-rose-600">Overdue</Badge>;
    case "closed":
      return <Badge variant="secondary">Closed</Badge>;
    case "suspended":
      return <Badge variant="outline" className="border-amber-200 text-amber-700">Suspended</Badge>;
    default:
      return null;
  }
};

const riskBadge = (risk: PostpaidLoan["riskLevel"]) => {
  switch (risk) {
    case "low":
      return <Badge className="bg-emerald-500/10 text-emerald-600">Low Risk</Badge>;
    case "medium":
      return <Badge className="bg-amber-500/10 text-amber-600">Medium Risk</Badge>;
    case "high":
      return <Badge className="bg-rose-500/10 text-rose-600">High Risk</Badge>;
    default:
      return null;
  }
};

export const PostpaidLoans = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [nocModalOpen, setNocModalOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState("");
  const [postpaidLoans, setPostpaidLoans] = useState<PostpaidLoan[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { postpaidLoans: appPostpaidLoans, members, loading: appLoading, refreshData } = useApp();

  // Load real postpaid loans from API
  useEffect(() => {
    fetchPostpaidLoans();
  }, []);

  const fetchPostpaidLoans = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getPostpaidLoans();
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format
        const transformedLoans = dataArray.map((loan: any) => ({
          id: loan.id || loan._id,
          member: loan.customer_name || loan.member || loan.memberName,
          memberId: loan.member_id || loan.memberId,
          creditLimit: loan.credit_limit || loan.creditLimit || 0,
          utilised: loan.utilised_amount || loan.utilised || loan.utilisedAmount || 0,
          dueThisMonth: loan.due_amount || loan.dueThisMonth || loan.dueAmount || 0,
          nextBillingDate: loan.next_billing_date || loan.nextBillingDate || new Date().toISOString(),
          status: loan.status || 'active',
          riskLevel: loan.risk_level || loan.riskLevel || 'medium'
        }));
        setPostpaidLoans(transformedLoans);
      } else {
        setPostpaidLoans([]);
      }
    } catch (error) {
      console.error('Error fetching postpaid loans:', error);
      setPostpaidLoans([]);
      toast({
        title: "Error",
        description: "Failed to load postpaid loans",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleIssueCreditLine = async () => {
    try {
      // Filter members who don't have an active credit line
      const eligibleMembers = await apiClient.getMembers({ hasPostpaidLoan: false });
      
      if (!eligibleMembers.data || !Array.isArray(eligibleMembers.data) || eligibleMembers.data.length === 0) {
        toast({
          title: "No Eligible Members",
          description: "All members already have active credit lines",
        });
        return;
      }

      // Show dialog to select member and set credit limit
      const memberId = window.prompt("Enter Member ID for credit line issuance:");
      if (!memberId) return;

      const creditLimit = window.prompt("Enter credit limit amount:");
      if (!creditLimit || isNaN(Number(creditLimit))) {
        toast({
          title: "Invalid Amount",
          description: "Please enter a valid credit limit",
          variant: "destructive",
        });
        return;
      }

      const response = await apiClient.createPostpaidLoan({
        member_id: memberId,
        credit_limit: Number(creditLimit),
        outstanding_balance: 0,
        billing_cycle: 'monthly',
        interest_rate: 2.5,
        status: 'Active'
      });

      if (response.success) {
        toast({
          title: "Credit Line Issued",
          description: `Credit line of ₹${creditLimit} issued successfully`,
        });
        await fetchPostpaidLoans();
      }
    } catch (error: any) {
      toast({
        title: "Issue Failed",
        description: error.message || "Failed to issue credit line",
        variant: "destructive",
      });
    }
  };

  const handleBoostLimits = async () => {
    try {
      const loanId = window.prompt("Enter Loan ID to boost limit:");
      if (!loanId) return;

      const newLimit = window.prompt("Enter new credit limit:");
      if (!newLimit || isNaN(Number(newLimit))) {
        toast({
          title: "Invalid Amount",
          description: "Please enter a valid credit limit",
          variant: "destructive",
        });
        return;
      }

      const response = await apiClient.updatePostpaidLoan(loanId, {
        credit_limit: Number(newLimit)
      });

      if (response.success) {
        toast({
          title: "Limit Boosted",
          description: `Credit limit updated to ₹${newLimit}`,
        });
        await fetchPostpaidLoans();
      }
    } catch (error: any) {
      toast({
        title: "Boost Failed",
        description: error.message || "Failed to boost credit limit",
        variant: "destructive",
      });
    }
  };

  const filteredLoans = useMemo(() => {
    return postpaidLoans.filter((loan) => {
      const matchesSearch =
        (loan.member || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (loan.memberId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (loan.id || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "all" || loan.status === statusFilter;
      const matchesRisk = riskFilter === "all" || loan.riskLevel === riskFilter;

      return matchesSearch && matchesStatus && matchesRisk;
    });
  }, [searchTerm, statusFilter, riskFilter]);

  const handleGenerateNOC = (loanId: string) => {
    setSelectedLoanId(loanId);
    setNocModalOpen(true);
  };

  const summary = useMemo(() => {
    const activeCount = filteredLoans.filter((loan) => loan.status === "active").length;
    const overdueCount = filteredLoans.filter((loan) => loan.status === "overdue").length;
    const totalLimit = filteredLoans.reduce((sum, loan) => sum + loan.creditLimit, 0);
    const totalUtilised = filteredLoans.reduce((sum, loan) => sum + loan.utilised, 0);
    return {
      activeCount,
      overdueCount,
      totalLimit,
      totalUtilised,
      utilisationRate: totalLimit ? Math.round((totalUtilised / totalLimit) * 100) : 0,
    };
  }, [filteredLoans]);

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
          <h1 className="text-3xl font-bold text-foreground">Postpaid Loans Portfolio</h1>
          <p className="text-muted-foreground mt-1">
            Monitor pay-later accounts, credit utilisation, and monthly billing schedules.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button className="gap-2" onClick={handleIssueCreditLine}>
            <CreditCard className="h-4 w-4" />
            Issue Credit Line
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleBoostLimits}>
            <TrendingUp className="h-4 w-4" />
            Boost Limits
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Accounts</p>
                <p className="text-2xl font-bold">{summary.activeCount}</p>
              </div>
              <CreditCard className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-rose-500/10 to-red-500/10 border-rose-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overdue</p>
                <p className="text-2xl font-bold">{summary.overdueCount}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-rose-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Credit Limit</p>
                <p className="text-2xl font-bold">₹{summary.totalLimit.toLocaleString()}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-sky-500/10 to-blue-500/10 border-sky-200/40">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Utilisation Rate</p>
                <p className="text-2xl font-bold">{summary.utilisationRate}%</p>
              </div>
              <ArrowUpRight className="h-8 w-8 text-sky-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Overview</CardTitle>
          <CardDescription>Track credit utilisation and billing cycles across all postpaid customers.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-6">
            <div className="relative lg:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by member, account ID, or billing date"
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
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>

              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Risk" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risk Levels</SelectItem>
                  <SelectItem value="low">Low Risk</SelectItem>
                  <SelectItem value="medium">Medium Risk</SelectItem>
                  <SelectItem value="high">High Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Tabs defaultValue="active">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="overdue">Overdue</TabsTrigger>
              <TabsTrigger value="closed">Closed</TabsTrigger>
              <TabsTrigger value="suspended">Suspended</TabsTrigger>
            </TabsList>
            {(["active", "overdue", "closed", "suspended"] as const).map((tabKey) => (
              <TabsContent key={tabKey} value={tabKey} className="mt-4">
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Account ID</TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead>Credit Limit</TableHead>
                        <TableHead>Utilised</TableHead>
                        <TableHead>Due This Month</TableHead>
                        <TableHead>Next Billing</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Risk</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLoans
                        .filter((loan) => loan.status === tabKey)
                        .map((loan) => (
                          <TableRow key={loan.id}>
                            <TableCell className="font-medium">{loan.id}</TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium">{loan.member}</span>
                                <span className="text-xs text-muted-foreground">{loan.memberId}</span>
                              </div>
                            </TableCell>
                            <TableCell>₹{loan.creditLimit.toLocaleString()}</TableCell>
                            <TableCell>
                              <div className="flex items-center justify-between gap-2">
                                <span>₹{loan.utilised.toLocaleString()}</span>
                                <Badge variant="secondary" className="text-xs">
                                  {Math.round((loan.utilised / loan.creditLimit) * 100)}%
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>₹{loan.dueThisMonth.toLocaleString()}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <CalendarClock className="h-4 w-4 text-blue-500" />
                                {loan.nextBillingDate}
                              </div>
                            </TableCell>
                            <TableCell>{statusBadge(loan.status)}</TableCell>
                            <TableCell>{riskBadge(loan.riskLevel)}</TableCell>
                            <TableCell className="text-right space-x-2">
                              {loan.status === 'closed' ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="gap-1"
                                  onClick={() => handleGenerateNOC(loan.id)}
                                >
                                  <FileText className="h-4 w-4" />
                                  NOC
                                </Button>
                              ) : (
                                <>
                                  <Button size="sm" variant="outline" className="gap-1">
                                    <ArrowUpRight className="h-4 w-4" />
                                    Increase Limit
                                  </Button>
                                  <Button size="sm" variant="secondary" className="gap-1">
                                    <ArrowDownRight className="h-4 w-4" />
                                    Adjust Plan
                                  </Button>
                                </>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                  {filteredLoans.filter((loan) => loan.status === tabKey).length === 0 && (
                    <div className="py-12 text-center text-muted-foreground">
                      No postpaid accounts in this state right now.
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* NOC Modal */}
      <NOCModal
        isOpen={nocModalOpen}
        onClose={() => setNocModalOpen(false)}
        loanId={selectedLoanId}
        loanType="postpaid"
      />
    </div>
  );
};
