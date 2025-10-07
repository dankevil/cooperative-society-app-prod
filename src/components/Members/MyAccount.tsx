import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  User,
  Phone,
  MapPin,
  CreditCard,
  Calendar,
  Wallet,
  TrendingUp,
  Receipt,
  Edit,
  Download
} from "lucide-react";
import { apiClient } from "@/api";

interface MemberAccount {
  id: string;
  accountNumber: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  dateOfBirth?: string;
  aadhar?: string;
  pan?: string;
  nominee: string;
  nomineeRelation: string;
  status: string;
  balance: number;
  monthlyInstallment: number;
  openedDate: string;
  maturityDate?: string;
  interestRate: number;
  totalDeposited: number;
  maturityAmount?: number;
  photo?: string;
}

interface AccountTransaction {
  id: string;
  date: string;
  type: string;
  amount: number;
  description: string;
  status: string;
}

export const MyAccount = () => {
  const [account, setAccount] = useState<MemberAccount | null>(null);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchAccountDetails();
  }, []);

  const fetchAccountDetails = async () => {
    try {
      setLoading(true);

      // In real implementation, fetch member's own account
      // const response = await apiClient.getMyAccount();

      // Fetch real account data from API
      const response = await fetch('/api/v1/members/my-account', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setAccount(data.data.account);
          setTransactions(data.data.transactions);
        }
      }
    } catch (error) {
      console.error("Error fetching account details:", error);
      toast({
        title: "Error",
        description: "Failed to load account details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Account Found</h3>
          <p className="text-muted-foreground">Unable to load your account details</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Account</h1>
          <p className="text-muted-foreground mt-2">
            Complete overview of your RD account and transaction history
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <Edit className="h-4 w-4" />
            Edit Profile
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Download Statement
          </Button>
          <Button className="gap-2">
            <Receipt className="h-4 w-4" />
            View Statement
          </Button>
        </div>
      </div>

      {/* Account Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Wallet className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Current Balance</p>
                <p className="text-2xl font-bold">₹{account.balance.toLocaleString()}</p>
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
                <p className="text-sm text-muted-foreground">Monthly Installment</p>
                <p className="text-2xl font-bold">₹{account.monthlyInstallment.toLocaleString()}</p>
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
                <p className="text-sm text-muted-foreground">Maturity Amount</p>
                <p className="text-2xl font-bold">₹{account.maturityAmount?.toLocaleString() || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Account Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {account.photo && (
              <div className="flex justify-center mb-4">
                <img
                  src={account.photo}
                  alt={account.customerName}
                  className="w-20 h-20 rounded-full object-cover border-4 border-border"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{account.customerName}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{account.phone}</p>
                </div>
              </div>

              {account.email && (
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{account.email}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Address</p>
                  <p className="font-medium">{account.address}</p>
                </div>
              </div>

              {account.dateOfBirth && (
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Date of Birth</p>
                    <p className="font-medium">
                      {new Date(account.dateOfBirth).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Account Number</p>
                <p className="font-mono font-medium">{account.accountNumber}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Status</p>
                  <Badge variant={account.status === 'Active' ? 'default' : 'secondary'}>
                    {account.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Interest Rate</p>
                  <p className="font-medium">{account.interestRate}% p.a.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Opened Date</p>
                  <p className="font-medium">
                    {new Date(account.openedDate).toLocaleDateString()}
                  </p>
                </div>
                {account.maturityDate && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Maturity Date</p>
                    <p className="font-medium">
                      {new Date(account.maturityDate).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Total Deposited</p>
                    <p className="font-medium">₹{account.totalDeposited.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Monthly Installment</p>
                    <p className="font-medium">₹{account.monthlyInstallment.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Nominee Information */}
      <Card>
        <CardHeader>
          <CardTitle>Nominee Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Nominee Name</p>
              <p className="font-medium">{account.nominee}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Relation</p>
              <p className="font-medium">{account.nomineeRelation}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Government ID */}
      <Card>
        <CardHeader>
          <CardTitle>Government Identification</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {account.aadhar && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">Aadhar Number</p>
                <p className="font-mono font-medium">{account.aadhar}</p>
              </div>
            )}
            {account.pan && (
              <div>
                <p className="text-sm text-muted-foreground mb-1">PAN Number</p>
                <p className="font-mono font-medium">{account.pan}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {transactions.length > 0 ? (
              transactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                      transaction.type === 'Deposit' ? 'bg-success/10' : 'bg-danger/10'
                    }`}>
                      {transaction.type === 'Deposit' ? (
                        <TrendingUp className="h-5 w-5 text-success" />
                      ) : (
                        <TrendingUp className="h-5 w-5 text-danger rotate-180" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{transaction.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(transaction.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${
                      transaction.type === 'Deposit' ? 'text-success' : 'text-danger'
                    }`}>
                      {transaction.type === 'Deposit' ? '+' : '-'}₹{transaction.amount.toLocaleString()}
                    </p>
                    <Badge variant={transaction.status === 'Completed' ? 'default' : 'secondary'}>
                      {transaction.status}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No transactions found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

