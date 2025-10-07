import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  CreditCard,
  Calendar,
  DollarSign,
  TrendingUp,
  Eye,
  Calculator,
  FileText,
  AlertTriangle,
  CheckCircle
} from "lucide-react";
import { apiClient } from "@/api";

interface MemberLoan {
  id: string;
  loanId: string;
  type: 'EMI' | 'Postpaid';
  principal: number;
  interestRate: number;
  termMonths: number;
  monthlyEMI?: number;
  outstandingBalance: number;
  disbursedDate: string;
  status: 'Active' | 'Completed' | 'Defaulted' | 'Foreclosed';
  purpose: string;
  nextDueDate?: string;
  payments: Array<{
    id: string;
    amount: number;
    date: string;
    type: string;
  }>;
}

export const MyLoans = () => {
  const [loans, setLoans] = useState<MemberLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchMemberLoans();
  }, []);

  const fetchMemberLoans = async () => {
    try {
      setLoading(true);

      // In real implementation, fetch member's loans
      // const response = await apiClient.getMyLoans();

      // Fetch real loan data from API
      const response = await fetch('/api/v1/members/my-loans', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setLoans(data.data);
        }
      }
    } catch (error) {
      console.error("Error fetching member loans:", error);
      toast({
        title: "Error",
        description: "Failed to load loan information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      'Active': 'default',
      'Completed': 'secondary',
      'Defaulted': 'destructive',
      'Foreclosed': 'outline'
    };
    return (
      <Badge variant={variants[status as keyof typeof variants] as any}>
        {status}
      </Badge>
    );
  };

  const getProgressPercentage = (loan: MemberLoan) => {
    if (loan.type === 'EMI') {
      const totalPaid = loan.principal - loan.outstandingBalance;
      return (totalPaid / loan.principal) * 100;
    } else {
      // For postpaid, show utilization
      return 0; // Would calculate based on actual usage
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Loans</h1>
          <p className="text-muted-foreground mt-2">
            Manage your loans, view payment schedules, and track progress
          </p>
        </div>
      </div>

      {/* Loan Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-loans/10">
                <CreditCard className="h-6 w-6 text-loans" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Loans</p>
                <p className="text-2xl font-bold">{loans.filter(l => l.status === 'Active').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10">
                <DollarSign className="h-6 w-6 text-danger" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Outstanding</p>
                <p className="text-2xl font-bold">
                  ₹{loans.reduce((sum, l) => sum + l.outstandingBalance, 0).toLocaleString()}
                </p>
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
                <p className="text-sm text-muted-foreground">Monthly EMI</p>
                <p className="text-2xl font-bold">
                  ₹{loans.filter(l => l.type === 'EMI' && l.status === 'Active')
                    .reduce((sum, l) => sum + (l.monthlyEMI || 0), 0).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Loans List */}
      <div className="space-y-6">
        {loans.length > 0 ? (
          loans.map((loan) => (
            <Card key={loan.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5" />
                    {loan.loanId}
                    <Badge variant={loan.type === 'EMI' ? 'default' : 'secondary'}>
                      {loan.type} Loan
                    </Badge>
                    {getStatusBadge(loan.status)}
                  </CardTitle>
                  <div className="flex gap-2">
                    {loan.status === 'Active' && (
                      <Button variant="outline" size="sm">
                        <Calculator className="h-4 w-4 mr-2" />
                        Schedule
                      </Button>
                    )}
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4 mr-2" />
                      Details
                    </Button>
                    {loan.status === 'Active' && (
                      <Button size="sm">
                        <DollarSign className="h-4 w-4 mr-2" />
                        Pay EMI
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Loan Overview */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Principal Amount</p>
                    <p className="text-lg font-semibold">₹{loan.principal.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Outstanding Balance</p>
                    <p className={`text-lg font-semibold ${
                      loan.outstandingBalance > 0 ? 'text-danger' : 'text-success'
                    }`}>
                      ₹{loan.outstandingBalance.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Interest Rate</p>
                    <p className="text-lg font-semibold">{loan.interestRate}% p.a.</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Term</p>
                    <p className="text-lg font-semibold">{loan.termMonths} months</p>
                  </div>
                </div>

                {/* Progress Bar for EMI loans */}
                {loan.type === 'EMI' && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Payment Progress</span>
                      <span>{Math.round(getProgressPercentage(loan))}%</span>
                    </div>
                    <Progress value={getProgressPercentage(loan)} className="h-2" />
                  </div>
                )}

                {/* Loan Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Disbursed Date</p>
                        <p className="font-medium">
                          {new Date(loan.disbursedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Purpose</p>
                        <p className="font-medium">{loan.purpose}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {loan.nextDueDate && (
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Next Due Date</p>
                          <p className="font-medium">
                            {new Date(loan.nextDueDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    )}

                    {loan.monthlyEMI && (
                      <div className="flex items-center gap-3">
                        <DollarSign className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Monthly EMI</p>
                          <p className="font-medium">₹{loan.monthlyEMI.toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Payments */}
                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-3">Recent Payments</h4>
                  <div className="space-y-2">
                    {loan.payments.slice(0, 3).map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-success/10 flex items-center justify-center">
                            <CheckCircle className="h-4 w-4 text-success" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{payment.type} Payment</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(payment.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <p className="font-semibold text-success">
                          +₹{payment.amount.toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Loans Found</h3>
              <p className="text-muted-foreground">
                You don't have any active loans at the moment
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

