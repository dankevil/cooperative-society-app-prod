# Project Specification: Jay Jalarambapa Savings and Credit Cooperative Society Ltd.

## 1. Global Elements

### 1.1. Navigation Sidebar

*   **UI Element Inventory:**
    *   Logo/Header: "Jay Jalarambapa Savings and Credit Cooperative Society Ltd."
    *   Navigation Links: Dashboard, Current Dues, Accounts, Loans, Loan Approvals, Payment Verifications, Postpaid Loans, Transactions, Invoicing, Saved Invoices, Expenses, Settings, Manager Settings, Statement, Dues, General Ledger, Member Roster, Reports.
    *   Login/Logout Buttons.
*   **Functional Description:**
    *   The sidebar provides primary navigation through the application.
    *   Clicking a navigation link displays the corresponding content section.
    *   The active link is highlighted.
    *   The "Login" button is shown when the user is logged out, and the "Logout" button is shown when logged in.
*   **Dynamic Behavior and Logic:**
    *   When a user is logged out, all navigation links except "Dashboard" are disabled.
    *   Clicking "Logout" ends the user's session and disables the navigation links.
*   **Inferred API and Data Requirements:**
    *   `POST /api/logout`: Logs the user out.
        *   Request: {}
        *   Response: `{ "success": true }`

### 1.2. Modals

*   **UI Element Inventory:**
    *   Edit Account Modal
    *   Withdraw Modal
    *   Manager Auth Modal
    *   Prepay EMI Loan Modal
    *   Postpaid Payment Modal
    *   Bulk Deposit Modal
    *   NOC Modal
    *   Force Save Modal
    *   Approve Payment Modal
    *   Send Invoice Modal
*   **Functional Description:**
    *   Modals are used for focused tasks like editing, confirming actions, or displaying specific information without leaving the current page.
    *   Each modal has a close button.
*   **Dynamic Behavior and Logic:**
    *   Modals are hidden by default and appear when triggered by a user action (e.g., clicking an "Edit" button).

## 2. Dashboard

*   **UI Element Inventory:**
    *   Cards: Total Members, Active Loans, Total Deposits, Total Withdrawals.
*   **Functional Description:**
    *   Displays a high-level overview of the society's key metrics.
*   **Dynamic Behavior and Logic:**
    *   The values in the cards are dynamically loaded.
*   **Inferred API and Data Requirements:**
    *   `GET /api/dashboard/stats`: Fetches the statistics for the dashboard.
        *   Response: `{ "totalMembers": 100, "activeLoans": 50, "totalDeposits": 500000, "totalWithdrawals": 200000 }`

## 3. Accounts

*   **UI Element Inventory:**
    *   Form: "Add New Account"
        *   Inputs: Member Name, Account Type, Opening Balance.
        *   Button: "Add Account".
    *   Table: "Accounts List"
        *   Columns: Account ID, Member Name, Account Type, Balance, Actions (Edit, Withdraw).
*   **Functional Description:**
    *   Allows for the creation and management of member accounts.
*   **Dynamic Behavior and Logic:**
    *   Submitting the "Add New Account" form creates a new account and adds it to the table.
    *   The "Edit" button opens the "Edit Account Modal".
    *   The "Withdraw" button opens the "Withdraw Modal".
*   **Inferred API and Data Requirements:**
    *   `GET /api/accounts`: Fetches all accounts.
    *   `POST /api/accounts`: Creates a new account.
    *   `PUT /api/accounts/:id`: Updates an account.
    *   `POST /api/accounts/:id/withdraw`: Processes a withdrawal.

## 4. Loans

*   **UI Element Inventory:**
    *   Form: "Add New Loan"
        *   Inputs: Member, Loan Amount, Interest Rate, Term, Interest Type.
        *   Button: "Add Loan".
    *   Table: "Loans List"
        *   Columns: Loan ID, Member, Amount, Interest Rate, Term, Status, Actions.
*   **Functional Description:**
    *   Manages the creation and tracking of loans.
*   **Dynamic Behavior and Logic:**
    *   Creating a loan adds it to the "Loans List" and the "Pending Loans" table in Loan Approvals.
*   **Inferred API and Data Requirements:**
    *   `GET /api/loans`: Fetches all loans.
    *   `POST /api/loans`: Creates a new loan.

## 5. Transactions

*   **UI Element Inventory:**
    *   Form: "Consolidated Payment"
        *   Inputs: Member, Payment Details (checkboxes and amount inputs for various dues), Payment Mode.
        *   Button: "Submit Payment".
    *   Table: "Recent Transactions"
        *   Columns: Transaction ID, Date, Member, Amount, Type.
*   **Functional Description:**
    *   Allows for recording member payments for various dues in a single transaction.
*   **Dynamic Behavior and Logic:**
    *   Selecting a member dynamically loads their outstanding dues into the payment details section.
*   **Inferred API and Data Requirements:**
    *   `GET /api/members/:id/dues`: Fetches dues for a specific member.
    *   `POST /api/transactions`: Creates a new transaction.

## 6. Reports

*   **UI Element Inventory:**
    *   Filters: Report Type, Date Range.
    *   Button: "Generate Report".
    *   Display Area: Shows the generated report.
*   **Functional Description:**
    *   Generates various reports based on user-selected criteria.
*   **Dynamic Behavior and Logic:**
    *   The available filters change based on the selected report type.
*   **Inferred API and Data Requirements:**
    *   `GET /api/reports`: Fetches data for the selected report with the given filters.