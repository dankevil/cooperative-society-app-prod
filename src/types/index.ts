// Cooperative Society Management System Types
// Based on NEW.HTML requirements and sample data structure

export interface Member {
  id: string;
  customerId: string;
  name: string;
  phone: string;
  address: string;
  aadhar?: string;
  pan?: string;
  photo?: string;
  email?: string;
  dateOfBirth?: string;
  nominee?: string;
  nomineeRelation?: string;
  isActive: boolean;
  joinedDate: string;
  // Additional properties for compatibility
  customer_name?: string;
  customerName?: string;
  account_number?: string;
  accountNumber?: string;
  created_at?: string;
}

export interface RDAccount {
  id: string;
  accountNumber: string;
  customerId: string;
  customerName: string;
  phone: string;
  balance: number;
  monthlyInstallment: number;
  status: 'Active' | 'Closed' | 'Matured';
  openedDate: string;
  maturityDate: string;
  nominee: string;
  interestRate: number;
  totalDeposited: number;
  maturityAmount: number;
}

export interface EMILoan {
  id: string;
  loanId: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  principal: number;
  interestRate: number;
  termMonths: number;
  monthlyEMI: number;
  totalAmount: number;
  disbursedDate: string;
  status: 'Active' | 'Completed' | 'Defaulted' | 'Closed';
  remainingBalance: number;
  purpose: string;
  nextDueDate: string;
  paymentHistory: EMIPayment[];
  amortizationSchedule: EMISchedule[];
}

export interface EMISchedule {
  installmentNumber: number;
  dueDate: string;
  principalAmount: number;
  interestAmount: number;
  totalAmount: number;
  remainingBalance: number;
  status: 'Pending' | 'Paid' | 'Overdue';
}

export interface EMIPayment {
  id: string;
  loanId: string;
  installmentNumber: number;
  amount: number;
  paidDate: string;
  paymentMethod: string;
  status: 'Paid' | 'Partial' | 'Bounced';
  receipt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface PostpaidLoan {
  id: string;
  loanId: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  principal: number;
  interestRate: number;
  termMonths: number;
  outstandingBalance: number;
  totalAmount: number;
  disbursedDate: string;
  status: 'Active' | 'Overdue' | 'Settled' | 'Written Off';
  dueDate: string;
  purpose: string;
  collateral?: string;
  paymentHistory: PostpaidPayment[];
  // Additional properties for compatibility
  loanAmount?: number;
  monthlyEMI?: number;
}

export interface PostpaidPayment {
  id: string;
  loanId: string;
  amount: number;
  paidDate: string;
  paymentMethod: string;
  status: 'Paid' | 'Partial' | 'Bounced';
  receipt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface Transaction {
  id: string;
  transactionId: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  type: 'Deposit' | 'Withdrawal' | 'Loan Disbursement' | 'Loan Repayment' | 'Interest Credit' | 'Fee';
  amount: number;
  date: string;
  description: string;
  status: 'Completed' | 'Pending' | 'Failed' | 'Reversed';
  referenceId?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  paymentMode?: string;
}

export interface PaymentSubmission {
  id: string;
  customerId: string;
  customerName: string;
  type: 'RD Installment' | 'Loan EMI' | 'Postpaid Payment' | 'Additional Deposit';
  amount: number;
  submittedDate: string;
  paymentProof: string[];
  bankDetails: {
    bankName: string;
    accountNumber: string;
    transactionId: string;
    transactionDate: string;
  };
  status: 'Submitted' | 'Verified' | 'Rejected' | 'Processing';
  verifiedBy?: string;
  verifiedAt?: string;
  remarks?: string;
}

export interface LoanApplication {
  id: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  loanType: 'EMI' | 'Postpaid';
  amount: number;
  termMonths: number;
  purpose: string;
  interestRate: number;
  monthlyEMI?: number;
  totalAmount?: number;
  applicationDate: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Under Review' | 'Disbursed';
  reviewedBy?: string;
  reviewedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  disbursedBy?: string;
  disbursedAt?: string;
  rejectionReason?: string;
  documents: string[];
}

export interface DuesCollection {
  id: string;
  customerId: string;
  customerName: string;
  accountNumber: string;
  dueType: 'RD Installment' | 'Loan EMI' | 'Postpaid Payment';
  amount: number;
  dueDate: string;
  status: 'Pending' | 'Paid' | 'Overdue' | 'Waived';
  paidDate?: string;
  paidAmount?: number;
  paymentId?: string;
  reminderSent: boolean;
  reminderCount: number;
  lastReminderDate?: string;
}

export interface FinancialReport {
  id: string;
  reportType: 'Daily' | 'Monthly' | 'Quarterly' | 'Annual' | 'Custom';
  startDate: string;
  endDate: string;
  generatedDate: string;
  generatedBy: string;
  summary: {
    totalDeposits: number;
    totalWithdrawals: number;
    totalLoanDisbursements: number;
    totalLoanRepayments: number;
    interestEarned: number;
    feesCollected: number;
    totalIncome: number;
    totalExpenses: number;
    netProfit: number;
  };
  details: {
    accountsSummary: {
      totalAccounts: number;
      activeAccounts: number;
      totalBalance: number;
      newAccounts: number;
    };
    loansSummary: {
      totalLoans: number;
      activeLoans: number;
      totalOutstanding: number;
      newLoans: number;
      totalDisbursed: number;
    };
    transactionsSummary: {
      totalTransactions: number;
      successfulTransactions: number;
      failedTransactions: number;
    };
  };
}

export interface AuditReport {
  id: string;
  auditDate: string;
  auditedBy: string;
  periodStart: string;
  periodEnd: string;
  findings: AuditFinding[];
  recommendations: string[];
  status: 'Completed' | 'In Progress' | 'Pending Review';
}

export interface AuditFinding {
  id: string;
  category: 'Accounts' | 'Loans' | 'Transactions' | 'Payments' | 'Compliance' | 'Other';
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  description: string;
  impact: string;
  recommendation: string;
  status: 'Open' | 'Resolved' | 'Accepted Risk';
  resolvedDate?: string;
  resolvedBy?: string;
}

export interface DashboardStats {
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
}

export interface SystemSettings {
  societyName: string;
  registrationNumber: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  rdInterestRate: number;
  loanInterestRate: number;
  maxLoanAmount: number;
  minAccountBalance: number;
  lateFeePercentage: number;
  workingDays: string[];
  businessHours: {
    start: string;
    end: string;
  };
  fiscalYearStart: string;
  fiscalYearEnd: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Form Types
export interface AccountFormData {
  customerName: string;
  phone: string;
  address: string;
  aadhar?: string;
  pan?: string;
  nominee: string;
  nomineeRelation: string;
  monthlyInstallment: number;
  initialDeposit?: number;
}

export interface LoanApplicationFormData {
  customerId: string;
  accountNumber: string;
  loanType: 'EMI' | 'Postpaid';
  amount: number;
  termMonths: number;
  purpose: string;
  documents: File[];
}

export interface PaymentSubmissionFormData {
  customerId: string;
  type: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  transactionId: string;
  transactionDate: string;
  paymentProof: File[];
}

// Filter and Search Types
export interface AccountFilters {
  status?: string;
  dateRange?: {
    start: string;
    end: string;
  };
  balanceRange?: {
    min: number;
    max: number;
  };
  search?: string;
}

export interface LoanFilters {
  status?: string;
  type?: string;
  dateRange?: {
    start: string;
    end: string;
  };
  amountRange?: {
    min: number;
    max: number;
  };
  search?: string;
}

export interface TransactionFilters {
  type?: string;
  status?: string;
  dateRange?: {
    start: string;
    end: string;
  };
  amountRange?: {
    min: number;
    max: number;
  };
  search?: string;
}

// Notification Types
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  date: string;
  read: boolean;
  actionUrl?: string;
}

// User Types
export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'member';
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  error: string | null;
}
