// API Routes and Endpoints
// Comprehensive routing structure for all API operations

export const API_ROUTES = {
  // Authentication Routes
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    VERIFY: '/auth/verify',
    CHANGE_PASSWORD: '/auth/change-password',
    RESET_PASSWORD: '/auth/reset-password',
    FORGOT_PASSWORD: '/auth/forgot-password'
  },

  // Dashboard Routes
  DASHBOARD: {
    STATS: '/dashboard/stats',
    ACTIVITIES: '/dashboard/activities',
    PENDING_ITEMS: '/dashboard/pending-items',
    CHARTS: '/dashboard/charts'
  },

  // Account Management Routes
  ACCOUNTS: {
    LIST: '/accounts',
    CREATE: '/accounts',
    GET: (id: string) => `/accounts/${id}`,
    UPDATE: (id: string) => `/accounts/${id}`,
    DELETE: (id: string) => `/accounts/${id}`,
    DEPOSIT: '/accounts/deposit',
    WITHDRAWAL: '/accounts/withdrawal',
    BALANCE: (accountNumber: string) => `/accounts/${accountNumber}/balance`,
    STATEMENT: (accountNumber: string) => `/accounts/${accountNumber}/statement`,
    HISTORY: (accountNumber: string) => `/accounts/${accountNumber}/history`,
    BULK_OPERATIONS: '/accounts/bulk',
    EXPORT: '/accounts/export'
  },

  // Loan Management Routes
  LOANS: {
    // Loan Applications
    APPLICATIONS: {
      LIST: '/loans/applications',
      CREATE: '/loans/applications',
      GET: (id: string) => `/loans/applications/${id}`,
      UPDATE: (id: string) => `/loans/applications/${id}`,
      APPROVE: (id: string) => `/loans/applications/${id}/approve`,
      REJECT: (id: string) => `/loans/applications/${id}/reject`,
      DOCUMENTS: (id: string) => `/loans/applications/${id}/documents`
    },

    // EMI Loans
    EMI: {
      LIST: '/loans/emi',
      CREATE: '/loans/emi',
      GET: (id: string) => `/loans/emi/${id}`,
      UPDATE: (id: string) => `/loans/emi/${id}`,
      PAYMENT: (id: string) => `/loans/emi/${id}/payment`,
      SCHEDULE: (id: string) => `/loans/emi/${id}/schedule`,
      HISTORY: (id: string) => `/loans/emi/${id}/history`,
      EXPORT: '/loans/emi/export'
    },

    // Postpaid Loans
    POSTPAID: {
      LIST: '/loans/postpaid',
      CREATE: '/loans/postpaid',
      GET: (id: string) => `/loans/postpaid/${id}`,
      UPDATE: (id: string) => `/loans/postpaid/${id}`,
      PAYMENT: (id: string) => `/loans/postpaid/${id}/payment`,
      SETTLE: (id: string) => `/loans/postpaid/${id}/settle`,
      HISTORY: (id: string) => `/loans/postpaid/${id}/history`,
      EXPORT: '/loans/postpaid/export'
    },

    // Common Loan Operations
    CALCULATOR: '/loans/calculator',
    BULK_OPERATIONS: '/loans/bulk',
    REPORTS: '/loans/reports'
  },

  // Transaction Routes
  TRANSACTIONS: {
    LIST: '/transactions',
    CREATE: '/transactions',
    GET: (id: string) => `/transactions/${id}`,
    UPDATE: (id: string) => `/transactions/${id}`,
    REVERSE: (id: string) => `/transactions/${id}/reverse`,
    BULK_OPERATIONS: '/transactions/bulk',
    EXPORT: '/transactions/export',
    REPORTS: '/transactions/reports'
  },

  // Payment Routes
  PAYMENTS: {
    // Payment Submissions
    SUBMISSIONS: {
      LIST: '/payments/submissions',
      CREATE: '/payments/submissions',
      GET: (id: string) => `/payments/submissions/${id}`,
      VERIFY: (id: string) => `/payments/submissions/${id}/verify`,
      REJECT: (id: string) => `/payments/submissions/${id}/reject`,
      DOCUMENTS: (id: string) => `/payments/submissions/${id}/documents`,
      BULK_VERIFY: '/payments/submissions/bulk-verify'
    },

    // Payment History
    HISTORY: '/payments/history',
    REPORTS: '/payments/reports',
    EXPORT: '/payments/export'
  },

  // Reports Routes
  REPORTS: {
    // Dues Reports
    DUES: '/reports/dues',

    // Financial Reports
    FINANCIAL: {
      DAILY: '/reports/financial/daily',
      MONTHLY: '/reports/financial/monthly',
      QUARTERLY: '/reports/financial/quarterly',
      ANNUAL: '/reports/financial/annual',
      CUSTOM: '/reports/financial/custom'
    },

    // Analytics
    ANALYTICS: {
      DASHBOARD: '/reports/analytics/dashboard',
      TRENDS: '/reports/analytics/trends',
      COMPARISON: '/reports/analytics/comparison',
      FORECAST: '/reports/analytics/forecast'
    },

    // Audit Reports
    AUDIT: {
      LIST: '/reports/audit',
      CREATE: '/reports/audit',
      GET: (id: string) => `/reports/audit/${id}`,
      FINDINGS: (id: string) => `/reports/audit/${id}/findings`,
      RECOMMENDATIONS: (id: string) => `/reports/audit/${id}/recommendations`
    },

    // Custom Reports
    CUSTOM: {
      LIST: '/reports/custom',
      CREATE: '/reports/custom',
      GET: (id: string) => `/reports/custom/${id}`,
      UPDATE: (id: string) => `/reports/custom/${id}`,
      DELETE: (id: string) => `/reports/custom/${id}`,
      EXECUTE: (id: string) => `/reports/custom/${id}/execute`
    },

    // Export
    EXPORT: '/reports/export'
  },

  // Member Management Routes
  MEMBERS: {
    LIST: '/members',
    CREATE: '/members',
    GET: (id: string) => `/members/${id}`,
    UPDATE: (id: string) => `/members/${id}`,
    DELETE: (id: string) => `/members/${id}`,
    PROFILE: (id: string) => `/members/${id}/profile`,
    DOCUMENTS: (id: string) => `/members/${id}/documents`,
    ACCOUNTS: (id: string) => `/members/${id}/accounts`,
    LOANS: (id: string) => `/members/${id}/loans`,
    BULK_OPERATIONS: '/members/bulk',
    EXPORT: '/members/export'
  },

  // Audit Log Routes
  AUDIT: {
    LOGS: '/audit/logs',
    ENTRIES: (id: string) => `/audit/entries/${id}`,
    SEARCH: '/audit/search',
    EXPORT: '/audit/export',
    SETTINGS: '/audit/settings'
  },

  // System Settings Routes
  SETTINGS: {
    GET: '/settings',
    UPDATE: '/settings',
    BACKUP: '/settings/backup',
    RESTORE: '/settings/restore',
    RESET: '/settings/reset'
  },

  // File Upload Routes
  FILES: {
    UPLOAD: '/files/upload',
    DOWNLOAD: (id: string) => `/files/${id}/download`,
    DELETE: (id: string) => `/files/${id}`,
    LIST: '/files',
    BULK_DELETE: '/files/bulk-delete'
  },

  // Search Routes
  SEARCH: {
    GLOBAL: '/search',
    ACCOUNTS: '/search/accounts',
    MEMBERS: '/search/members',
    LOANS: '/search/loans',
    TRANSACTIONS: '/search/transactions'
  },

  // Notification Routes
  NOTIFICATIONS: {
    LIST: '/notifications',
    CREATE: '/notifications',
    GET: (id: string) => `/notifications/${id}`,
    MARK_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/mark-all-read',
    DELETE: (id: string) => `/notifications/${id}`,
    BULK_DELETE: '/notifications/bulk-delete',
    SETTINGS: '/notifications/settings'
  },

  // Utility Routes
  UTILS: {
    HEALTH: '/health',
    VERSION: '/version',
    BACKUP: '/backup',
    RESTORE: '/restore',
    MAINTENANCE: '/maintenance',
    LOGS: '/logs'
  }
} as const;

// Helper functions for building URLs with query parameters
export const buildUrl = (baseUrl: string, params?: Record<string, any>): string => {
  if (!params || Object.keys(params).length === 0) {
    return baseUrl;
  }

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (Array.isArray(value)) {
        value.forEach((item) => searchParams.append(key, String(item)));
      } else if (typeof value === 'object') {
        searchParams.append(key, JSON.stringify(value));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });

  const queryString = searchParams.toString();
  return `${baseUrl}${queryString ? `?${queryString}` : ''}`;
};

// API Method types
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// API Endpoint configuration
export interface ApiEndpoint {
  method: HttpMethod;
  url: string;
  requiresAuth: boolean;
  timeout?: number;
  retries?: number;
}

// Create endpoint configurations
export const createEndpoint = (
  method: HttpMethod,
  url: string,
  requiresAuth: boolean = true,
  timeout: number = 30000,
  retries: number = 3
): ApiEndpoint => ({
  method,
  url,
  requiresAuth,
  timeout,
  retries
});

// Common API endpoints configuration
export const API_ENDPOINTS: Record<string, ApiEndpoint> = {
  // Authentication
  LOGIN: createEndpoint('POST', API_ROUTES.AUTH.LOGIN, false),
  LOGOUT: createEndpoint('POST', API_ROUTES.AUTH.LOGOUT),
  REFRESH_TOKEN: createEndpoint('POST', API_ROUTES.AUTH.REFRESH, false),

  // Dashboard
  GET_DASHBOARD_STATS: createEndpoint('GET', API_ROUTES.DASHBOARD.STATS),

  // Accounts
  GET_ACCOUNTS: createEndpoint('GET', API_ROUTES.ACCOUNTS.LIST),
  CREATE_ACCOUNT: createEndpoint('POST', API_ROUTES.ACCOUNTS.CREATE),
  GET_ACCOUNT: createEndpoint('GET', API_ROUTES.ACCOUNTS.GET('{id}')),
  UPDATE_ACCOUNT: createEndpoint('PUT', API_ROUTES.ACCOUNTS.UPDATE('{id}')),
  DELETE_ACCOUNT: createEndpoint('DELETE', API_ROUTES.ACCOUNTS.DELETE('{id}')),
  DEPOSIT_ACCOUNT: createEndpoint('POST', API_ROUTES.ACCOUNTS.DEPOSIT),

  // Loans
  GET_LOAN_APPLICATIONS: createEndpoint('GET', API_ROUTES.LOANS.APPLICATIONS.LIST),
  CREATE_LOAN_APPLICATION: createEndpoint('POST', API_ROUTES.LOANS.APPLICATIONS.CREATE),
  APPROVE_LOAN_APPLICATION: createEndpoint('POST', API_ROUTES.LOANS.APPLICATIONS.APPROVE('{id}')),
  REJECT_LOAN_APPLICATION: createEndpoint('POST', API_ROUTES.LOANS.APPLICATIONS.REJECT('{id}')),

  GET_EMI_LOANS: createEndpoint('GET', API_ROUTES.LOANS.EMI.LIST),
  CREATE_EMI_LOAN: createEndpoint('POST', API_ROUTES.LOANS.EMI.CREATE),
  GET_EMI_LOAN: createEndpoint('GET', API_ROUTES.LOANS.EMI.GET('{id}')),
  MAKE_EMI_PAYMENT: createEndpoint('POST', API_ROUTES.LOANS.EMI.PAYMENT('{id}')),

  GET_POSTPAID_LOANS: createEndpoint('GET', API_ROUTES.LOANS.POSTPAID.LIST),
  CREATE_POSTPAID_LOAN: createEndpoint('POST', API_ROUTES.LOANS.POSTPAID.CREATE),
  GET_POSTPAID_LOAN: createEndpoint('GET', API_ROUTES.LOANS.POSTPAID.GET('{id}')),
  UPDATE_POSTPAID_LOAN: createEndpoint('PUT', API_ROUTES.LOANS.POSTPAID.UPDATE('{id}')),
  SETTLE_POSTPAID_LOAN: createEndpoint('POST', API_ROUTES.LOANS.POSTPAID.SETTLE('{id}')),

  // Transactions
  GET_TRANSACTIONS: createEndpoint('GET', API_ROUTES.TRANSACTIONS.LIST),
  CREATE_TRANSACTION: createEndpoint('POST', API_ROUTES.TRANSACTIONS.CREATE),
  UPDATE_TRANSACTION: createEndpoint('PUT', API_ROUTES.TRANSACTIONS.UPDATE('{id}')),

  // Payments
  GET_PAYMENT_SUBMISSIONS: createEndpoint('GET', API_ROUTES.PAYMENTS.SUBMISSIONS.LIST),
  CREATE_PAYMENT_SUBMISSION: createEndpoint('POST', API_ROUTES.PAYMENTS.SUBMISSIONS.CREATE),
  VERIFY_PAYMENT: createEndpoint('PUT', API_ROUTES.PAYMENTS.SUBMISSIONS.VERIFY('{id}')),
  REJECT_PAYMENT: createEndpoint('PUT', API_ROUTES.PAYMENTS.SUBMISSIONS.VERIFY('{id}')),
  FLAG_PAYMENT: createEndpoint('PUT', API_ROUTES.PAYMENTS.SUBMISSIONS.VERIFY('{id}')),

  // Reports
  GET_DUES_REPORT: createEndpoint('GET', API_ROUTES.REPORTS.DUES),
  GET_FINANCIAL_REPORT: createEndpoint('POST', API_ROUTES.REPORTS.FINANCIAL.CUSTOM),
  GET_FINANCIAL_REPORTS: createEndpoint('GET', '/reports/financial'),
  GET_ANALYTICS_DASHBOARD: createEndpoint('GET', API_ROUTES.REPORTS.ANALYTICS.DASHBOARD),
  GET_AUDIT_REPORTS: createEndpoint('GET', '/reports/audit'),
  GET_AVAILABLE_MONTHS: createEndpoint('GET', '/invoices/months'),
  GET_DASHBOARD_TARGETS: createEndpoint('GET', '/dashboard/targets'),
  EXPORT_REPORT: createEndpoint('POST', API_ROUTES.REPORTS.EXPORT),
  GENERATE_CUSTOM_REPORT: createEndpoint('POST', '/reports/custom'),
  
  // Invoices
  GET_INVOICES: createEndpoint('GET', '/invoices'),
  CREATE_INVOICE: createEndpoint('POST', '/invoices'),
  GET_INVOICE: createEndpoint('GET', '/invoices/{id}'),
  UPDATE_INVOICE: createEndpoint('PUT', '/invoices/{id}'),
  DELETE_INVOICE: createEndpoint('DELETE', '/invoices/{id}'),
  
  // Expenses
  GET_EXPENSES: createEndpoint('GET', '/expenses'),
  CREATE_EXPENSE: createEndpoint('POST', '/expenses'),
  GET_EXPENSE: createEndpoint('GET', '/expenses/{id}'),
  UPDATE_EXPENSE: createEndpoint('PUT', '/expenses/{id}'),
  DELETE_EXPENSE: createEndpoint('DELETE', '/expenses/{id}'),

  // Members
  GET_MEMBERS: createEndpoint('GET', API_ROUTES.MEMBERS.LIST),
  CREATE_MEMBER: createEndpoint('POST', API_ROUTES.MEMBERS.CREATE),
  GET_MEMBER: createEndpoint('GET', API_ROUTES.MEMBERS.GET('{id}')),
  UPDATE_MEMBER: createEndpoint('PUT', API_ROUTES.MEMBERS.UPDATE('{id}')),
  GET_MEMBER_PROFILE: createEndpoint('GET', '/members/profile'),
  UPDATE_MEMBER_PROFILE: createEndpoint('PUT', API_ROUTES.MEMBERS.PROFILE('{id}')),

  // System
  GET_SETTINGS: createEndpoint('GET', API_ROUTES.SETTINGS.GET),
  UPDATE_SETTINGS: createEndpoint('PUT', API_ROUTES.SETTINGS.UPDATE),

  // Files
  UPLOAD_FILE: createEndpoint('POST', API_ROUTES.FILES.UPLOAD),
  DOWNLOAD_FILE: createEndpoint('GET', API_ROUTES.FILES.DOWNLOAD('{id}')),
  DELETE_FILE: createEndpoint('DELETE', API_ROUTES.FILES.DELETE('{id}')),

  // Search
  SEARCH_GLOBAL: createEndpoint('GET', API_ROUTES.SEARCH.GLOBAL),

  // Notifications
  GET_NOTIFICATIONS: createEndpoint('GET', API_ROUTES.NOTIFICATIONS.LIST),
  MARK_NOTIFICATION_READ: createEndpoint('PUT', API_ROUTES.NOTIFICATIONS.MARK_READ('{id}')),
  MARK_ALL_NOTIFICATIONS_READ: createEndpoint('PUT', API_ROUTES.NOTIFICATIONS.MARK_ALL_READ),
  DELETE_NOTIFICATION: createEndpoint('DELETE', API_ROUTES.NOTIFICATIONS.DELETE('{id}'))
};

// URL template replacement
export const replaceUrlParams = (url: string, params: Record<string, string>): string => {
  let result = url;
  Object.entries(params).forEach(([key, value]) => {
    result = result.replace(`{${key}}`, value);
  });
  return result;
};

// API versioning
export const API_VERSION = 'v1';
export const BASE_URL = `/api/${API_VERSION}`;

// Rate limiting configuration
export const RATE_LIMITS = {
  REQUESTS_PER_MINUTE: 100,
  REQUESTS_PER_HOUR: 1000,
  REQUESTS_PER_DAY: 10000
} as const;

// Request/Response interceptors configuration
export const INTERCEPTORS = {
  REQUEST: {
    TIMEOUT: 30000,
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000
  },
  RESPONSE: {
    SUCCESS_STATUS: [200, 201, 202, 204],
    ERROR_STATUS: [400, 401, 403, 404, 422, 429, 500, 502, 503, 504]
  }
} as const;
