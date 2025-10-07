# Database Seeding Instructions

## MongoDB Seed Data

This script will populate your MongoDB database with test data for all features of the cooperative society management system.

### Prerequisites

1. Make sure MongoDB is running
2. Install dependencies: `npm install`
3. Set up environment variables in `.env` file:
   ```
   MONGODB_URI=mongodb://localhost:27017/cooperative_society
   ```

### Running the Seed Script

```bash
# Navigate to project root
cd "path/to/your/project"

# Run the seed script
node database/seed-data.js
```

### What Gets Created

The script creates **4 records** in each collection:

#### 1. Users (4 records)
- **Admin**: `admin` / `admin123`
- **Manager**: `manager1` / `admin123` 
- **Member 1**: `member1` / `admin123`
- **Member 2**: `member2` / `admin123`

#### 2. Members (4 records)
- Rajesh Patel (RD/2024/1001)
- Priya Sharma (RD/2024/1002)
- Amit Kumar (RD/2024/1003)
- Neha Gupta (RD/2024/1004)

#### 3. RD Accounts (4 records)
- Monthly installments: ₹3,000 - ₹7,000
- Balances: ₹90,000 - ₹210,000
- All active accounts

#### 4. Loan Applications (4 records)
- 2 EMI loans (Home Renovation, Vehicle Purchase)
- 2 Postpaid loans (Business Expansion, Medical Emergency)
- Various statuses: Approved, Pending, Rejected

#### 5. EMI Loans (2 records)
- ₹2,00,000 home renovation loan
- ₹5,00,000 vehicle purchase loan
- Both active with outstanding balances

#### 6. Postpaid Loans (2 records)
- ₹1,00,000 business expansion loan
- ₹75,000 medical emergency loan
- Both active

#### 7. Transactions (4 records)
- RD deposits
- EMI payments
- Postpaid interest payments
- All verified and completed

#### 8. Payment Submissions (4 records)
- Various payment types
- Different statuses: Verified, Submitted, Rejected
- Includes bank details and proof documents

#### 9. Monthly Dues (4 records)
- November 2024 dues for all members
- Different payment statuses: Paid, Partially Paid, Pending
- Includes penalties for late payments

#### 10. Expenses (4 records)
- Office rent, staff salary, utilities, supplies
- Different categories and payment methods
- Various approval statuses

#### 11. Invoices (4 records)
- Monthly dues invoices for all members
- Different statuses: Paid, Sent, Draft
- Includes line items and calculations

#### 12. Society Settings (4 records)
- Penalty amount, interest rates
- Society name and configuration

### Testing Features

With this data, you can test:

✅ **Authentication & Authorization**
- Login as admin, manager, or member
- Role-based access control

✅ **Member Management**
- View member profiles
- Account details and balances
- Transaction history

✅ **Loan Management**
- Loan applications and approvals
- EMI and postpaid loan tracking
- Payment schedules

✅ **Transaction Management**
- Record new transactions
- Verify payment submissions
- View transaction history

✅ **Dues Management**
- Monthly dues calculation
- Payment collection
- Penalty management

✅ **Expense Management**
- Record expenses
- Categorize and approve
- Generate reports

✅ **Invoice Management**
- Generate invoices
- Track payment status
- Send reminders

✅ **Reports & Analytics**
- Financial reports
- Dashboard statistics
- Audit reports

✅ **Settings Management**
- Configure society settings
- Manage user accounts
- System preferences

### Data Relationships

The seed data creates realistic relationships:
- Members have RD accounts
- Loan applications link to members
- Transactions reference specific accounts/loans
- Payment submissions connect to transactions
- Monthly dues aggregate all obligations
- Invoices reflect actual dues and payments

### Cleanup

To clear all data and start fresh:
```bash
# The script automatically clears existing data before seeding
node database/seed-data.js
```

### Troubleshooting

1. **Connection Error**: Check MongoDB is running and connection string is correct
2. **Permission Error**: Ensure MongoDB user has read/write permissions
3. **Validation Error**: Check model schemas match the data structure

### Security Note

The seed data uses the same password hash for all users (`admin123`). In production, ensure each user has a unique, secure password.
