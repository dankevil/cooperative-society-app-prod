import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { AdminDashboard } from "@/components/Dashboard/AdminDashboard";
import { MemberDashboard } from "@/components/Dashboard/MemberDashboard";
import { AccountManagement } from "@/components/Accounts/AccountManagement";
import { LoanManagement } from "@/components/Loans/LoanManagement";
import { LoanApprovals } from "@/components/Loans/LoanApprovals";
import { PaymentVerifications } from "@/components/Payments/PaymentVerifications";
import { PostpaidLoans } from "@/components/Loans/PostpaidLoans";
import { TargetsOverview } from "@/components/Dashboard/TargetsOverview";
import { CustomerSatisfaction } from "@/components/Dashboard/CustomerSatisfaction";
import { TopProducts } from "@/components/Dashboard/TopProducts";
import { SalesMapping } from "@/components/Dashboard/SalesMapping";
import { VolumeVsService } from "@/components/Dashboard/VolumeVsService";
import { BetaLabs } from "@/components/Dashboard/BetaLabs";
import { MessagesCenter } from "@/components/Messages/MessagesCenter";
import { NotificationsCenter } from "@/components/Notifications/NotificationsCenter";
import { ComingSoon } from "@/components/Placeholders/ComingSoon";
import { SupportCenter } from "@/components/Support/SupportCenter";
import { TransactionManagement } from "@/components/Transactions/TransactionManagement";
import { ReportsManagement } from "@/components/Reports/ReportsManagement";
import { MonthlyDuesCollections } from "@/components/Dues/MonthlyDuesCollections";
import { MemberRoster } from "@/components/Members/MemberRoster";
import { MyAccount } from "@/components/Members/MyAccount";
import { MyLoans } from "@/components/Members/MyLoans";
import { MakePayment } from "@/components/Members/MakePayment";
import { Profile } from "@/components/Members/Profile";
import { ExpensesManagement } from "@/components/Expenses/ExpensesManagement";
import { SocietySettings } from "@/components/Settings/SocietySettings";
import { InvoiceGeneration } from "@/components/Invoicing/InvoiceGeneration";
import { AccountStatement } from "@/components/Accounts/AccountStatement";
import { DuesReport } from "@/components/Reports/DuesReport";
import { GeneralLedger } from "@/components/Reports/GeneralLedger";
import { SavedInvoices } from "@/components/Invoicing/SavedInvoices";
import { ManagerSettings } from "@/components/Settings/ManagerSettings";
import { ModernAuthForm } from "@/components/Auth/ModernAuthForm";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export const MainLayout = () => {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('dashboard');

  const handleLogin = (role: 'admin' | 'member') => {
    setActiveSection('dashboard');
  };

  const handleLogout = () => {
    logout();
    setActiveSection('dashboard');
  };

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/30">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login form if not authenticated
  if (!isAuthenticated || !user) {
    return <ModernAuthForm onLogin={handleLogin} />;
  }

  const userRole = user.role as 'admin' | 'member';

  const renderContent = () => {
    if (userRole === 'admin') {
      switch (activeSection) {
        case 'dashboard':
          return <AdminDashboard />;
        case 'currentDues':
          return <MonthlyDuesCollections />;
        case 'accounts':
          return <AccountManagement />;
        case 'loans':
          return <LoanManagement />;
        case 'loanApprovals':
          return <LoanApprovals />;
        case 'paymentVerifications':
          return <PaymentVerifications />;
        case 'postpaidLoans':
          return <PostpaidLoans />;
        case 'targets':
          return <TargetsOverview />;
        case 'satisfaction':
          return <CustomerSatisfaction />;
        case 'topProducts':
          return <TopProducts />;
        case 'salesMapping':
          return <SalesMapping />;
        case 'volumeService':
          return <VolumeVsService />;
        case 'messages':
          return <MessagesCenter />;
        case 'notifications':
          return <NotificationsCenter />;
        case 'comingSoon':
          return <ComingSoon title="New Admin Features" description="Exciting capabilities are on the way. Stay tuned!" />;
        case 'betaLabs':
          return <BetaLabs />;
        case 'support':
          return <SupportCenter />;
        case 'transactions':
          return <TransactionManagement />;
        case 'invoicing':
          return <InvoiceGeneration />;
        case 'savedInvoices':
          return <SavedInvoices />;
        case 'expenses':
          return <ExpensesManagement />;
        case 'statement':
          return <AccountStatement />;
        case 'dues':
          return <DuesReport />;
        case 'generalLedger':
          return <GeneralLedger />;
        case 'reports':
          return <ReportsManagement />;
        case 'memberRoster':
          return <MemberRoster />;
        case 'settings':
          return <SocietySettings />;
        case 'managerSettings':
          return <ManagerSettings />;
        default:
          return <AdminDashboard />;
      }
    } else {
      switch (activeSection) {
        case 'dashboard':
          return <MemberDashboard />;
        case 'account':
          return <MyAccount />;
        case 'loans':
          return <MyLoans />;
        case 'payments':
          return <MakePayment />;
        case 'profile':
          return <Profile />;
        case 'announcements':
          return <NotificationsCenter audience="member" />;
        case 'support':
          return <SupportCenter audience="member" />;
        default:
          return <MemberDashboard />;
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/30">
      <Sidebar 
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        userRole={userRole}
      />
      
      <main className={cn(
        "transition-all duration-300 pl-72",
        "min-h-screen p-8"
      )}>
        <div className="max-w-7xl mx-auto">
          <div className="backdrop-blur-sm bg-white/80 rounded-2xl shadow-xl border border-white/20 p-8 min-h-[calc(100vh-4rem)]">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
};