// Mock Backend Server
// Simulates all API endpoints for development and testing

import {
  ApiResponse,
  LoginRequest,
  LoginResponse,
  DashboardStatsResponse,
  AccountCreateRequest,
  LoanApplicationRequest,
  PaymentSubmissionRequest,
  ReportRequest,
  FinancialReportResponse,
  PaginatedResponse,
  ActivityItem,
  PendingItem
} from './types';
import { API_ROUTES } from './routes';

// Mock data storage
let mockUsers: any[] = [
  { id: '1', username: 'admin', password: 'admin123', email: 'admin@society.com', role: 'admin', isActive: true },
  { id: '2', username: 'member', password: 'member123', email: 'member@society.com', role: 'member', isActive: true }
];

let mockAccounts: any[] = [
  {
    id: '1',
    accountNumber: 'RD/2023/1001',
    customerId: 'CUST01',
    customerName: 'Rajesh Kumar',
    phone: '+91 9876543210',
    address: '123 Main Street, Mumbai',
    balance: 125000,
    monthlyInstallment: 5000,
    status: 'Active',
    openedDate: '2023-01-15',
    maturityDate: '2028-01-15',
    nominee: 'Priya Kumar',
    interestRate: 8.5,
    totalDeposited: 125000,
    maturityAmount: 180000
  },
  {
    id: '2',
    accountNumber: 'RD/2023/1002',
    customerId: 'CUST02',
    customerName: 'Priya Sharma',
    phone: '+91 9876543211',
    address: '456 Park Avenue, Delhi',
    balance: 85000,
    monthlyInstallment: 3000,
    status: 'Active',
    openedDate: '2023-02-20',
    maturityDate: '2028-02-20',
    nominee: 'Amit Sharma',
    interestRate: 8.5,
    totalDeposited: 85000,
    maturityAmount: 122000
  }
];

let mockEmiLoans: any[] = [
  {
    id: '1',
    loanId: 'EMILN001',
    customerId: 'CUST01',
    customerName: 'Rajesh Kumar',
    accountNumber: 'RD/2023/1001',
    principal: 100000,
    interestRate: 12,
    termMonths: 24,
    monthlyEMI: 4708,
    totalAmount: 112992,
    disbursedDate: '2024-01-01',
    status: 'Active',
    remainingBalance: 89488,
    purpose: 'Personal',
    nextDueDate: '2024-02-01'
  }
];

let mockPostpaidLoans: any[] = [
  {
    id: '1',
    loanId: 'POSTLN001',
    customerId: 'CUST02',
    customerName: 'Priya Sharma',
    accountNumber: 'RD/2023/1002',
    principal: 50000,
    interestRate: 10,
    termMonths: 12,
    outstandingBalance: 55000,
    totalAmount: 55000,
    disbursedDate: '2024-01-01',
    status: 'Active',
    dueDate: '2024-12-31',
    purpose: 'Business'
  }
];

let mockTransactions: any[] = [
  {
    id: '1',
    transactionId: 'TXN001',
    customerId: 'CUST01',
    customerName: 'Rajesh Kumar',
    accountNumber: 'RD/2023/1001',
    type: 'Deposit',
    amount: 5000,
    date: '2024-01-15',
    description: 'Monthly RD Installment',
    status: 'Completed',
    verifiedBy: 'Admin',
    verifiedAt: '2024-01-15'
  },
  {
    id: '2',
    transactionId: 'TXN002',
    customerId: 'CUST02',
    customerName: 'Priya Sharma',
    accountNumber: 'RD/2023/1002',
    type: 'Loan Repayment',
    amount: 3500,
    date: '2024-01-14',
    description: 'EMI Payment for Loan EMILN001',
    status: 'Completed',
    verifiedBy: 'Admin',
    verifiedAt: '2024-01-14'
  }
];

let mockPaymentSubmissions: any[] = [
  {
    id: '1',
    customerId: 'CUST01',
    customerName: 'Rajesh Kumar',
    type: 'RD Installment',
    amount: 5000,
    submittedDate: '2024-01-15',
    status: 'Submitted',
    bankDetails: {
      bankName: 'State Bank of India',
      accountNumber: '1234567890',
      transactionId: 'SBI123456',
      transactionDate: '2024-01-15'
    }
  }
];

let mockLoanApplications: any[] = [
  {
    id: '1',
    customerId: 'CUST01',
    customerName: 'Rajesh Kumar',
    accountNumber: 'RD/2023/1001',
    loanType: 'EMI',
    amount: 75000,
    termMonths: 18,
    purpose: 'Home Renovation',
    interestRate: 12,
    monthlyEMI: 4185,
    totalAmount: 75330,
    applicationDate: '2024-01-15',
    status: 'Pending'
  }
];

// Mock server class
class MockServer {
  private baseUrl: string;
  private delay: number; // Simulate network delay

  constructor(baseUrl: string = 'http://localhost:3001/api/v1', delay: number = 500) {
    this.baseUrl = baseUrl;
    this.delay = delay;
  }

  // Simulate network delay
  private async delayResponse(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, this.delay));
  }

  // Generate mock response
  private createResponse<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      message: message || 'Success',
      timestamp: new Date().toISOString()
    };
  }

  // Authentication endpoints
  async handleLogin(request: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    await this.delayResponse();

    const user = mockUsers.find(u => u.username === request.username && u.password === request.password);

    if (!user) {
      return {
        success: false,
        error: 'Invalid credentials',
        timestamp: new Date().toISOString()
      };
    }

    const token = `mock_token_${user.id}_${Date.now()}`;
    const refreshToken = `mock_refresh_${user.id}_${Date.now()}`;

    const response: LoginResponse = {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      },
      token,
      refreshToken
    };

    return this.createResponse(response, 'Login successful');
  }

  async handleLogout(): Promise<ApiResponse> {
    await this.delayResponse();
    return this.createResponse(null, 'Logout successful');
  }

  async handleRefreshToken(refreshToken: string): Promise<ApiResponse<{ token: string; refreshToken: string }>> {
    await this.delayResponse();

    // Mock token refresh logic
    const newToken = `refreshed_token_${Date.now()}`;
    const newRefreshToken = `refreshed_refresh_${Date.now()}`;

    return this.createResponse({
      token: newToken,
      refreshToken: newRefreshToken
    });
  }

  // Dashboard endpoints
  async handleGetDashboardStats(): Promise<ApiResponse<DashboardStatsResponse>> {
    await this.delayResponse();

    const stats: DashboardStatsResponse = {
      totalAccounts: 1250,
      activeAccounts: 1180,
      totalRDBalance: 8500000,
      loansOutstanding: 2800000,
      totalLoansDisbursed: 4200000,
      postpaidLoansOutstanding: 350000,
      availableCapital: 1200000,
      interestCollected: 180000,
      totalExpenses: 45000,
      netProfit: 135000,
      pendingApprovals: 12,
      overduePayments: 8,
      recentActivities: [
        {
          id: '1',
          type: 'account',
          description: 'New RD Account opened - Ramesh Kumar',
          timestamp: '2 hours ago',
          amount: 25000
        },
        {
          id: '2',
          type: 'loan',
          description: 'Loan disbursed - ₹50,000 to Priya Sharma',
          timestamp: '4 hours ago',
          amount: 50000
        },
        {
          id: '3',
          type: 'payment',
          description: 'EMI payment received - Amit Patel',
          timestamp: '6 hours ago',
          amount: 3500
        }
      ],
      pendingItems: [
        {
          id: '1',
          type: 'loan_application',
          title: 'Loan Application Review',
          description: '₹75,000 loan application pending review',
          priority: 'high'
        },
        {
          id: '2',
          type: 'payment_verification',
          title: 'Payment Verification',
          description: '5 payments awaiting verification',
          priority: 'medium'
        }
      ]
    };

    return this.createResponse(stats);
  }

  // Accounts endpoints
  async handleGetAccounts(params?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    await this.delayResponse();

    let filteredAccounts = [...mockAccounts];

    // Apply filters
    if (params?.search) {
      const search = params.search.toLowerCase();
      filteredAccounts = filteredAccounts.filter(account =>
        account.customerName.toLowerCase().includes(search) ||
        account.accountNumber.toLowerCase().includes(search) ||
        account.phone.includes(search)
      );
    }

    if (params?.status && params.status !== 'all') {
      filteredAccounts = filteredAccounts.filter(account => account.status === params.status);
    }

    // Pagination
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const total = filteredAccounts.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = filteredAccounts.slice(startIndex, endIndex);

    const response: PaginatedResponse<any> = {
      data: paginatedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };

    return this.createResponse(response);
  }

  async handleCreateAccount(accountData: AccountCreateRequest): Promise<ApiResponse<any>> {
    await this.delayResponse();

    const newAccount = {
      id: Date.now().toString(),
      accountNumber: `RD/2024/${String(mockAccounts.length + 1).padStart(4, '0')}`,
      customerId: `CUST${String(mockAccounts.length + 1).padStart(3, '0')}`,
      ...accountData,
      balance: accountData.initialDeposit || 0,
      status: 'Active',
      openedDate: new Date().toISOString().split('T')[0],
      maturityDate: new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      totalDeposited: accountData.initialDeposit || 0,
      maturityAmount: (accountData.initialDeposit || 0) * 1.44 // 8.5% interest for 5 years
    };

    mockAccounts.push(newAccount);

    return this.createResponse(newAccount, 'Account created successfully');
  }

  async handleDepositAccount(depositData: any): Promise<ApiResponse<any>> {
    await this.delayResponse();

    const account = mockAccounts.find(acc => acc.accountNumber === depositData.accountNumber);
    if (!account) {
      return {
        success: false,
        error: 'Account not found',
        timestamp: new Date().toISOString()
      };
    }

    const transaction = {
      id: Date.now().toString(),
      transactionId: `TXN${Date.now()}`,
      customerId: account.customerId,
      customerName: account.customerName,
      accountNumber: account.accountNumber,
      type: 'Deposit',
      amount: depositData.amount,
      date: new Date().toISOString().split('T')[0],
      description: depositData.description || 'Account deposit',
      status: 'Completed',
      verifiedBy: 'System',
      verifiedAt: new Date().toISOString()
    };

    account.balance += depositData.amount;
    account.totalDeposited += depositData.amount;
    mockTransactions.push(transaction);

    return this.createResponse(transaction, 'Deposit processed successfully');
  }

  // Loans endpoints
  async handleGetLoanApplications(params?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    await this.delayResponse();

    let filteredApplications = [...mockLoanApplications];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filteredApplications = filteredApplications.filter(app =>
        app.customerName.toLowerCase().includes(search) ||
        app.applicationId?.toLowerCase().includes(search)
      );
    }

    if (params?.status && params.status !== 'all') {
      filteredApplications = filteredApplications.filter(app => app.status === params.status);
    }

    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const total = filteredApplications.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = filteredApplications.slice(startIndex, endIndex);

    const response: PaginatedResponse<any> = {
      data: paginatedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };

    return this.createResponse(response);
  }

  async handleCreateLoanApplication(applicationData: LoanApplicationRequest): Promise<ApiResponse<any>> {
    await this.delayResponse();

    const account = mockAccounts.find(acc => acc.customerId === applicationData.customerId);
    if (!account) {
      return {
        success: false,
        error: 'Account not found',
        timestamp: new Date().toISOString()
      };
    }

    const newApplication = {
      id: Date.now().toString(),
      ...applicationData,
      applicationDate: new Date().toISOString().split('T')[0],
      status: 'Pending'
    };

    mockLoanApplications.push(newApplication);

    return this.createResponse(newApplication, 'Loan application submitted successfully');
  }

  async handleApproveLoanApplication(applicationId: string, approvalData: any): Promise<ApiResponse<any>> {
    await this.delayResponse();

    const application = mockLoanApplications.find(app => app.id === applicationId);
    if (!application) {
      return {
        success: false,
        error: 'Application not found',
        timestamp: new Date().toISOString()
      };
    }

    // Update application status
    application.status = 'Approved';
    application.approvedAt = new Date().toISOString();
    application.approvedBy = 'Admin';

    // Create loan record
    if (application.loanType === 'EMI') {
      const newLoan = {
        id: Date.now().toString(),
        loanId: `EMILN${Date.now()}`,
        customerId: application.customerId,
        customerName: application.customerName,
        accountNumber: application.accountNumber,
        principal: application.amount,
        interestRate: application.interestRate,
        termMonths: application.termMonths,
        monthlyEMI: application.monthlyEMI,
        totalAmount: application.totalAmount,
        disbursedDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        remainingBalance: application.amount,
        purpose: application.purpose,
        nextDueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      };
      mockEmiLoans.push(newLoan);
    } else {
      const newLoan = {
        id: Date.now().toString(),
        loanId: `POSTLN${Date.now()}`,
        customerId: application.customerId,
        customerName: application.customerName,
        accountNumber: application.accountNumber,
        principal: application.amount,
        interestRate: application.interestRate,
        termMonths: application.termMonths,
        outstandingBalance: application.totalAmount,
        totalAmount: application.totalAmount,
        disbursedDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        dueDate: new Date(Date.now() + application.termMonths * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        purpose: application.purpose
      };
      mockPostpaidLoans.push(newLoan);
    }

    return this.createResponse(application, 'Loan application approved successfully');
  }

  // Transactions endpoints
  async handleGetTransactions(params?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    await this.delayResponse();

    let filteredTransactions = [...mockTransactions];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filteredTransactions = filteredTransactions.filter(transaction =>
        transaction.customerName.toLowerCase().includes(search) ||
        transaction.transactionId.toLowerCase().includes(search) ||
        transaction.accountNumber.toLowerCase().includes(search)
      );
    }

    if (params?.type && params.type !== 'all') {
      filteredTransactions = filteredTransactions.filter(transaction => transaction.type === params.type);
    }

    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const total = filteredTransactions.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = filteredTransactions.slice(startIndex, endIndex);

    const response: PaginatedResponse<any> = {
      data: paginatedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };

    return this.createResponse(response);
  }

  // Payment endpoints
  async handleGetPaymentSubmissions(params?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    await this.delayResponse();

    let filteredPayments = [...mockPaymentSubmissions];

    if (params?.status && params.status !== 'all') {
      filteredPayments = filteredPayments.filter(payment => payment.status === params.status);
    }

    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const total = filteredPayments.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = filteredPayments.slice(startIndex, endIndex);

    const response: PaginatedResponse<any> = {
      data: paginatedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };

    return this.createResponse(response);
  }

  async handleSubmitPayment(paymentData: PaymentSubmissionRequest): Promise<ApiResponse<any>> {
    await this.delayResponse();

    const newPayment = {
      id: Date.now().toString(),
      ...paymentData,
      submittedDate: new Date().toISOString().split('T')[0],
      status: 'Submitted'
    };

    mockPaymentSubmissions.push(newPayment);

    return this.createResponse(newPayment, 'Payment submitted successfully');
  }

  async handleVerifyPayment(paymentId: string): Promise<ApiResponse<any>> {
    await this.delayResponse();

    const payment = mockPaymentSubmissions.find(p => p.id === paymentId);
    if (!payment) {
      return {
        success: false,
        error: 'Payment not found',
        timestamp: new Date().toISOString()
      };
    }

    payment.status = 'Verified';
    payment.verifiedBy = 'Admin';
    payment.verifiedAt = new Date().toISOString();

    // Create transaction record
    const transaction = {
      id: Date.now().toString(),
      transactionId: `TXN${Date.now()}`,
      customerId: payment.customerId,
      customerName: payment.customerName,
      accountNumber: '', // Would be fetched from account data
      type: payment.type === 'RD Installment' ? 'Deposit' :
            payment.type === 'Loan EMI' ? 'Loan Repayment' : 'Deposit',
      amount: payment.amount,
      date: payment.submittedDate,
      description: `${payment.type} - ${payment.bankDetails.transactionId}`,
      status: 'Completed',
      verifiedBy: 'Admin',
      verifiedAt: new Date().toISOString()
    };

    mockTransactions.push(transaction);

    return this.createResponse(payment, 'Payment verified successfully');
  }

  // Reports endpoints
  async handleGetFinancialReport(reportData: ReportRequest): Promise<ApiResponse<FinancialReportResponse>> {
    await this.delayResponse();

    const report: FinancialReportResponse = {
      summary: {
        totalDeposits: 250000,
        totalWithdrawals: 50000,
        totalLoanDisbursements: 300000,
        totalLoanRepayments: 150000,
        interestEarned: 25000,
        feesCollected: 5000,
        totalIncome: 280000,
        totalExpenses: 15000,
        netProfit: 265000
      },
      accounts: {
        totalAccounts: 1250,
        activeAccounts: 1180,
        newAccounts: 25,
        totalBalance: 8500000
      },
      loans: {
        totalLoans: 450,
        activeLoans: 380,
        newLoans: 15,
        totalOutstanding: 2800000,
        totalDisbursed: 4200000
      },
      transactions: {
        totalTransactions: 3200,
        successfulTransactions: 3150,
        failedTransactions: 50,
        totalVolume: 5200000
      },
      trends: {
        deposits: [
          { date: '2024-01-01', value: 200000, change: 25000, changePercent: 12.5 },
          { date: '2024-01-02', value: 225000, change: 25000, changePercent: 11.1 },
          { date: '2024-01-03', value: 250000, change: 25000, changePercent: 10.0 }
        ],
        loans: [
          { date: '2024-01-01', value: 2500000, change: 200000, changePercent: 8.0 },
          { date: '2024-01-02', value: 2700000, change: 200000, changePercent: 7.4 },
          { date: '2024-01-03', value: 2800000, change: 100000, changePercent: 3.6 }
        ],
        accounts: [
          { date: '2024-01-01', value: 1200, change: 15, changePercent: 1.25 },
          { date: '2024-01-02', value: 1220, change: 20, changePercent: 1.64 },
          { date: '2024-01-03', value: 1250, change: 30, changePercent: 2.4 }
        ]
      }
    };

    return this.createResponse(report, 'Financial report generated successfully');
  }

  // Generic handler for unmatched routes
  async handleNotFound(): Promise<ApiResponse> {
    await this.delayResponse();
    return {
      success: false,
      error: 'Endpoint not found',
      timestamp: new Date().toISOString()
    };
  }
}

// Export singleton instance
export const mockServer = new MockServer();

// Mock API request handler
export const handleMockApiRequest = async (url: string, method: string, data?: any): Promise<ApiResponse> => {
  const route = url.replace('/api/v1', '');

  try {
    switch (true) {
      // Authentication
      case route === '/auth/login' && method === 'POST':
        return await mockServer.handleLogin(data);

      case route === '/auth/logout' && method === 'POST':
        return await mockServer.handleLogout();

      case route === '/auth/refresh' && method === 'POST':
        return await mockServer.handleRefreshToken(data.refreshToken);

      // Dashboard
      case route === '/dashboard/stats' && method === 'GET':
        return await mockServer.handleGetDashboardStats();

      // Accounts
      case route === '/accounts' && method === 'GET':
        return await mockServer.handleGetAccounts(data);

      case route === '/accounts' && method === 'POST':
        return await mockServer.handleCreateAccount(data);

      case route === '/accounts/deposit' && method === 'POST':
        return await mockServer.handleDepositAccount(data);

      // Loans
      case route === '/loans/applications' && method === 'GET':
        return await mockServer.handleGetLoanApplications(data);

      case route === '/loans/applications' && method === 'POST':
        return await mockServer.handleCreateLoanApplication(data);

      case route.match(/\/loans\/applications\/[^/]+\/approve$/) && method === 'POST': {
        const approveId = route.split('/')[3];
        return await mockServer.handleApproveLoanApplication(approveId, data);
      }

      // Transactions
      case route === '/transactions' && method === 'GET':
        return await mockServer.handleGetTransactions(data);

      // Payments
      case route === '/payments/submissions' && method === 'GET':
        return await mockServer.handleGetPaymentSubmissions(data);

      case route === '/payments/submissions' && method === 'POST':
        return await mockServer.handleSubmitPayment(data);

      case route.match(/\/payments\/submissions\/[^/]+\/verify$/) && method === 'POST': {
        const paymentId = route.split('/')[3];
        return await mockServer.handleVerifyPayment(paymentId);
      }

      // Reports
      case route === '/reports/financial/custom' && method === 'POST':
        return await mockServer.handleGetFinancialReport(data);

      // Default
      default:
        return await mockServer.handleNotFound();
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
  }
};
