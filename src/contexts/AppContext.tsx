import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  RDAccount,
  EMILoan,
  PostpaidLoan,
  Transaction,
  PaymentSubmission,
  LoanApplication,
  DuesCollection,
  Member,
  DashboardStats
} from '@/types';
import { apiClient } from '@/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';

// Context Types
interface AppContextType {
  // Data
  accounts: RDAccount[];
  emiLoans: EMILoan[];
  postpaidLoans: PostpaidLoan[];
  transactions: Transaction[];
  paymentSubmissions: PaymentSubmission[];
  loanApplications: LoanApplication[];
  duesCollections: DuesCollection[];
  members: Member[];
  dashboardStats: DashboardStats;

  // Combined loan arrays for convenience
  loans: (EMILoan | PostpaidLoan)[];

  // Loading states
  loading: {
    accounts: boolean;
    loans: boolean;
    transactions: boolean;
    reports: boolean;
    members: boolean;
    paymentSubmissions: boolean;
  };

  // Actions
  setAccounts: (accounts: RDAccount[]) => void;
  setEmiLoans: (loans: EMILoan[]) => void;
  setPostpaidLoans: (loans: PostpaidLoan[]) => void;
  setTransactions: (transactions: Transaction[]) => void;
  setPaymentSubmissions: (payments: PaymentSubmission[]) => void;
  setLoanApplications: (applications: LoanApplication[]) => void;
  setDuesCollections: (dues: DuesCollection[]) => void;
  setMembers: (members: Member[]) => void;
  setDashboardStats: (stats: DashboardStats) => void;

  // Utility functions
  refreshData: () => Promise<void>;
  fetchAccounts: () => Promise<void>;
  fetchLoans: () => Promise<void>;
  fetchTransactions: () => Promise<void>;
  exportData: (type: 'accounts' | 'loans' | 'transactions' | 'reports', format: 'csv' | 'excel' | 'pdf') => Promise<void>;
}

// Create Context
const AppContext = createContext<AppContextType | undefined>(undefined);

// Default empty dashboard stats
const getDefaultDashboardStats = (): DashboardStats => ({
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
  overduePayments: 0
});

// Provider Component
interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  
  // State
  const [accounts, setAccounts] = useState<RDAccount[]>([]);
  const [emiLoans, setEmiLoans] = useState<EMILoan[]>([]);
  const [postpaidLoans, setPostpaidLoans] = useState<PostpaidLoan[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentSubmissions, setPaymentSubmissions] = useState<PaymentSubmission[]>([]);
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>([]);
  const [duesCollections, setDuesCollections] = useState<DuesCollection[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>(getDefaultDashboardStats());

  const [loading, setLoading] = useState({
    accounts: false,
    loans: false,
    transactions: false,
    reports: false,
    members: false,
    paymentSubmissions: false
  });

  // Fetch accounts from API
  const fetchAccounts = async () => {
    try {
      setLoading(prev => ({ ...prev, accounts: true }));
      const response = await apiClient.getAccounts();
      
      if (response.success && response.data && Array.isArray(response.data)) {
        const formattedAccounts: RDAccount[] = response.data.map((acc: any) => ({
          id: acc.id,
          accountNumber: acc.account_number,
          customerId: acc.customer_id || '',
          customerName: acc.customer_name,
          phone: acc.phone || '',
          balance: acc.balance,
          monthlyInstallment: acc.monthly_installment,
          status: acc.status,
          openedDate: acc.created_at,
          maturityDate: acc.maturity_date || '',
          nominee: '',
          interestRate: acc.interest_rate || 8.5,
          totalDeposited: acc.total_deposited || 0,
          maturityAmount: acc.maturity_amount || 0
        }));
        setAccounts(formattedAccounts);
      } else {
        console.warn('No accounts data received or invalid format:', response);
        setAccounts([]);
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
      setAccounts([]);
    } finally {
      setLoading(prev => ({ ...prev, accounts: false }));
    }
  };

  // Fetch loans from API
  const fetchLoans = async () => {
    try {
      setLoading(prev => ({ ...prev, loans: true }));
      
      // Fetch EMI loans
      const emiResponse = await apiClient.getEmiLoans();
      if (emiResponse.success && emiResponse.data && Array.isArray(emiResponse.data)) {
        const formattedEmiLoans: EMILoan[] = emiResponse.data.map((loan: any) => ({
          id: loan.id,
          loanId: loan.loan_number,
          customerId: loan.member_id,
          customerName: loan.customer_name || '',
          accountNumber: loan.account_number || '',
          principal: loan.principal_amount,
          interestRate: loan.interest_rate,
          termMonths: loan.term_months,
          monthlyEMI: loan.monthly_emi,
          totalAmount: loan.total_amount,
          disbursedDate: loan.disbursed_date,
          status: loan.status,
          remainingBalance: loan.outstanding_balance,
          purpose: loan.purpose || '',
          nextDueDate: loan.next_due_date || '',
          paymentHistory: [],
          amortizationSchedule: []
        }));
        setEmiLoans(formattedEmiLoans);
      } else {
        console.warn('No EMI loans data received or invalid format:', emiResponse);
        setEmiLoans([]);
      }

      // Fetch postpaid loans
      const postpaidResponse = await apiClient.getPostpaidLoans();
      if (postpaidResponse.success && postpaidResponse.data && Array.isArray(postpaidResponse.data)) {
        const formattedPostpaidLoans: PostpaidLoan[] = postpaidResponse.data.map((loan: any) => ({
          id: loan.id,
          loanId: loan.loan_number,
          customerId: loan.member_id,
          customerName: loan.customer_name || '',
          accountNumber: loan.account_number || '',
          principal: loan.principal_amount,
          interestRate: loan.interest_rate,
          termMonths: loan.term_months,
          outstandingBalance: loan.outstanding_balance,
          totalAmount: loan.total_amount,
          disbursedDate: loan.disbursed_date,
          status: loan.status,
          dueDate: loan.due_date,
          purpose: loan.purpose || '',
          paymentHistory: []
        }));
        setPostpaidLoans(formattedPostpaidLoans);
      } else {
        console.warn('No postpaid loans data received or invalid format:', postpaidResponse);
        setPostpaidLoans([]);
      }

      // Fetch loan applications
      const applicationsResponse = await apiClient.getLoanApplications();
      if (applicationsResponse.success && applicationsResponse.data && Array.isArray(applicationsResponse.data)) {
        setLoanApplications(applicationsResponse.data);
      } else {
        console.warn('No loan applications data received or invalid format:', applicationsResponse);
        setLoanApplications([]);
      }
    } catch (error) {
      console.error('Error fetching loans:', error);
      setEmiLoans([]);
      setPostpaidLoans([]);
      setLoanApplications([]);
    } finally {
      setLoading(prev => ({ ...prev, loans: false }));
    }
  };

  // Fetch transactions from API
  const fetchTransactions = async () => {
    try {
      setLoading(prev => ({ ...prev, transactions: true }));
      const response = await apiClient.getTransactions();
      
      if (response.success && response.data && Array.isArray(response.data)) {
        setTransactions(response.data);
      } else {
        console.warn('No transactions data received or invalid format:', response);
        setTransactions([]);
      }

      // Fetch payment submissions
      const paymentsResponse = await apiClient.getPaymentSubmissions();
      if (paymentsResponse.success && paymentsResponse.data && Array.isArray(paymentsResponse.data)) {
        setPaymentSubmissions(paymentsResponse.data);
      } else {
        console.warn('No payment submissions data received or invalid format:', paymentsResponse);
        setPaymentSubmissions([]);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setTransactions([]);
      setPaymentSubmissions([]);
    } finally {
      setLoading(prev => ({ ...prev, transactions: false }));
    }
  };

  // Fetch dashboard stats
  const fetchDashboardStats = async () => {
    try {
      const response = await apiClient.getDashboardStats();
      if (response.success && response.data) {
        setDashboardStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  // Fetch members
  const fetchMembers = async () => {
    try {
      const response = await apiClient.getMembers();
      if (response.success && response.data && Array.isArray(response.data)) {
        setMembers(response.data);
      } else {
        console.warn('No members data received or invalid format:', response);
        setMembers([]);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
      setMembers([]);
    }
  };

  // Initialize data on mount only after authentication is complete
  useEffect(() => {
    const initializeData = async () => {
      // Only fetch data if user is authenticated
      if (!isAuthenticated || authLoading) {
        return;
      }

      await Promise.all([
        fetchDashboardStats(),
        fetchAccounts(),
        fetchLoans(),
        fetchTransactions(),
        fetchMembers()
      ]);
    };

    initializeData();
  }, [isAuthenticated, authLoading]);

  // Refresh all data
  const refreshData = async () => {
    setLoading({ accounts: true, loans: true, transactions: true, reports: true, members: true, paymentSubmissions: true });
    
    try {
      await Promise.all([
        fetchDashboardStats(),
        fetchAccounts(),
        fetchLoans(),
        fetchTransactions(),
        fetchMembers()
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setLoading({ accounts: false, loans: false, transactions: false, reports: false, members: false, paymentSubmissions: false });
    }
  };

  // Export data function
  const exportData = async (
    type: 'accounts' | 'loans' | 'transactions' | 'reports',
    format: 'csv' | 'excel' | 'pdf'
  ) => {
    try {
      const response = await apiClient.exportData(type, format);
      if (response.success && response.data?.downloadUrl) {
        // Trigger download
        window.open(response.data.downloadUrl, '_blank');
      }
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  // Context value
  const contextValue: AppContextType = {
    // Data
    accounts,
    emiLoans,
    postpaidLoans,
    transactions,
    paymentSubmissions,
    loanApplications,
    duesCollections,
    members,
    dashboardStats,

    // Combined loan arrays for convenience
    loans: [...emiLoans, ...postpaidLoans],

    // Loading states
    loading,

    // Actions
    setAccounts,
    setEmiLoans,
    setPostpaidLoans,
    setTransactions,
    setPaymentSubmissions,
    setLoanApplications,
    setDuesCollections,
    setMembers,
    setDashboardStats,

    // Utility functions
    refreshData,
    fetchAccounts,
    fetchLoans,
    fetchTransactions,
    exportData
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook to use the context
export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

// Export context for advanced use cases
export { AppContext };
