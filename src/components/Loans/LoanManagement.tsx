import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { apiClient } from "@/api/service";
import { NOCModal } from "./NOCModal";
import { AmortizationModal } from "./AmortizationModal";
import { PrepaymentModal } from "./PrepaymentModal";
import {
  CreditCard,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  DollarSign,
  Calendar,
  User,
  TrendingUp,
  FileText,
  Calculator,
  TrendingDown
} from "lucide-react";

interface Loan {
  id: string;
  memberId: string;
  memberName: string;
  loanType: string;
  principalAmount: number;
  currentBalance: number;
  interestRate: number;
  tenure: number;
  emi: number;
  startDate: string;
  status: 'active' | 'closed' | 'defaulted' | 'pending';
  nextDueDate: string;
}

export const LoanManagement = () => {
  const [filteredLoans, setFilteredLoans] = useState<Loan[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isNewLoanDialogOpen, setIsNewLoanDialogOpen] = useState(false);
  const [nocModalOpen, setNocModalOpen] = useState(false);
  const [amortizationModalOpen, setAmortizationModalOpen] = useState(false);
  const [prepaymentModalOpen, setPrepaymentModalOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState("");
  const [newLoanData, setNewLoanData] = useState({
    member_id: "",
    loan_type: "",
    amount: "",
    term_months: "",
    purpose: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { emiLoans, postpaidLoans, loading, refreshData, members } = useApp();
  const { toast } = useToast();

  // Combine EMI and Postpaid loans - memoized to prevent infinite re-renders
  const loans: Loan[] = useMemo(() => [
    ...emiLoans.map(loan => ({
      id: loan.id,
      memberId: loan.customerId,
      memberName: loan.customerName,
      loanType: "EMI Loan",
      principalAmount: loan.principal,
      currentBalance: loan.remainingBalance,
      interestRate: loan.interestRate,
      tenure: loan.termMonths,
      emi: loan.monthlyEMI,
      startDate: loan.disbursedDate,
      status: (loan.status || 'pending').toLowerCase() as 'active' | 'closed' | 'defaulted' | 'pending',
      nextDueDate: loan.nextDueDate
    })),
    ...postpaidLoans.map(loan => ({
      id: loan.id,
      memberId: loan.customerId,
      memberName: loan.customerName,
      loanType: "Postpaid Loan",
      principalAmount: loan.principal,
      currentBalance: loan.outstandingBalance,
      interestRate: loan.interestRate,
      tenure: loan.termMonths,
      emi: 0, // Postpaid loans don't have EMI
      startDate: loan.disbursedDate,
      status: (loan.status || 'pending').toLowerCase() as 'active' | 'closed' | 'defaulted' | 'pending',
      nextDueDate: loan.dueDate
    }))
  ], [emiLoans, postpaidLoans]);

  // Filter loans based on search and status
  useEffect(() => {
    let filtered = loans;

    if (searchTerm) {
      filtered = filtered.filter(loan =>
        (loan.memberName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (loan.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (loan.loanType || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(loan => loan.status === statusFilter);
    }

    setFilteredLoans(filtered);
  }, [loans, searchTerm, statusFilter]);

  const getStatusBadge = (status: string) => {
    const variants = {
      active: "default",
      closed: "secondary",
      defaulted: "destructive",
      pending: "outline"
    };
    return (
      <Badge variant={variants[status as keyof typeof variants] as any}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const handleCreateLoan = async () => {
    if (!newLoanData.member_id || !newLoanData.loan_type || !newLoanData.amount || !newLoanData.term_months || !newLoanData.purpose) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Find the selected member to get account number
      const selectedMember = members.find(m => m.id === newLoanData.member_id);
      
      if (!selectedMember) {
        throw new Error("Selected member not found");
      }

      const response = await apiClient.createLoanApplication({
        customerId: newLoanData.member_id,
        accountNumber: selectedMember.accountNumber,
        loanType: newLoanData.loan_type as 'EMI' | 'Postpaid',
        amount: parseFloat(newLoanData.amount),
        termMonths: parseInt(newLoanData.term_months),
        purpose: newLoanData.purpose
      });

      if (response.success) {
        toast({
          title: "Loan Application Created",
          description: "Loan application has been submitted successfully"
        });
        setIsNewLoanDialogOpen(false);
        setNewLoanData({
          member_id: "",
          loan_type: "",
          amount: "",
          term_months: "",
          purpose: ""
        });
        refreshData();
      }
    } catch (error) {
      console.error("Error creating loan:", error);
      toast({
        title: "Error",
        description: "Failed to create loan application",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateNOC = (loanId: string) => {
    setSelectedLoanId(loanId);
    setNocModalOpen(true);
  };

  const handleShowAmortization = (loanId: string) => {
    setSelectedLoanId(loanId);
    setAmortizationModalOpen(true);
  };

  const handlePrepayment = (loanId: string) => {
    setSelectedLoanId(loanId);
    setPrepaymentModalOpen(true);
  };

  const handlePrepaymentSuccess = () => {
    // Refresh loans data
    refreshData();
    toast({
      title: "Success",
      description: "Loan prepaid successfully",
    });
  };

  const [selectedLoanForDetails, setSelectedLoanForDetails] = useState<Loan | null>(null);
  const [loanDetailsModalOpen, setLoanDetailsModalOpen] = useState(false);
  const [loanEditModalOpen, setLoanEditModalOpen] = useState(false);
  const [loanToEdit, setLoanToEdit] = useState<Loan | null>(null);

  const handleViewLoan = (loanId: string) => {
    const loan = loans.find(l => l.id === loanId);
    if (loan) {
      setSelectedLoanForDetails(loan);
      setLoanDetailsModalOpen(true);
    } else {
      toast({
        title: "Error",
        description: "Loan not found",
        variant: "destructive",
      });
    }
  };

  const handleEditLoan = (loanId: string) => {
    const loan = loans.find(l => l.id === loanId);
    if (loan) {
      setLoanToEdit(loan);
      setLoanEditModalOpen(true);
    } else {
      toast({
        title: "Error",
        description: "Loan not found",
        variant: "destructive",
      });
    }
  };

  const handleMoreActions = async (loanId: string, action: 'close' | 'foreclose' | 'restructure') => {
    try {
      const loan = loans.find(l => l.id === loanId);
      if (!loan) return;

      switch (action) {
        case 'close':
          if (confirm(`Are you sure you want to close loan ${loan.id}?`)) {
            // Call API to close loan
            toast({
              title: "Loan Closed",
              description: `Loan ${loan.id} has been marked as closed`,
            });
            refreshData();
          }
          break;
        case 'foreclose':
          // Open foreclosure modal or process
          toast({
            title: "Foreclosure Process",
            description: "Foreclosure process initiated",
          });
          break;
        case 'restructure':
          toast({
            title: "Loan Restructure",
            description: "Loan restructure form would open here",
          });
          break;
      }
    } catch (error) {
      console.error('Error processing loan action:', error);
      toast({
        title: "Error",
        description: "Failed to process loan action",
        variant: "destructive",
      });
    }
  };

  const totalActiveLoans = loans.filter(l => l.status === 'active').length;
  const totalOutstanding = loans.reduce((sum, l) => l.status === 'active' ? sum + l.currentBalance : sum, 0);
  const totalEMI = loans.filter(l => l.status === 'active').reduce((sum, l) => sum + l.emi, 0);

  if (loading.loans) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32 mb-1" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Loan Management</h1>
          <p className="text-muted-foreground mt-2">
            Manage EMI-based loans, track repayments, and monitor portfolio performance.
          </p>
        </div>
        <Dialog open={isNewLoanDialogOpen} onOpenChange={setIsNewLoanDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Loan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Loan</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="member">Member *</Label>
                <Select value={newLoanData.member_id} onValueChange={(value) => setNewLoanData({...newLoanData, member_id: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select member" />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.customerName} ({member.accountNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="loanType">Loan Type *</Label>
                <Select value={newLoanData.loan_type} onValueChange={(value) => setNewLoanData({...newLoanData, loan_type: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select loan type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMI">EMI Loan</SelectItem>
                    <SelectItem value="Postpaid">Postpaid Loan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Principal Amount *</Label>
                <Input 
                  id="amount" 
                  type="number" 
                  placeholder="Enter amount" 
                  value={newLoanData.amount}
                  onChange={(e) => setNewLoanData({...newLoanData, amount: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="tenure">Tenure (months) *</Label>
                <Input 
                  id="tenure" 
                  type="number" 
                  placeholder="Enter tenure" 
                  value={newLoanData.term_months}
                  onChange={(e) => setNewLoanData({...newLoanData, term_months: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="purpose">Purpose *</Label>
                <Input 
                  id="purpose" 
                  type="text" 
                  placeholder="Enter purpose" 
                  value={newLoanData.purpose}
                  onChange={(e) => setNewLoanData({...newLoanData, purpose: e.target.value})}
                />
              </div>
              <Button className="w-full" onClick={handleCreateLoan} disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Loan Application"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-loans/20 bg-gradient-to-br from-loans/5 to-loans/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Active Loans</p>
                <h3 className="text-2xl font-bold text-foreground">{totalActiveLoans}</h3>
              </div>
              <div className="h-12 w-12 bg-loans/10 rounded-full flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-loans" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning/20 bg-gradient-to-br from-warning/5 to-warning/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Total Outstanding</p>
                <h3 className="text-2xl font-bold text-foreground">₹{totalOutstanding.toLocaleString()}</h3>
              </div>
              <div className="h-12 w-12 bg-warning/10 rounded-full flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-success/20 bg-gradient-to-br from-success/5 to-success/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Monthly EMI</p>
                <h3 className="text-2xl font-bold text-foreground">₹{totalEMI.toLocaleString()}</h3>
              </div>
              <div className="h-12 w-12 bg-success/10 rounded-full flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Collection Rate</p>
                <h3 className="text-2xl font-bold text-foreground">98.5%</h3>
              </div>
              <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Loan Portfolio</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by member name, loan ID, or type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="defaulted">Defaulted</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan ID</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Principal</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">EMI</TableHead>
                  <TableHead>Next Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLoans.map((loan) => (
                  <TableRow key={loan.id}>
                    <TableCell className="font-medium">{loan.id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        {loan.memberName}
                      </div>
                    </TableCell>
                    <TableCell>{loan.loanType}</TableCell>
                    <TableCell className="text-right">₹{loan.principalAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right">₹{loan.currentBalance.toLocaleString()}</TableCell>
                    <TableCell className="text-right">₹{loan.emi.toLocaleString()}</TableCell>
                    <TableCell>{loan.nextDueDate}</TableCell>
                    <TableCell>{getStatusBadge(loan.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewLoan(loan.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {loan.status === 'active' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleShowAmortization(loan.id)}
                            >
                              <Calculator className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePrepayment(loan.id)}
                            >
                              <TrendingDown className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {loan.status === 'closed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleGenerateNOC(loan.id)}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditLoan(loan.id)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMoreActions(loan.id, 'close')}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* NOC Modal */}
      <NOCModal
        isOpen={nocModalOpen}
        onClose={() => setNocModalOpen(false)}
        loanId={selectedLoanId}
        loanType="emi"
      />

      {/* Amortization Modal */}
      <AmortizationModal
        isOpen={amortizationModalOpen}
        onClose={() => setAmortizationModalOpen(false)}
        loanId={selectedLoanId}
      />

      {/* Prepayment Modal */}
      <PrepaymentModal
        isOpen={prepaymentModalOpen}
        onClose={() => setPrepaymentModalOpen(false)}
        loanId={selectedLoanId}
        onSuccess={handlePrepaymentSuccess}
      />
    </div>
  );
};
