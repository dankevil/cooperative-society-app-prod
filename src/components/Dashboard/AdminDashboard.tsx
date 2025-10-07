import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { StatCard } from "./StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  Wallet,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  PlusCircle,
  Eye,
} from "lucide-react";
import { apiClient } from "@/api";

interface DashboardStats {
  totalAccounts: number;
  activeAccounts: number;
  totalRDBalance: number;
  loansOutstanding: number;
  totalLoansDisbursed: number;
  postpaidLoansOutstanding: number;
  availableCapital: number;
  interestCollected: number;
  totalExpenses: number;
  netProfit: number;
  pendingApprovals: number;
  overduePayments: number;
  recentActivities: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
    amount?: number;
    customerName?: string;
  }>;
  pendingItems: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    priority: string;
  }>;
}

export const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getDashboardStats();

      if (response.success) {
        setDashboardData(response.data);
      } else {
        throw new Error(response.error || 'Failed to fetch dashboard data');
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please try again.",
        variant: "destructive",
      });

      // Set fallback data to prevent blank dashboard
      setDashboardData({
        totalAccounts: 0,
        activeAccounts: 0,
        totalRDBalance: 0,
        loansOutstanding: 0,
        totalLoansDisbursed: 0,
        postpaidLoansOutstanding: 0,
        availableCapital: 0,
        interestCollected: 0,
        totalExpenses: 0,
        netProfit: 0,
        pendingApprovals: 0,
        overduePayments: 0,
        recentActivities: [],
        pendingItems: []
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewReports = () => {
    navigate('/reports');
  };

  const [quickActionsMenuOpen, setQuickActionsMenuOpen] = useState(false);

  const handleQuickAction = (action: string) => {
    setQuickActionsMenuOpen(false);
    
    switch (action) {
      case 'new-member':
        navigate('memberRoster'); // Assuming navigate is available from context
        toast({
          title: "Add New Member",
          description: "Opening member registration form",
        });
        break;
      case 'new-loan':
        navigate('loans');
        toast({
          title: "New Loan Application",
          description: "Opening loan application form",
        });
        break;
      case 'deposit':
        navigate('accounts');
        toast({
          title: "Make Deposit",
          description: "Opening deposit form",
        });
        break;
      case 'withdrawal':
        navigate('accounts');
        toast({
          title: "Process Withdrawal",
          description: "Opening withdrawal form",
        });
        break;
      case 'expense':
        navigate('expenses');
        toast({
          title: "Record Expense",
          description: "Opening expense entry form",
        });
        break;
      case 'report':
        navigate('reports');
        toast({
          title: "Generate Report",
          description: "Opening reports section",
        });
        break;
      default:
        break;
    }
  };

  const handleReviewPendingItem = (itemId: string) => {
    // Navigate to the appropriate review page based on item type
    const pendingItem = dashboardData?.pendingItems?.find(item => item.id === itemId);
    
    if (!pendingItem) return;

    // Determine where to navigate based on item priority/type
    if (pendingItem.priority === 'high') {
      // High priority items are usually loan approvals
      navigate('loanApprovals');
    } else if (pendingItem.priority === 'medium') {
      // Medium priority might be payment verifications
      navigate('paymentVerifications');
    } else {
      // Low priority - general pending tasks
      navigate('dashboard');
    }

    toast({
      title: "Opening Item",
      description: `Navigating to review: ${pendingItem.description}`,
    });
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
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
          <Button onClick={fetchDashboardData}>Retry</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-2">
            Welcome back! Here's what's happening with your cooperative society today.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={handleViewReports}>
            <Eye className="h-4 w-4" />
            View Reports
          </Button>
          <Button className="gap-2" onClick={() => handleQuickAction('new-member')}>
            <PlusCircle className="h-4 w-4" />
            Quick Actions
          </Button>
        </div>
      </div>


      {/* Financial Stats Grid - Matching NEW.HTML structure */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Total Accounts"
          value={dashboardData.totalAccounts}
          icon={Users}
          type="neutral"
          description="Total member accounts"
        />
        <StatCard
          title="Total RD Balances"
          value={dashboardData.totalRDBalance}
          icon={Wallet}
          type="positive"
          description="Current member deposits"
        />
        <StatCard
          title="Loans Outstanding"
          value={dashboardData.loansOutstanding}
          icon={CreditCard}
          type="warning"
          description="Active loan balances"
        />
        <StatCard
          title="Total Loans Disbursed"
          value={dashboardData.totalLoansDisbursed}
          icon={TrendingUp}
          type="neutral"
          description="All disbursed loans"
        />
        <StatCard
          title="Postpaid Loans Outstanding"
          value={dashboardData.postpaidLoansOutstanding}
          icon={CreditCard}
          type="warning"
          description="Active postpaid balances"
        />
        <StatCard
          title="Available Capital"
          value={dashboardData.availableCapital}
          icon={Wallet}
          type="positive"
          description="Funds available for loans"
        />
      </div>

      {/* Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Recent Activities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.recentActivities.length > 0 ? (
                dashboardData.recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                    <div className={`h-2 w-2 rounded-full ${
                      activity.type === 'account' ? 'bg-accounts' : 
                      activity.type === 'loan' ? 'bg-loans' : 'bg-transactions'
                    }`} />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.description}</p>
                      <p className="text-xs text-muted-foreground">{activity.timestamp}</p>
                    </div>
                    {activity.amount && (
                      <div className="text-sm font-medium text-muted-foreground">
                        ₹{activity.amount.toLocaleString()}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  No recent activities
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Pending Approvals
              <span className="ml-auto bg-warning/10 text-warning text-xs px-2 py-1 rounded-full">
                {dashboardData.pendingItems.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData.pendingItems.length > 0 ? (
                dashboardData.pendingItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-warning/5 border border-warning/20">
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        item.priority === 'high' ? 'bg-red-100 text-red-700' :
                        item.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {item.priority}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 px-3"
                        onClick={() => handleReviewPendingItem(item.id)}
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  No pending approvals
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};