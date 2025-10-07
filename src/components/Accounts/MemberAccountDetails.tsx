import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/api";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";

interface AccountInfo {
  id: string;
  customer_name: string;
  account_number: string;
  account_type: string;
  status: "active" | "inactive" | "closed";
  opening_date: string;
  current_balance: number;
  monthly_installment: number;
  total_deposited: number;
  total_withdrawals: number;
}

interface LoanInfo {
  loan_number: string;
  loan_type: "EMI" | "Postpaid";
  principal_amount: number;
  outstanding_balance: number;
  monthly_emi?: number;
  interest_rate: number;
  term_months: number;
  disbursement_date: string;
  status: "active" | "completed" | "defaulted";
}

interface TransactionHistory {
  transaction_number: string;
  transaction_date: string;
  description: string;
  transaction_type: "CREDIT" | "DEBIT";
  amount: number;
  balance_after: number;
}

interface MemberAccountDetailsData {
  account_info: AccountInfo;
  loan_info: LoanInfo[];
  transaction_history: TransactionHistory[];
}

const transactionTypeBadge = (type: "CREDIT" | "DEBIT") => {
  if (type === "CREDIT") {
    return <Badge className="bg-emerald-500/10 text-emerald-600">Credit</Badge>;
  } else {
    return <Badge variant="destructive">Debit</Badge>;
  }
};

export const MemberAccountDetails = () => {
  const { toast } = useToast();
  const [accountData, setAccountData] = useState<MemberAccountDetailsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAccountDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      // This assumes an API endpoint for fetching the current member's account details
      // For now, using a placeholder endpoint. This would be dynamically fetched based on logged-in user.
      const response = await apiClient.getMemberAccountDetails(); 
      if (response.success) {
        setAccountData(response.data);
      } else {
        setError(response.message || "Failed to fetch account details");
        toast({
          title: "Error",
          description: response.message || "Failed to fetch account details",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountDetails();
  }, []);

  if (loading) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-muted-foreground">Loading Account Details...</h2>
        <p className="text-muted-foreground mt-2">Please wait while we fetch your financial information.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-destructive">Error Loading Account Details</h2>
        <p className="text-destructive mt-2">{error}</p>
        <p className="text-muted-foreground mt-2">Please try again later or contact support.</p>
      </div>
    );
  }

  if (!accountData || !accountData.account_info) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-muted-foreground">No Account Data Found</h2>
        <p className="text-muted-foreground mt-2">It looks like your account information is not available.</p>
        <p className="text-muted-foreground mt-2">Please ensure you are logged in correctly or contact support.</p>
      </div>
    );
  }

  const { account_info, loan_info, transaction_history } = accountData;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Account Details</h1>
          <p className="text-muted-foreground mt-1">
            View your account summary, loan status, and transaction history.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
          <CardDescription>Overview of your primary savings/RD account.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Account Name</p>
              <p className="font-medium">{account_info.customer_name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Account Number</p>
              <p className="font-medium">{account_info.account_number}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Account Type</p>
              <p className="font-medium">{account_info.account_type}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge className={account_info.status === "active" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}>
                {account_info.status}
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Opening Date</p>
              <p className="font-medium">{format(new Date(account_info.opening_date), "PPP")}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Current Balance</p>
              <p className="font-medium text-2xl">₹{account_info.current_balance.toLocaleString()}</p>
            </div>
            {account_info.monthly_installment > 0 && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Monthly Installment</p>
                <p className="font-medium">₹{account_info.monthly_installment.toLocaleString()}</p>
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total Deposited</p>
              <p className="font-medium">₹{account_info.total_deposited.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total Withdrawals</p>
              <p className="font-medium">₹{account_info.total_withdrawals.toLocaleString()}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Loans</CardTitle>
          <CardDescription>Overview of your active and completed loans.</CardDescription>
        </CardHeader>
        <CardContent>
          {loan_info.length === 0 ? (
            <p className="text-muted-foreground">No loan information available.</p>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loan #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Principal</TableHead>
                    <TableHead>Outstanding</TableHead>
                    <TableHead>EMI</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Disbursement Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loan_info.map((loan) => (
                    <TableRow key={loan.loan_number}>
                      <TableCell className="font-medium">{loan.loan_number}</TableCell>
                      <TableCell>{loan.loan_type}</TableCell>
                      <TableCell>₹{loan.principal_amount.toLocaleString()}</TableCell>
                      <TableCell>₹{loan.outstanding_balance.toLocaleString()}</TableCell>
                      <TableCell>{loan.monthly_emi ? `₹${loan.monthly_emi.toLocaleString()}` : "N/A"}</TableCell>
                      <TableCell>
                        <Badge className={loan.status === "active" ? "bg-blue-500/10 text-blue-600" : loan.status === "completed" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}>
                          {loan.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(loan.disbursement_date), "PPP")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>Your recent account activities.</CardDescription>
        </CardHeader>
        <CardContent>
          {transaction_history.length === 0 ? (
            <p className="text-muted-foreground">No transaction history available.</p>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Transaction #</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Balance After</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transaction_history.map((tx) => (
                    <TableRow key={tx.transaction_number}>
                      <TableCell>{format(new Date(tx.transaction_date), "PPP")}</TableCell>
                      <TableCell className="font-medium">{tx.transaction_number}</TableCell>
                      <TableCell>{tx.description}</TableCell>
                      <TableCell>{transactionTypeBadge(tx.transaction_type)}</TableCell>
                      <TableCell className="text-right">₹{tx.amount.toLocaleString()}</TableCell>
                      <TableCell className="text-right">₹{tx.balance_after.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
