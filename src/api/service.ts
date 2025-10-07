// API Service Layer
// Handles all HTTP requests to the backend API

import {
  ApiResponse,
  PaginatedResponse,
  LoginRequest,
  LoginResponse,
  DashboardStatsResponse,
  AccountListRequest,
  AccountCreateRequest,
  AccountUpdateRequest,
  LoanApplicationRequest,
  LoanApprovalRequest,
  TransactionListRequest,
  TransactionCreateRequest,
  PaymentSubmissionRequest,
  PaymentVerificationRequest,
  ReportRequest,
  FinancialReportResponse,
  ApiFilters
} from './types';
import {
  API_ENDPOINTS,
  buildUrl,
  replaceUrlParams,
  HttpMethod,
  ApiEndpoint
} from './routes';

// Base API service class
class ApiService {
  private baseURL: string;
  private token: string | null = null;
  private refreshToken: string | null = null;

  constructor(baseURL: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001') {
    this.baseURL = baseURL;
    this.initializeAuth();
  }

  // Initialize authentication from localStorage
  private initializeAuth(): void {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('accessToken');
      this.refreshToken = localStorage.getItem('refreshToken');
    }
  }

  // Set authentication tokens
  setAuthTokens(token: string, refreshToken: string): void {
    this.token = token;
    this.refreshToken = refreshToken;

    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', token);
      localStorage.setItem('refreshToken', refreshToken);
    }
  }

  // Clear authentication tokens
  clearAuthTokens(): void {
    this.token = null;
    this.refreshToken = null;

    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
  }

  // Get authorization headers
  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  // Handle API response
  private async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
    const contentType = response.headers.get('content-type');

    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();

      if (response.ok) {
        return {
          success: true,
          data: data.data,
          message: data.message,
          timestamp: new Date().toISOString()
        };
      } else {
        throw new ApiError(data.message || 'API Error', response.status, data);
      }
    } else {
      if (response.ok) {
        return {
          success: true,
          message: 'Success',
          timestamp: new Date().toISOString()
        };
      } else {
        throw new Error(`HTTP Error: ${response.status}`);
      }
    }
  }

  // Make HTTP request with retry logic
  private async makeRequest<T>(
    endpoint: ApiEndpoint,
    data?: any,
    urlParams?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    let url = `${this.baseURL}${endpoint.url}`;

    if (urlParams) {
      url = replaceUrlParams(url, urlParams);
    }

    // Add query parameters for GET requests
    if (endpoint.method === 'GET' && data) {
      url = buildUrl(url, data);
    }

    const config: RequestInit = {
      method: endpoint.method,
      headers: this.getAuthHeaders()
    };

    // Add body for non-GET requests
    if (endpoint.method !== 'GET' && data) {
      config.body = JSON.stringify(data);
    }

    let lastError: Error;

    // Retry logic
    for (let attempt = 0; attempt <= (endpoint.retries || 3); attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), endpoint.timeout || 30000);

        const response = await fetch(url, {
          ...config,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        // Handle 401 Unauthorized - try to refresh token
        if (response.status === 401 && endpoint.requiresAuth) {
          const refreshed = await this.refreshAuthToken();
          if (refreshed) {
            config.headers = this.getAuthHeaders();
            continue; // Retry with new token
          }
        }

        return await this.handleResponse<T>(response);

      } catch (error) {
        lastError = error as Error;

        // Don't retry on authentication errors or client errors (4xx except 401)
        if (error instanceof ApiError && error.status >= 400 && error.status !== 401) {
          break;
        }

        // Don't retry on the last attempt
        if (attempt === (endpoint.retries || 3)) {
          break;
        }

        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }

    throw lastError!;
  }

  // Refresh authentication token
  private async refreshAuthToken(): Promise<boolean> {
    if (!this.refreshToken) return false;

    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          this.setAuthTokens(data.data.token, data.data.refreshToken);
          return true;
        }
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }

    return false;
  }

  // Generic API method
  async request<T>(
    endpointKey: string,
    data?: any,
    urlParams?: Record<string, string>
  ): Promise<ApiResponse<T>> {
    const endpoint = API_ENDPOINTS[endpointKey];
    if (!endpoint) {
      throw new Error(`Unknown endpoint: ${endpointKey}`);
    }

    return this.makeRequest<T>(endpoint, data, urlParams);
  }
}

// Create API service instance
export const apiService = new ApiService();

// Specific API service methods
export class ApiClient {
  private api: ApiService;

  constructor(apiService: ApiService) {
    this.api = apiService;
  }

  // Authentication
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return this.api.request<LoginResponse>('LOGIN', credentials);
  }

  async logout(): Promise<ApiResponse> {
    const result = await this.api.request('LOGOUT');
    this.api.clearAuthTokens();
    return result;
  }

  // Dashboard
  async getDashboardStats(): Promise<ApiResponse<DashboardStatsResponse>> {
    return this.api.request<DashboardStatsResponse>('GET_DASHBOARD_STATS');
  }

  // Accounts
  async getAccounts(filters?: AccountListRequest): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_ACCOUNTS', filters);
  }

  async createAccount(accountData: AccountCreateRequest): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_ACCOUNT', accountData);
  }

  async getAccount(id: string): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_ACCOUNT', undefined, { id });
  }

  async updateAccount(id: string, accountData: Partial<AccountUpdateRequest>): Promise<ApiResponse<any>> {
    return this.api.request<any>('UPDATE_ACCOUNT', accountData, { id });
  }

  async deleteAccount(id: string): Promise<ApiResponse> {
    return this.api.request('DELETE_ACCOUNT', undefined, { id });
  }

  async depositToAccount(depositData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('DEPOSIT_ACCOUNT', depositData);
  }

  // Loans
  async getLoanApplications(filters?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_LOAN_APPLICATIONS', filters);
  }

  async createLoanApplication(applicationData: LoanApplicationRequest): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_LOAN_APPLICATION', applicationData);
  }

  async approveLoanApplication(applicationId: string, approvalData: LoanApprovalRequest): Promise<ApiResponse<any>> {
    return this.api.request<any>('APPROVE_LOAN_APPLICATION', approvalData, { id: applicationId });
  }

  async rejectLoanApplication(applicationId: string, rejectionData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('REJECT_LOAN_APPLICATION', rejectionData, { id: applicationId });
  }

  // EMI Loans
  async getEmiLoans(filters?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_EMI_LOANS', filters);
  }

  async makeEmiPayment(loanId: string, paymentData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('MAKE_EMI_PAYMENT', paymentData, { id: loanId });
  }

  // Postpaid Loans
  async getPostpaidLoans(filters?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_POSTPAID_LOANS', filters);
  }

  async createPostpaidLoan(loanData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_POSTPAID_LOAN', loanData);
  }

  async getPostpaidLoan(id: string): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_POSTPAID_LOAN', undefined, { id });
  }

  async updatePostpaidLoan(id: string, loanData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('UPDATE_POSTPAID_LOAN', loanData, { id });
  }

  async settlePostpaidLoan(loanId: string, settlementData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('SETTLE_POSTPAID_LOAN', settlementData, { id: loanId });
  }

  // Transactions
  async getTransactions(filters?: TransactionListRequest): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_TRANSACTIONS', filters);
  }

  async createTransaction(transactionData: TransactionCreateRequest): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_TRANSACTION', transactionData);
  }

  // Payments
  async getPaymentSubmissions(filters?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_PAYMENT_SUBMISSIONS', filters);
  }

  async submitPayment(paymentData: PaymentSubmissionRequest): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_PAYMENT_SUBMISSION', paymentData);
  }

  async verifyPayment(paymentId: string, verificationData: PaymentVerificationRequest): Promise<ApiResponse<any>> {
    return this.api.request<any>('VERIFY_PAYMENT', { status: 'Verified', ...verificationData }, { id: paymentId });
  }

  async rejectPayment(paymentId: string, rejectionData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('REJECT_PAYMENT', { status: 'Rejected', ...rejectionData }, { id: paymentId });
  }

  async flagPayment(paymentId: string, flagData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('FLAG_PAYMENT', { status: 'Flagged', ...flagData }, { id: paymentId });
  }

  // Reports
  async getDuesReport(params?: { month?: number; year?: number }): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_DUES_REPORT', params);
  }

  async getFinancialReport(reportData: ReportRequest): Promise<ApiResponse<FinancialReportResponse>> {
    return this.api.request<FinancialReportResponse>('GET_FINANCIAL_REPORT', reportData);
  }

  async getAnalyticsDashboard(): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_ANALYTICS_DASHBOARD');
  }

  async getFinancialReports(): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_FINANCIAL_REPORTS');
  }

  async getAuditReports(): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_AUDIT_REPORTS');
  }

  async getAvailableMonths(): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_AVAILABLE_MONTHS');
  }

  async getDashboardTargets(): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_DASHBOARD_TARGETS');
  }

  // Invoices
  async getInvoices(filters?: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_INVOICES', filters);
  }

  async createInvoice(invoiceData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_INVOICE', invoiceData);
  }

  async getInvoice(id: string): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_INVOICE', undefined, { id });
  }

  async updateInvoice(id: string, invoiceData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('UPDATE_INVOICE', invoiceData, { id });
  }

  async deleteInvoice(id: string): Promise<ApiResponse> {
    return this.api.request('DELETE_INVOICE', undefined, { id });
  }

  // Expenses
  async getExpenses(filters?: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_EXPENSES', filters);
  }

  async createExpense(expenseData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_EXPENSE', expenseData);
  }

  async getExpense(id: string): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_EXPENSE', undefined, { id });
  }

  async updateExpense(id: string, expenseData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('UPDATE_EXPENSE', expenseData, { id });
  }

  async deleteExpense(id: string): Promise<ApiResponse> {
    return this.api.request('DELETE_EXPENSE', undefined, { id });
  }

  // Members
  async getMembers(filters?: any): Promise<ApiResponse<PaginatedResponse<any>>> {
    return this.api.request<PaginatedResponse<any>>('GET_MEMBERS', filters);
  }

  async createMember(memberData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('CREATE_MEMBER', memberData);
  }

  async getMember(id: string): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_MEMBER', undefined, { id });
  }

  async updateMember(id: string, memberData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('UPDATE_MEMBER', memberData, { id });
  }

  // Member Profile methods
  async getMemberProfile(): Promise<ApiResponse<any>> {
    return this.api.request<any>('GET_MEMBER_PROFILE');
  }

  async updateMemberProfile(id: string, profileData: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('UPDATE_MEMBER_PROFILE', profileData, { id });
  }

  // Files
  async uploadFile(fileData: FormData): Promise<ApiResponse<any>> {
    const response = await fetch(`${apiService['baseURL']}/files/upload`, {
      method: 'POST',
      headers: {
        'Authorization': apiService['token'] ? `Bearer ${apiService['token']}` : ''
      },
      body: fileData
    });

    return await apiService['handleResponse'](response);
  }

  async downloadFile(fileId: string): Promise<Blob> {
    const response = await fetch(`${apiService['baseURL']}/files/${fileId}/download`, {
      method: 'GET',
      headers: apiService['getAuthHeaders']()
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.blob();
  }

  // Search
  async search(query: string, filters?: ApiFilters): Promise<ApiResponse<any>> {
    return this.api.request<any>('SEARCH_GLOBAL', { query, ...filters });
  }

  // Notifications
  async getNotifications(): Promise<ApiResponse<any[]>> {
    return this.api.request<any[]>('GET_NOTIFICATIONS');
  }

  async markNotificationRead(notificationId: string): Promise<ApiResponse> {
    return this.api.request('MARK_NOTIFICATION_READ', undefined, { id: notificationId });
  }

  async markAllNotificationsRead(): Promise<ApiResponse> {
    return this.api.request('MARK_ALL_NOTIFICATIONS_READ');
  }

  // Utility methods for common operations
  async exportData(type: string, format: string, filters?: any): Promise<ApiResponse<{ downloadUrl: string }>> {
    return this.api.request<{ downloadUrl: string }>('EXPORT_REPORT', {
      entityType: type,
      format,
      filters
    });
  }

  async bulkOperation(operation: string, ids: string[], data?: any): Promise<ApiResponse<any>> {
    return this.api.request<any>('BULK_OPERATIONS', {
      operation,
      ids,
      ...data
    });
  }

  async generateCustomReport(params: {
    name: string;
    type: string;
    metrics: string[];
    dateFrom: string;
    dateTo: string;
  }): Promise<ApiResponse<{ downloadUrl?: string; data?: any }>> {
    return this.api.request<{ downloadUrl?: string; data?: any }>('GENERATE_CUSTOM_REPORT', params);
  }
}

// Export singleton instance
export const apiClient = new ApiClient(apiService);

// Export ApiError class
export class ApiError extends Error {
  public status: number;
  public details?: any;

  constructor(message: string, status: number = 500, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}
