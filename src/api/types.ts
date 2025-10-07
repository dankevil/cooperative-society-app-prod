// API Types and Interfaces
// Comprehensive type definitions for all API endpoints

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ApiFilters {
  search?: string;
  status?: string;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Authentication API Types
export interface LoginRequest {
  username: string;
  password: string;
  role: 'admin' | 'member';
}

export interface LoginResponse {
  user: {
    id: string;
    username: string;
    email: string;
    role: 'admin' | 'member';
    isActive: boolean;
  };
  token: string;
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  token: string;
  refreshToken: string;
}

// Dashboard API Types
export interface DashboardStatsResponse {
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
  recentActivities: ActivityItem[];
  pendingItems: PendingItem[];
}

export interface ActivityItem {
  id: string;
  type: 'account' | 'loan' | 'payment' | 'transaction';
  description: string;
  timestamp: string;
  amount?: number;
}

export interface PendingItem {
  id: string;
  type: 'loan_application' | 'payment_verification' | 'account_approval';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
}

// Accounts API Types
export interface AccountListRequest {
  page?: number;
  limit?: number;
  filters?: ApiFilters;
}

export interface AccountCreateRequest {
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

export interface AccountUpdateRequest {
  id: string;
  customerName?: string;
  phone?: string;
  address?: string;
  nominee?: string;
  nomineeRelation?: string;
  monthlyInstallment?: number;
  status?: 'Active' | 'Closed' | 'Matured';
}

export interface AccountDepositRequest {
  accountNumber: string;
  amount: number;
  description?: string;
  paymentMethod: string;
  transactionId?: string;
}

// Loans API Types
export interface LoanApplicationRequest {
  customerId: string;
  accountNumber: string;
  loanType: 'EMI' | 'Postpaid';
  amount: number;
  termMonths: number;
  purpose: string;
  interestRate?: number;
  documents?: File[];
}

export interface LoanApprovalRequest {
  applicationId: string;
  status: 'Approved' | 'Rejected';
  approvedAmount?: number;
  approvedInterestRate?: number;
  remarks?: string;
  rejectionReason?: string;
}

export interface LoanPaymentRequest {
  loanId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionId?: string;
  installmentNumber?: number; // For EMI loans
}

export interface LoanListRequest {
  page?: number;
  limit?: number;
  filters?: ApiFilters & {
    loanType?: 'EMI' | 'Postpaid';
    status?: string;
    customerId?: string;
  };
}

// Transactions API Types
export interface TransactionListRequest {
  page?: number;
  limit?: number;
  filters?: ApiFilters & {
    customerId?: string;
    accountNumber?: string;
    transactionType?: string;
    status?: string;
  };
}

export interface TransactionCreateRequest {
  customerId: string;
  accountNumber: string;
  type: 'Deposit' | 'Withdrawal' | 'Loan Disbursement' | 'Loan Repayment' | 'Interest Credit' | 'Fee';
  amount: number;
  description: string;
  referenceId?: string;
  metadata?: Record<string, any>;
}

export interface TransactionUpdateRequest {
  transactionId: string;
  status: 'Completed' | 'Pending' | 'Failed' | 'Reversed';
  verifiedBy?: string;
  remarks?: string;
}

// Payment Verification API Types
export interface PaymentSubmissionRequest {
  customerId: string;
  type: 'RD Installment' | 'Loan EMI' | 'Postpaid Payment' | 'Additional Deposit';
  amount: number;
  paymentProof: File[];
  bankDetails: {
    bankName: string;
    accountNumber: string;
    transactionId: string;
    transactionDate: string;
  };
}

export interface PaymentVerificationRequest {
  paymentId: string;
  status: 'Verified' | 'Rejected';
  verifiedBy: string;
  remarks?: string;
  rejectionReason?: string;
}

export interface PaymentListRequest {
  page?: number;
  limit?: number;
  filters?: ApiFilters & {
    status?: 'Submitted' | 'Verified' | 'Rejected' | 'Processing';
    customerId?: string;
    type?: string;
  };
}

// Reports API Types
export interface ReportRequest {
  reportType: 'Daily' | 'Monthly' | 'Quarterly' | 'Annual' | 'Custom';
  dateFrom: string;
  dateTo: string;
  includeCharts?: boolean;
  format?: 'json' | 'pdf' | 'excel' | 'csv';
  metrics?: string[];
}

export interface FinancialReportResponse {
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
  accounts: {
    totalAccounts: number;
    activeAccounts: number;
    newAccounts: number;
    totalBalance: number;
  };
  loans: {
    totalLoans: number;
    activeLoans: number;
    newLoans: number;
    totalOutstanding: number;
    totalDisbursed: number;
  };
  transactions: {
    totalTransactions: number;
    successfulTransactions: number;
    failedTransactions: number;
    totalVolume: number;
  };
  trends: {
    deposits: TrendData[];
    loans: TrendData[];
    accounts: TrendData[];
  };
  charts?: ChartData[];
}

export interface TrendData {
  date: string;
  value: number;
  change?: number;
  changePercent?: number;
}

export interface ChartData {
  type: 'line' | 'bar' | 'pie' | 'doughnut';
  title: string;
  data: any;
  labels: string[];
  options?: Record<string, any>;
}

// Audit API Types
export interface AuditLogRequest {
  page?: number;
  limit?: number;
  filters?: ApiFilters & {
    userId?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
  };
}

export interface AuditLogResponse {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  status: 'Success' | 'Failed';
  errorMessage?: string;
}

// Settings API Types
export interface SystemSettingsRequest {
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

export interface SystemSettingsResponse {
  id: string;
  settings: SystemSettingsRequest;
  updatedBy: string;
  updatedAt: string;
  version: string;
}

// Member API Types
export interface MemberCreateRequest {
  name: string;
  phone: string;
  email?: string;
  address: string;
  dateOfBirth?: string;
  aadhar?: string;
  pan?: string;
  nominee: string;
  nomineeRelation: string;
  initialDeposit?: number;
  monthlyInstallment: number;
}

export interface MemberUpdateRequest {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  dateOfBirth?: string;
  nominee?: string;
  nomineeRelation?: string;
  status?: 'Active' | 'Inactive';
}

export interface MemberListRequest {
  page?: number;
  limit?: number;
  filters?: ApiFilters;
}

// Utility Types
export interface BulkOperationRequest {
  ids: string[];
  operation: 'activate' | 'deactivate' | 'delete' | 'export';
  confirmAction: boolean;
}

export interface BulkOperationResponse {
  success: boolean;
  processed: number;
  failed: number;
  errors?: string[];
  results?: any[];
}

export interface ExportRequest {
  entityType: 'accounts' | 'loans' | 'transactions' | 'members' | 'reports';
  format: 'csv' | 'excel' | 'pdf';
  filters?: ApiFilters;
  fields?: string[];
  dateFrom?: string;
  dateTo?: string;
}

export interface ExportResponse {
  success: boolean;
  downloadUrl: string;
  expiresIn: number; // seconds
  fileSize: number;
  recordCount: number;
}

// Error Types
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
  path: string;
  method: string;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

// Notification Types
export interface NotificationRequest {
  userId: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  actionUrl?: string;
  expiresIn?: number; // hours
}

export interface NotificationResponse {
  id: string;
  userId: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  expiresAt?: string;
  actionUrl?: string;
}

// File Upload Types
export interface FileUploadRequest {
  file: File;
  type: 'document' | 'image' | 'proof';
  entityType: 'loan_application' | 'payment_submission' | 'account_document';
  entityId: string;
  description?: string;
}

export interface FileUploadResponse {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  uploadedBy: string;
}

// Search and Filter Types
export interface SearchRequest {
  query: string;
  entityTypes: string[];
  filters?: Record<string, any>;
  limit?: number;
  offset?: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  facets?: Record<string, any>;
}

export interface SearchResult {
  id: string;
  type: string;
  title: string;
  description: string;
  url: string;
  relevance: number;
  highlights?: string[];
  metadata?: Record<string, any>;
}
