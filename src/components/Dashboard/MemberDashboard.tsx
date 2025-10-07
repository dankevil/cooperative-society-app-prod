import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import {
  Users,
  Wallet,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  Calendar,
  Clock,
} from "lucide-react";

interface MemberDashboardData {
  accountBalance: number;
  monthlyInstallment: number;
  activeLoans: number;
  totalLoanAmount: number;
  nextPaymentDate: string;
  nextPaymentAmount: number;
  overduePayments: number;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    date: string;
    description: string;
  }>;
  upcomingPayments: Array<{
    id: string;
    type: string;
    amount: number;
    dueDate: string;
    description: string;
  }>;
}

export const MemberDashboard = () => {
  const [dashboardData, setDashboardData] = useState<MemberDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { accounts, emiLoans, postpaidLoans, transactions } = useApp();

  useEffect(() => {
    fetchMemberDashboard();
  }, []);

  const fetchMemberDashboard = async () => {
    try {
      setLoading(true);

      // Fetch real member dashboard data from API
      const response = await fetch('/api/v1/members/dashboard', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setDashboardData(data.data);
          return;
        }
      }
      
      // Fallback to AppContext if API fails
      
      // Get first account for demo purposes (in real app, would use authenticated user's account)
      const memberAccount = accounts[0];
      const memberLoans = [...emiLoans, ...postpaidLoans];
      const memberTransactions = transactions.slice(0, 5);

      if (memberAccount) {
        const memberData: MemberDashboardData = {
          accountBalance: memberAccount.balance,
          monthlyInstallment: memberAccount.monthlyInstallment,
          activeLoans: memberLoans.filter(loan => loan.status === 'Active').length,
          totalLoanAmount: memberLoans.filter(loan => loan.status === 'Active')
            .reduce((sum, loan) => sum + ('remainingBalance' in loan ? loan.remainingBalance : loan.outstandingBalance), 0),
          nextPaymentDate: (() => {
            const activeLoan = memberLoans.find(loan => loan.status === 'Active');
            if (activeLoan && 'nextDueDate' in activeLoan) return activeLoan.nextDueDate;
            if (activeLoan && 'dueDate' in activeLoan) return activeLoan.dueDate;
            return '';
          })(),
          nextPaymentAmount: (() => {
            const activeLoan = memberLoans.find(loan => loan.status === 'Active' && 'monthlyEMI' in loan);
            return activeLoan && 'monthlyEMI' in activeLoan ? activeLoan.monthlyEMI : 0;
          })(),
          overduePayments: 0, // Calculate based on due dates
          recentTransactions: memberTransactions.map(transaction => ({
            id: transaction.id,
            type: transaction.type,
            amount: transaction.amount,
            date: transaction.date,
            description: transaction.description || `${transaction.type} transaction`
          })),
          upcomingPayments: memberLoans.filter(loan => loan.status === 'Active').map(loan => ({
            id: loan.id,
            type: 'EMI',
            amount: 'monthlyEMI' in loan ? loan.monthlyEMI : 0,
            dueDate: 'nextDueDate' in loan ? loan.nextDueDate : loan.dueDate,
            description: `Loan EMI Payment - ${loan.loanId}`
          }))
        };

        setDashboardData(memberData);
      } else {
        throw new Error('No member data found');
      }
    } catch (error) {
      console.error("Error fetching member dashboard:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please try again.",
        variant: "destructive",
      });
      
      // Set fallback data to prevent blank dashboard
      setDashboardData({
        accountBalance: 0,
        monthlyInstallment: 0,
        activeLoans: 0,
        totalLoanAmount: 0,
        nextPaymentDate: '',
        nextPaymentAmount: 0,
        overduePayments: 0,
        recentTransactions: [],
        upcomingPayments: []
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
          <Button onClick={fetchMemberDashboard}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Welcome back! Here's your account overview and recent activity.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <Calendar className="h-4 w-4" />
            Schedule Payment
          </Button>
          <Button className="gap-2">
            <Wallet className="h-4 w-4" />
            Make Payment
          </Button>
        </div>
      </div>

      {/* Account Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Account Balance</p>
                <p className="text-2xl font-bold">₹{dashboardData.accountBalance.toLocaleString()}</p>
                <p className="text-xs text-green-600">RD Account</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Wallet className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Monthly Installment</p>
                <p className="text-2xl font-bold">₹{dashboardData.monthlyInstallment.toLocaleString()}</p>
                <p className="text-xs text-blue-600">RD Contribution</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Loans</p>
                <p className="text-2xl font-bold">{dashboardData.activeLoans}</p>
                <p className="text-xs text-orange-600">₹{dashboardData.totalLoanAmount.toLocaleString()} outstanding</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Next Payment</p>
                <p className="text-2xl font-bold">₹{dashboardData.nextPaymentAmount.toLocaleString()}</p>
                <p className="text-xs text-purple-600">Due: {new Date(dashboardData.nextPaymentDate).toLocaleDateString()}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Transactions */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-semibold">Recent Transactions</CardTitle>
                <p className="text-sm text-muted-foreground">Your latest account activity</p>
              </div>
              <Button variant="outline" size="sm">
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.recentTransactions.length > 0 ? (
                dashboardData.recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <Wallet className="h-4 w-4 text-blue-600" />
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
                        transaction.type === 'RD_DEPOSIT' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'RD_DEPOSIT' ? '+' : '-'}₹{transaction.amount.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">{transaction.type}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Wallet className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No recent transactions</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Payments */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-semibold">Upcoming Payments</CardTitle>
                <p className="text-sm text-muted-foreground">Scheduled payments and dues</p>
              </div>
              <Button variant="outline" size="sm">
                Schedule
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.upcomingPayments.length > 0 ? (
                dashboardData.upcomingPayments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center">
                        <Calendar className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="font-medium">{payment.description}</p>
                        <p className="text-sm text-muted-foreground">
                          Due: {new Date(payment.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-orange-600">
                        ₹{payment.amount.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">{payment.type}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No upcoming payments</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button className="h-20 flex flex-col gap-2" variant="outline">
              <Wallet className="h-6 w-6" />
              <span>Make Payment</span>
            </Button>
            <Button className="h-20 flex flex-col gap-2" variant="outline">
              <CreditCard className="h-6 w-6" />
              <span>Apply for Loan</span>
            </Button>
            <Button className="h-20 flex flex-col gap-2" variant="outline">
              <Users className="h-6 w-6" />
              <span>Contact Support</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
