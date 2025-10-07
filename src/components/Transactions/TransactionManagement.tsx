import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { apiClient } from "@/api/service";
import {
  Plus,
  Receipt,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  Filter,
  Calendar,
  ArrowUpDown,
  FileText,
  Calculator
} from "lucide-react";
import { Transaction, PaymentSubmission } from "@/types";
import { PaymentModal } from "./PaymentModal";
import { VoidTransactionModal } from "./VoidTransactionModal";

interface TransactionDetails {
  id: string;
  transactionId: string;
  customerName: string;
  accountNumber: string;
  type: string;
  amount: number;
  date: string;
  description: string;
  status: string;
  paymentMode?: string;
}

// Real API integration - no mock data

export const TransactionManagement = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentSubmissions, setPaymentSubmissions] = useState<PaymentSubmission[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<PaymentSubmission | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<{
    id: string;
    name: string;
    accountNumber: string;
  } | null>(null);
  const [transactionToVoid, setTransactionToVoid] = useState<TransactionDetails | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { transactions: appTransactions, paymentSubmissions: appPaymentSubmissions, loading: appLoading, refreshData } = useApp();

  // Load real transaction data from API
  useEffect(() => {
    fetchTransactions();
    fetchPaymentSubmissions();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getTransactions();
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format
        const transformedTransactions = dataArray.map((txn: any) => ({
          id: txn.id || txn._id,
          transactionId: txn.transaction_number || txn.transactionId || txn.id,
          customerId: txn.member_id || txn.customerId,
          customerName: txn.customer_name || txn.customerName,
          accountNumber: txn.account_number || txn.accountNumber,
          type: txn.reference_type || txn.type || 'General',
          amount: txn.amount || 0,
          date: txn.transaction_date || txn.date || new Date().toISOString(),
          description: txn.description || '',
          status: txn.status || 'Pending',
          verifiedBy: txn.verified_by || txn.verifiedBy,
          verifiedAt: txn.verified_at || txn.verifiedAt || txn.created_at
        }));
        setTransactions(transformedTransactions);
      } else {
        setTransactions([]);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setTransactions([]);
      toast({
        title: "Error",
        description: "Failed to load transactions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentSubmissions = async () => {
    try {
      const response = await apiClient.getPaymentSubmissions();
      
      if (response.success && response.data) {
        // Handle both response.data and response.data.data formats
        const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
        
        // Transform backend data to frontend format
        const transformedSubmissions = dataArray.map((submission: any) => ({
          id: submission.id || submission._id,
          customerId: submission.member_id || submission.customerId,
          customerName: submission.customer_name || submission.customerName,
          type: submission.payment_type || submission.type,
          amount: submission.amount || 0,
          submittedDate: submission.submitted_date || submission.submittedDate || new Date().toISOString(),
          paymentProof: submission.payment_proof || submission.paymentProof || [],
          bankDetails: submission.bank_details || submission.bankDetails,
          status: submission.status || 'Submitted',
          verifiedBy: submission.verified_by || submission.verifiedBy,
          verifiedAt: submission.verified_at || submission.verifiedAt,
          remarks: submission.remarks || ''
        }));
        setPaymentSubmissions(transformedSubmissions);
      } else {
        setPaymentSubmissions([]);
      }
    } catch (error) {
      console.error('Error fetching payment submissions:', error);
      setPaymentSubmissions([]);
      toast({
        title: "Error",
        description: "Failed to load payment submissions",
        variant: "destructive",
      });
    }
  };

  const handleExportTransactions = () => {
    try {
      const csvContent = [
        ['Transaction ID', 'Customer Name', 'Account Number', 'Type', 'Amount', 'Date', 'Status', 'Description'],
        ...transactions.map(transaction => [
          transaction.transactionId,
          transaction.customerName,
          transaction.accountNumber,
          transaction.type,
          transaction.amount,
          transaction.date,
          transaction.status,
          transaction.description
        ])
      ].map(row => row.join(',')).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: "Transactions have been exported successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export transactions",
        variant: "destructive",
      });
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch =
      (transaction.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.transactionId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.accountNumber || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" || (transaction.status || '').toLowerCase() === statusFilter;
    const matchesType = typeFilter === "all" || (transaction.type || '').toLowerCase() === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const handleRecordPayment = (customerId: string, customerName: string, accountNumber: string) => {
    setSelectedCustomer({ id: customerId, name: customerName, accountNumber });
    setPaymentModalOpen(true);
  };

  const handleVoidTransaction = (transaction: Transaction) => {
    const transactionDetails: TransactionDetails = {
      id: transaction.id,
      transactionId: transaction.transactionId,
      customerName: transaction.customerName,
      accountNumber: transaction.accountNumber,
      type: transaction.type,
      amount: transaction.amount,
      date: transaction.date,
      description: transaction.description,
      status: transaction.status,
      paymentMode: transaction.paymentMode
    };

    setTransactionToVoid(transactionDetails);
    setVoidModalOpen(true);
  };

  const handleVoidSuccess = () => {
    // Refresh transactions data
    console.log('Transaction voided successfully, refresh data');
  };

  const pendingPayments = paymentSubmissions.filter(payment => payment.status === "Submitted").length;
  const totalTransactionValue = transactions
    .filter(t => t.status === "Completed")
    .reduce((sum, t) => sum + t.amount, 0);

  const verifyPayment = (paymentId: string) => {
    setPaymentSubmissions(paymentSubmissions.map(payment =>
      payment.id === paymentId
        ? {
            ...payment,
            status: "Verified",
            verifiedBy: "Admin",
            verifiedAt: new Date().toISOString()
          }
        : payment
    ));
  };

  const rejectPayment = (paymentId: string, remarks: string) => {
    setPaymentSubmissions(paymentSubmissions.map(payment =>
      payment.id === paymentId
        ? {
            ...payment,
            status: "Rejected",
            verifiedBy: "Admin",
            verifiedAt: new Date().toISOString(),
            remarks
          }
        : payment
    ));
  };

  const createTransaction = (payment: PaymentSubmission) => {
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      transactionId: `TXN${Date.now()}`,
      customerId: payment.customerId,
      customerName: payment.customerName,
      accountNumber: "", // This should be fetched from account data
      type: payment.type === "RD Installment" ? "Deposit" :
            payment.type === "Loan EMI" ? "Loan Repayment" : "Deposit",
      amount: payment.amount,
      date: payment.submittedDate,
      description: `${payment.type} - ${payment.bankDetails.transactionId}`,
      status: "Completed",
      verifiedBy: "Admin",
      verifiedAt: new Date().toISOString()
    };

    setTransactions([newTransaction, ...transactions]);
  };

  const handlePaymentVerification = (paymentId: string, action: 'verify' | 'reject', remarks?: string) => {
    if (action === 'verify') {
      const payment = paymentSubmissions.find(p => p.id === paymentId);
      if (payment) {
        createTransaction(payment);
        verifyPayment(paymentId);
      }
    } else {
      rejectPayment(paymentId, remarks || "Payment rejected");
    }
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'Deposit': return 'success';
      case 'Withdrawal': return 'danger';
      case 'Loan Disbursement': return 'primary';
      case 'Loan Repayment': return 'accounts';
      case 'Interest Credit': return 'loans';
      case 'Fee': return 'warning';
      default: return 'muted';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'default';
      case 'Pending': return 'warning';
      case 'Failed': return 'destructive';
      case 'Reversed': return 'secondary';
      default: return 'secondary';
    }
  };

  if (appLoading.transactions || loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
          <h1 className="text-3xl font-bold text-foreground">Transaction Management</h1>
          <p className="text-muted-foreground mt-2">
            Process transactions, verify payments, and manage financial records
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExportTransactions}>
            <Download className="h-4 w-4" />
            Export Transactions
          </Button>
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => {
              // For demo purposes, use the first customer
              const firstCustomer = transactions[0];
              if (firstCustomer) {
                handleRecordPayment(firstCustomer.customerId, firstCustomer.customerName, firstCustomer.accountNumber);
              }
            }}
          >
            <Calculator className="h-4 w-4" />
            Record Payment
          </Button>
          <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Record Transaction
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Record New Transaction</DialogTitle>
              </DialogHeader>
              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                try {
                  const memberId = formData.get('member_id') as string;
                  const response = await apiClient.createTransaction({
                    customerId: memberId,
                    accountNumber: memberId,
                    type: formData.get('transaction_type') as any,
                    amount: parseFloat(formData.get('amount') as string),
                    description: formData.get('description') as string,
                    referenceId: formData.get('reference_id') as string || undefined,
                    metadata: {
                      payment_method: formData.get('payment_method') as string
                    }
                  });
                  
                  if (response.success) {
                    toast({
                      title: "Transaction Recorded",
                      description: "Transaction has been recorded successfully",
                    });
                    fetchTransactions();
                    (e.target as HTMLFormElement).reset();
                  }
                } catch (error: any) {
                  toast({
                    title: "Recording Failed",
                    description: error.message || "Failed to record transaction",
                    variant: "destructive",
                  });
                }
              }} className="space-y-4 p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="member_id">Member/Account ID</Label>
                    <Input id="member_id" name="member_id" placeholder="Enter member or account ID" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="transaction_type">Transaction Type</Label>
                    <Select name="transaction_type" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Deposit">Deposit</SelectItem>
                        <SelectItem value="Withdrawal">Withdrawal</SelectItem>
                        <SelectItem value="Loan Disbursement">Loan Disbursement</SelectItem>
                        <SelectItem value="Loan Repayment">Loan Repayment</SelectItem>
                        <SelectItem value="Interest Credit">Interest Credit</SelectItem>
                        <SelectItem value="Fee">Fee</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount</Label>
                    <Input id="amount" name="amount" type="number" step="0.01" placeholder="0.00" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payment_method">Payment Method</Label>
                    <Select name="payment_method" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Cash">Cash</SelectItem>
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                        <SelectItem value="Cheque">Cheque</SelectItem>
                        <SelectItem value="UPI">UPI</SelectItem>
                        <SelectItem value="Card">Card</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="description">Description</Label>
                    <Input id="description" name="description" placeholder="Transaction details" required />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="reference_id">Reference ID (Optional)</Label>
                    <Input id="reference_id" name="reference_id" placeholder="Transaction/Cheque/UTR number" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="submit">Record Transaction</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-transactions/10">
                <Receipt className="h-6 w-6 text-transactions" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Transactions</p>
                <p className="text-2xl font-bold">{transactions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <ArrowUpDown className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold">₹{totalTransactionValue.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
                <AlertTriangle className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending Payments</p>
                <p className="text-2xl font-bold">{pendingPayments}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Completed Today</p>
                <p className="text-2xl font-bold">
                  {transactions.filter(t => t.date === new Date().toISOString().split('T')[0]).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="transactions" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="transactions">All Transactions</TabsTrigger>
          <TabsTrigger value="payments">Payment Verification</TabsTrigger>
          <TabsTrigger value="reports">Transaction Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="p-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by customer name, transaction ID, or account number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="deposit">Deposit</SelectItem>
                    <SelectItem value="withdrawal">Withdrawal</SelectItem>
                    <SelectItem value="loan disbursement">Loan Disbursement</SelectItem>
                    <SelectItem value="loan repayment">Loan Repayment</SelectItem>
                    <SelectItem value="interest credit">Interest Credit</SelectItem>
                    <SelectItem value="fee">Fee</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="reversed">Reversed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Transactions Table */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Transaction ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-mono">{transaction.transactionId}</TableCell>
                        <TableCell>{transaction.customerName}</TableCell>
                        <TableCell>{transaction.accountNumber}</TableCell>
                        <TableCell>
                          <Badge variant={getTransactionTypeColor(transaction.type) as any}>
                            {transaction.type}
                          </Badge>
                        </TableCell>
                        <TableCell className={`font-semibold ${
                          transaction.type === 'Deposit' || transaction.type === 'Loan Repayment' || transaction.type === 'Interest Credit'
                            ? 'text-success' : 'text-danger'
                        }`}>
                          {transaction.type === 'Deposit' || transaction.type === 'Loan Repayment' || transaction.type === 'Interest Credit'
                            ? '+' : '-'}₹{transaction.amount.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>{transaction.date}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusColor(transaction.status) as any}>
                            {transaction.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedTransaction(transaction)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {transaction.status === 'Completed' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-danger hover:bg-danger hover:text-danger-foreground"
                                onClick={() => handleVoidTransaction(transaction)}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            )}
                            {transaction.status === 'Pending' && (
                              <Button size="sm" className="bg-success hover:bg-success-hover">
                                <CheckCircle className="h-4 w-4" />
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
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment Verification Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payment ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Submitted Date</TableHead>
                      <TableHead>Bank Details</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentSubmissions.filter(payment => payment.status === "Submitted").map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono">{payment.id}</TableCell>
                        <TableCell>{payment.customerName}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {payment.type}
                          </Badge>
                        </TableCell>
                        <TableCell>₹{payment.amount.toLocaleString('en-IN')}</TableCell>
                        <TableCell>{payment.submittedDate}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{payment.bankDetails.bankName}</div>
                            <div className="text-muted-foreground">{payment.bankDetails.transactionId}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="warning">
                            {payment.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handlePaymentVerification(payment.id, 'verify')}
                              className="bg-success hover:bg-success-hover"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handlePaymentVerification(payment.id, 'reject', 'Invalid payment details')}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedPayment(payment)}
                            >
                              <Eye className="h-4 w-4" />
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

          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payment ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Verified By</TableHead>
                      <TableHead>Verified Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentSubmissions.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono">{payment.id}</TableCell>
                        <TableCell>{payment.customerName}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {payment.type}
                          </Badge>
                        </TableCell>
                        <TableCell>₹{payment.amount.toLocaleString('en-IN')}</TableCell>
                        <TableCell>
                          <Badge variant={
                            payment.status === 'Verified' ? 'default' :
                            payment.status === 'Rejected' ? 'destructive' : 'warning'
                          }>
                            {payment.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{payment.verifiedBy || '-'}</TableCell>
                        <TableCell>{payment.verifiedAt ? new Date(payment.verifiedAt).toLocaleDateString() : '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Daily Transaction Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Transactions:</span>
                    <span className="font-semibold">{transactions.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Value:</span>
                    <span className="font-semibold">₹{totalTransactionValue.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Successful:</span>
                    <span className="font-semibold text-success">
                      {transactions.filter(t => t.status === 'Completed').length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pending:</span>
                    <span className="font-semibold text-warning">
                      {transactions.filter(t => t.status === 'Pending').length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Transaction Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['Deposit', 'Withdrawal', 'Loan Disbursement', 'Loan Repayment', 'Interest Credit', 'Fee'].map(type => {
                    const count = transactions.filter(t => t.type === type).length;
                    const total = transactions.filter(t => t.type === type).reduce((sum, t) => sum + t.amount, 0);
                    return (
                      <div key={type} className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full bg-${getTransactionTypeColor(type)}`} />
                          <span className="text-sm">{type}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">{count}</div>
                          <div className="text-xs text-muted-foreground">₹{total.toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Transaction Detail Dialog */}
      {selectedTransaction && (
        <Dialog open={!!selectedTransaction} onOpenChange={() => setSelectedTransaction(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Transaction Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Transaction ID</Label>
                  <div className="font-mono">{selectedTransaction.transactionId}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Date</Label>
                  <div>{selectedTransaction.date}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Customer</Label>
                  <div>{selectedTransaction.customerName}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Account</Label>
                  <div>{selectedTransaction.accountNumber}</div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Type</Label>
                  <Badge variant={getTransactionTypeColor(selectedTransaction.type) as any}>
                    {selectedTransaction.type}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Status</Label>
                  <Badge variant={getStatusColor(selectedTransaction.status) as any}>
                    {selectedTransaction.status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Amount</Label>
                  <div className={`font-semibold ${
                    selectedTransaction.type === 'Deposit' || selectedTransaction.type === 'Loan Repayment' || selectedTransaction.type === 'Interest Credit'
                      ? 'text-success' : 'text-danger'
                  }`}>
                    {selectedTransaction.type === 'Deposit' || selectedTransaction.type === 'Loan Repayment' || selectedTransaction.type === 'Interest Credit'
                      ? '+' : '-'}₹{selectedTransaction.amount.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Verified By</Label>
                  <div>{selectedTransaction.verifiedBy || '-'}</div>
                </div>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Description</Label>
                <div className="mt-1 p-3 bg-muted rounded-md">{selectedTransaction.description}</div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Payment Modal */}
      {selectedCustomer && (
        <PaymentModal
          isOpen={paymentModalOpen}
          onClose={() => {
            setPaymentModalOpen(false);
            setSelectedCustomer(null);
          }}
          customerId={selectedCustomer.id}
          customerName={selectedCustomer.name}
          accountNumber={selectedCustomer.accountNumber}
        />
      )}

      {/* Void Transaction Modal */}
      <VoidTransactionModal
        isOpen={voidModalOpen}
        onClose={() => {
          setVoidModalOpen(false);
          setTransactionToVoid(null);
        }}
        transaction={transactionToVoid}
        onSuccess={handleVoidSuccess}
      />
    </div>
  );
};
