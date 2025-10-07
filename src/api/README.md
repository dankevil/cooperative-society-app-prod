# Cooperative Society Management API Documentation

## Overview

This document provides comprehensive documentation for the Cooperative Society Management System API. The API supports all operations needed for managing accounts, loans, transactions, payments, and reports.

## Base Configuration

```typescript
import { apiClient } from '@/api';

const baseURL = 'http://localhost:3001/api/v1';
```

## Authentication

### Login
```typescript
const loginResponse = await apiClient.login({
  username: 'admin',
  password: 'admin123',
  role: 'admin'
});
```

### Logout
```typescript
const logoutResponse = await apiClient.logout();
```

## Dashboard

### Get Dashboard Statistics
```typescript
const dashboardData = await apiClient.getDashboardStats();
console.log(dashboardData.data);
// Returns comprehensive dashboard statistics including:
// - Account metrics
// - Loan portfolio summary
// - Transaction summaries
// - Pending approvals count
// - Recent activities
// - Risk indicators
```

## Account Management

### List Accounts
```typescript
const accountsResponse = await apiClient.getAccounts({
  page: 1,
  limit: 10,
  filters: {
    status: 'Active',
    search: 'Rajesh'
  }
});
```

### Create New Account
```typescript
const newAccount = await apiClient.createAccount({
  customerName: 'John Doe',
  phone: '+91 9876543210',
  address: '123 Main Street, Mumbai',
  nominee: 'Jane Doe',
  nomineeRelation: 'Wife',
  monthlyInstallment: 5000,
  initialDeposit: 10000
});
```

### Get Account Details
```typescript
const accountDetails = await apiClient.getAccount('account-id');
```

### Update Account
```typescript
const updatedAccount = await apiClient.updateAccount('account-id', {
  customerName: 'Updated Name',
  monthlyInstallment: 6000
});
```

### Deposit to Account
```typescript
const depositResult = await apiClient.depositToAccount({
  accountNumber: 'RD/2023/1001',
  amount: 5000,
  description: 'Monthly installment',
  paymentMethod: 'Bank Transfer',
  transactionId: 'TXN123456'
});
```

## Loan Management

### EMI Loans

#### Get EMI Loans
```typescript
const emiLoans = await apiClient.getEmiLoans({
  page: 1,
  limit: 10,
  filters: {
    status: 'Active',
    customerId: 'CUST01'
  }
});
```

#### Make EMI Payment
```typescript
const paymentResult = await apiClient.makeEmiPayment('loan-id', {
  amount: 4708,
  paymentDate: '2024-01-15',
  paymentMethod: 'Bank Transfer',
  transactionId: 'EMI123456'
});
```

### Postpaid Loans

#### Get Postpaid Loans
```typescript
const postpaidLoans = await apiClient.getPostpaidLoans({
  page: 1,
  limit: 10,
  filters: {
    status: 'Active'
  }
});
```

#### Settle Postpaid Loan
```typescript
const settlementResult = await apiClient.settlePostpaidLoan('loan-id', {
  amount: 55000,
  settlementDate: '2024-12-31',
  paymentMethod: 'Bank Transfer',
  transactionId: 'STL123456'
});
```

### Loan Applications

#### Get Loan Applications
```typescript
const applications = await apiClient.getLoanApplications({
  page: 1,
  limit: 10,
  filters: {
    status: 'Pending'
  }
});
```

#### Create Loan Application
```typescript
const newApplication = await apiClient.createLoanApplication({
  customerId: 'CUST01',
  accountNumber: 'RD/2023/1001',
  loanType: 'EMI',
  amount: 100000,
  termMonths: 24,
  purpose: 'Personal',
  interestRate: 12
});
```

#### Approve Loan Application
```typescript
const approvalResult = await apiClient.approveLoanApplication('application-id', {
  status: 'Approved',
  approvedAmount: 100000,
  approvedInterestRate: 12,
  remarks: 'Application approved after verification'
});
```

#### Reject Loan Application
```typescript
const rejectionResult = await apiClient.rejectLoanApplication('application-id', {
  status: 'Rejected',
  rejectionReason: 'Insufficient documentation'
});
```

## Transaction Management

### Get Transactions
```typescript
const transactions = await apiClient.getTransactions({
  page: 1,
  limit: 20,
  filters: {
    type: 'Deposit',
    dateFrom: '2024-01-01',
    dateTo: '2024-01-31',
    customerId: 'CUST01'
  }
});
```

### Create Transaction
```typescript
const newTransaction = await apiClient.createTransaction({
  customerId: 'CUST01',
  accountNumber: 'RD/2023/1001',
  type: 'Deposit',
  amount: 5000,
  description: 'Monthly RD installment',
  referenceId: 'REF123456'
});
```

## Payment Management

### Payment Submissions

#### Get Payment Submissions
```typescript
const payments = await apiClient.getPaymentSubmissions({
  page: 1,
  limit: 10,
  filters: {
    status: 'Submitted',
    type: 'RD Installment'
  }
});
```

#### Submit Payment
```typescript
const paymentResult = await apiClient.submitPayment({
  customerId: 'CUST01',
  type: 'RD Installment',
  amount: 5000,
  paymentProof: [file1, file2],
  bankDetails: {
    bankName: 'State Bank of India',
    accountNumber: '1234567890',
    transactionId: 'SBI123456',
    transactionDate: '2024-01-15'
  }
});
```

#### Verify Payment
```typescript
const verificationResult = await apiClient.verifyPayment('payment-id', {
  status: 'Verified',
  verifiedBy: 'admin-user-id',
  remarks: 'Payment verified successfully'
});
```

#### Reject Payment
```typescript
const rejectionResult = await apiClient.rejectPayment('payment-id', {
  status: 'Rejected',
  verifiedBy: 'admin-user-id',
  rejectionReason: 'Invalid transaction ID'
});
```

## Reports and Analytics

### Financial Reports

#### Get Financial Report
```typescript
const report = await apiClient.getFinancialReport({
  reportType: 'Monthly',
  dateFrom: '2024-01-01',
  dateTo: '2024-01-31',
  includeCharts: true,
  format: 'json',
  metrics: ['deposits', 'loans', 'accounts', 'transactions']
});
```

#### Get Analytics Dashboard
```typescript
const analytics = await apiClient.getAnalyticsDashboard();
```

## Member Management

### Get Members
```typescript
const members = await apiClient.getMembers({
  page: 1,
  limit: 20,
  filters: {
    search: 'Rajesh',
    status: 'Active'
  }
});
```

### Create Member
```typescript
const newMember = await apiClient.createMember({
  name: 'John Doe',
  phone: '+91 9876543210',
  email: 'john.doe@example.com',
  address: '123 Main Street, Mumbai',
  dateOfBirth: '1990-01-01',
  nominee: 'Jane Doe',
  nomineeRelation: 'Wife',
  initialDeposit: 10000,
  monthlyInstallment: 5000
});
```

### Get Member Details
```typescript
const memberDetails = await apiClient.getMember('member-id');
```

### Update Member
```typescript
const updatedMember = await apiClient.updateMember('member-id', {
  name: 'Updated Name',
  phone: '+91 9876543211',
  status: 'Active'
});
```

## File Management

### Upload File
```typescript
const formData = new FormData();
formData.append('file', file);
formData.append('type', 'document');
formData.append('entityType', 'loan_application');
formData.append('entityId', 'application-id');

const uploadResult = await apiClient.uploadFile(formData);
```

### Download File
```typescript
const fileBlob = await apiClient.downloadFile('file-id');
// Use the blob to create download link or display
```

## Search

### Global Search
```typescript
const searchResults = await apiClient.search('Rajesh Kumar', {
  entityTypes: ['accounts', 'members', 'loans'],
  filters: {
    status: 'Active'
  }
});
```

## Notifications

### Get Notifications
```typescript
const notifications = await apiClient.getNotifications();
```

### Mark Notification as Read
```typescript
const result = await apiClient.markNotificationRead('notification-id');
```

### Mark All Notifications as Read
```typescript
const result = await apiClient.markAllNotificationsRead();
```

## Utility Functions

### Export Data
```typescript
const exportResult = await apiClient.exportData('accounts', 'excel', {
  status: 'Active',
  dateFrom: '2024-01-01',
  dateTo: '2024-01-31'
});
```

### Bulk Operations
```typescript
const bulkResult = await apiClient.bulkOperation('activate', ['id1', 'id2', 'id3'], {
  confirmAction: true
});
```

## Error Handling

All API methods return a standardized response format:

```typescript
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

// Success response
{
  success: true,
  data: { /* actual data */ },
  message: 'Operation successful',
  timestamp: '2024-01-15T10:30:00Z'
}

// Error response
{
  success: false,
  error: 'Account not found',
  timestamp: '2024-01-15T10:30:00Z'
}
```

### Handling API Errors
```typescript
try {
  const response = await apiClient.getAccount('invalid-id');

  if (response.success) {
    console.log('Account:', response.data);
  } else {
    console.error('Error:', response.error);
  }
} catch (error) {
  console.error('API Error:', error);
}
```

## Rate Limiting

The API implements rate limiting:
- 100 requests per minute
- 1000 requests per hour
- 10000 requests per day

### Rate Limit Headers
```typescript
const response = await fetch('/api/accounts');
console.log('Rate limit remaining:', response.headers.get('X-RateLimit-Remaining'));
console.log('Rate limit reset:', response.headers.get('X-RateLimit-Reset'));
```

## Pagination

Many endpoints support pagination:

```typescript
interface PaginatedResponse<T> {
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
```

### Using Pagination
```typescript
const response = await apiClient.getAccounts({
  page: 2,
  limit: 20
});

console.log(`Page ${response.data.pagination.page} of ${response.data.pagination.totalPages}`);
console.log(`Showing ${response.data.data.length} of ${response.data.pagination.total} accounts`);

if (response.data.pagination.hasNext) {
  // Load next page
  const nextPage = await apiClient.getAccounts({ page: 3, limit: 20 });
}
```

## WebSocket Events

For real-time updates, the API supports WebSocket connections:

```typescript
const ws = new WebSocket('ws://localhost:3001/ws');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  switch (data.type) {
    case 'transaction_completed':
      console.log('New transaction:', data.transaction);
      break;
    case 'loan_approved':
      console.log('Loan approved:', data.loan);
      break;
    case 'payment_verified':
      console.log('Payment verified:', data.payment);
      break;
  }
};
```

## Testing the API

### Using Mock Server
```typescript
import { handleMockApiRequest } from '@/api/mock-server';

// Test login
const loginResponse = await handleMockApiRequest('/auth/login', 'POST', {
  username: 'admin',
  password: 'admin123',
  role: 'admin'
});

console.log('Login response:', loginResponse);
```

### Environment Configuration
```typescript
// Development
const apiConfig = {
  baseURL: 'http://localhost:3001/api/v1',
  timeout: 30000,
  retries: 3
};

// Production
const apiConfig = {
  baseURL: 'https://api.yoursociety.com/v1',
  timeout: 10000,
  retries: 2
};
```

## Security Considerations

1. **Authentication**: Always use HTTPS in production
2. **Authorization**: Check user roles and permissions
3. **Input Validation**: Validate all input data
4. **Rate Limiting**: Implement rate limiting to prevent abuse
5. **Audit Logging**: Log all sensitive operations
6. **File Upload Security**: Validate file types and sizes
7. **CORS**: Configure appropriate CORS policies

## Performance Optimization

1. **Caching**: Implement response caching for static data
2. **Pagination**: Use pagination for large datasets
3. **Compression**: Enable gzip compression
4. **Connection Pooling**: Reuse database connections
5. **Indexing**: Add database indexes for frequently queried fields
6. **Background Processing**: Move heavy operations to background jobs

## Monitoring and Logging

1. **Request Logging**: Log all API requests and responses
2. **Performance Monitoring**: Monitor response times and throughput
3. **Error Tracking**: Track and alert on API errors
4. **Usage Analytics**: Monitor API usage patterns
5. **Health Checks**: Implement health check endpoints

## Best Practices

1. **Consistent Error Handling**: Use standardized error responses
2. **Input Validation**: Validate all input data thoroughly
3. **Documentation**: Keep API documentation up to date
4. **Versioning**: Use semantic versioning for API changes
5. **Testing**: Write comprehensive tests for all endpoints
6. **Monitoring**: Monitor API performance and errors
7. **Security**: Implement security best practices
8. **Scalability**: Design for horizontal scalability

---

This API documentation provides a comprehensive guide for integrating with the Cooperative Society Management System. All endpoints are designed to be RESTful, secure, and performant.
