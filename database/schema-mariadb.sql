-- Cooperative Society Management Database Schema
-- MariaDB/XAMPP Compatible Version

SET foreign_key_checks = 0;
DROP DATABASE IF EXISTS society;
CREATE DATABASE society CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE society;

-- Users table for authentication
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'manager', 'member') NOT NULL DEFAULT 'member',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- Society settings table
CREATE TABLE society_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    data_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    description TEXT,
    updated_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert default settings
INSERT INTO society_settings (setting_key, setting_value, data_type, description) VALUES
('penalty_amount', '500', 'number', 'Default penalty amount for late payments'),
('rd_interest_rate', '8.5', 'number', 'RD interest rate percentage'),
('emi_interest_rate', '12', 'number', 'EMI loan interest rate percentage'),
('postpaid_interest_rate', '2.5', 'number', 'Postpaid loan monthly interest rate percentage'),
('society_name', 'Jamnagar Jilla Sahakari Sangha', 'string', 'Society name'),
('society_address', 'Jamnagar, Gujarat', 'string', 'Society address'),
('financial_year_start', '04', 'number', 'Financial year start month (1-12)'),
('backup_frequency_days', '7', 'number', 'Automatic backup frequency in days');

-- Members/Customers table
CREATE TABLE members (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    account_number VARCHAR(20) UNIQUE NOT NULL,
    customer_id VARCHAR(20) UNIQUE NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    phone VARCHAR(15),
    email VARCHAR(100),
    address TEXT,
    date_of_birth DATE,
    aadhar_number VARCHAR(12),
    pan_number VARCHAR(10),
    nominee_name VARCHAR(100),
    nominee_relation VARCHAR(50),
    nominee_phone VARCHAR(15),
    photo_url VARCHAR(255),
    status ENUM('Active', 'Inactive', 'Closed') DEFAULT 'Active',
    created_by VARCHAR(36),
    opened_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_account_number (account_number),
    INDEX idx_customer_id (customer_id),
    INDEX idx_customer_name (customer_name),
    INDEX idx_phone (phone),
    INDEX idx_status (status)
);

-- RD Accounts table
CREATE TABLE rd_accounts (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    member_id VARCHAR(36) NOT NULL,
    monthly_installment DECIMAL(10,2) NOT NULL,
    balance DECIMAL(15,2) DEFAULT 0,
    total_deposited DECIMAL(15,2) DEFAULT 0,
    maturity_date DATE,
    maturity_amount DECIMAL(15,2),
    interest_rate DECIMAL(5,2) DEFAULT 8.5,
    status ENUM('Active', 'Mature', 'Closed', 'Suspended') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    INDEX idx_member_id (member_id),
    INDEX idx_status (status)
);

-- Loan applications table
CREATE TABLE loan_applications (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    application_number VARCHAR(20) UNIQUE NOT NULL,
    member_id VARCHAR(36) NOT NULL,
    loan_type ENUM('EMI', 'Postpaid') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    term_months INT,
    purpose TEXT,
    interest_rate DECIMAL(5,2),
    monthly_emi DECIMAL(10,2),
    total_amount DECIMAL(12,2),
    application_date DATE NOT NULL,
    status ENUM('Pending', 'Approved', 'Rejected', 'Disbursed') DEFAULT 'Pending',
    approved_by VARCHAR(36),
    approved_at TIMESTAMP NULL,
    rejection_reason TEXT,
    disbursed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_member_id (member_id),
    INDEX idx_status (status),
    INDEX idx_application_date (application_date)
);

-- EMI Loans table
CREATE TABLE emi_loans (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    loan_number VARCHAR(20) UNIQUE NOT NULL,
    application_id VARCHAR(36),
    member_id VARCHAR(36) NOT NULL,
    principal_amount DECIMAL(12,2) NOT NULL,
    interest_rate DECIMAL(5,2) NOT NULL,
    term_months INT NOT NULL,
    monthly_emi DECIMAL(10,2) NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    disbursed_amount DECIMAL(12,2) NOT NULL,
    outstanding_balance DECIMAL(12,2) NOT NULL,
    total_paid DECIMAL(12,2) DEFAULT 0,
    next_due_date DATE,
    disbursed_date DATE NOT NULL,
    status ENUM('Active', 'Completed', 'Defaulted', 'Foreclosed') DEFAULT 'Active',
    purpose TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES loan_applications(id) ON DELETE SET NULL,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    INDEX idx_member_id (member_id),
    INDEX idx_loan_number (loan_number),
    INDEX idx_status (status),
    INDEX idx_next_due_date (next_due_date)
);

-- Postpaid Loans table
CREATE TABLE postpaid_loans (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    loan_number VARCHAR(20) UNIQUE NOT NULL,
    application_id VARCHAR(36),
    member_id VARCHAR(36) NOT NULL,
    principal_amount DECIMAL(12,2) NOT NULL,
    interest_rate DECIMAL(5,2) NOT NULL DEFAULT 2.5,
    term_months INT NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    outstanding_balance DECIMAL(12,2) NOT NULL,
    interest_paid DECIMAL(12,2) DEFAULT 0,
    disbursed_date DATE NOT NULL,
    due_date DATE NOT NULL,
    status ENUM('Active', 'Completed', 'Defaulted', 'Foreclosed') DEFAULT 'Active',
    purpose TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES loan_applications(id) ON DELETE SET NULL,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    INDEX idx_member_id (member_id),
    INDEX idx_loan_number (loan_number),
    INDEX idx_status (status),
    INDEX idx_due_date (due_date)
);

-- Transactions table (all financial transactions)
CREATE TABLE transactions (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    transaction_number VARCHAR(20) UNIQUE NOT NULL,
    member_id VARCHAR(36),
    reference_type ENUM('RD_DEPOSIT', 'EMI_PAYMENT', 'POSTPAID_PAYMENT', 'LOAN_DISBURSEMENT', 'WITHDRAWAL', 'PENALTY', 'INTEREST', 'EXPENSE', 'OTHER'),
    reference_id VARCHAR(36),
    transaction_type ENUM('DEBIT', 'CREDIT') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description TEXT,
    payment_method ENUM('Cash', 'Bank Transfer', 'Cheque', 'Online', 'UPI') DEFAULT 'Cash',
    transaction_date DATE NOT NULL,
    verified_by VARCHAR(36),
    verified_at TIMESTAMP NULL,
    status ENUM('Pending', 'Completed', 'Failed', 'Cancelled') DEFAULT 'Completed',
    bank_details JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL,
    FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_member_id (member_id),
    INDEX idx_transaction_date (transaction_date),
    INDEX idx_reference_type (reference_type),
    INDEX idx_status (status)
);

-- Payment submissions table (customer payment requests)
CREATE TABLE payment_submissions (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    member_id VARCHAR(36) NOT NULL,
    payment_type ENUM('RD Installment', 'Loan EMI', 'Postpaid Interest', 'Penalty', 'Other') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_proof_urls JSON,
    bank_details JSON,
    submitted_date DATE NOT NULL,
    status ENUM('Submitted', 'Verified', 'Rejected') DEFAULT 'Submitted',
    verified_by VARCHAR(36),
    verified_at TIMESTAMP NULL,
    rejection_reason TEXT,
    transaction_id VARCHAR(36),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    INDEX idx_member_id (member_id),
    INDEX idx_status (status),
    INDEX idx_submitted_date (submitted_date)
);

-- Monthly dues tracking
CREATE TABLE monthly_dues (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    member_id VARCHAR(36) NOT NULL,
    due_month INT NOT NULL,
    due_year INT NOT NULL,
    rd_due_amount DECIMAL(10,2) DEFAULT 0,
    emi_due_amount DECIMAL(10,2) DEFAULT 0,
    postpaid_due_amount DECIMAL(10,2) DEFAULT 0,
    penalty_amount DECIMAL(10,2) DEFAULT 0,
    total_due DECIMAL(10,2) NOT NULL,
    amount_collected DECIMAL(10,2) DEFAULT 0,
    net_due DECIMAL(10,2) NOT NULL,
    status ENUM('Paid', 'Partially Paid', 'Pending', 'Overdue') DEFAULT 'Pending',
    due_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    UNIQUE KEY unique_member_month_year (member_id, due_month, due_year),
    INDEX idx_member_id (member_id),
    INDEX idx_due_month_year (due_month, due_year),
    INDEX idx_status (status)
);

-- Expenses table
CREATE TABLE expenses (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    expense_number VARCHAR(20) UNIQUE NOT NULL,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100),
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('Cash', 'Bank Transfer', 'Cheque') DEFAULT 'Cash',
    recorded_by VARCHAR(36),
    approved_by VARCHAR(36),
    receipt_url VARCHAR(255),
    remarks TEXT,
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Approved',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_date (date),
    INDEX idx_category (category),
    INDEX idx_status (status)
);

-- Invoices table
CREATE TABLE invoices (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    invoice_number VARCHAR(20) UNIQUE NOT NULL,
    member_id VARCHAR(36) NOT NULL,
    invoice_month INT NOT NULL,
    invoice_year INT NOT NULL,
    line_items JSON NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('Draft', 'Sent', 'Paid', 'Cancelled') DEFAULT 'Draft',
    generated_by VARCHAR(36),
    generated_date DATE NOT NULL,
    due_date DATE,
    paid_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_member_id (member_id),
    INDEX idx_invoice_month_year (invoice_month, invoice_year),
    INDEX idx_status (status)
);

-- File uploads table
CREATE TABLE file_uploads (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    original_name VARCHAR(255) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NOT NULL,
    mime_type VARCHAR(100),
    entity_type VARCHAR(50),
    entity_id VARCHAR(36),
    uploaded_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_uploaded_by (uploaded_by)
);

-- Audit log table
CREATE TABLE audit_logs (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id VARCHAR(36),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id VARCHAR(36),
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_created_at (created_at)
);

-- Sessions table for authentication
CREATE TABLE user_sessions (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id VARCHAR(36) NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    refresh_token_hash VARCHAR(255),
    expires_at TIMESTAMP NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_token_hash (token_hash),
    INDEX idx_expires_at (expires_at)
);

-- EMI Schedule table for tracking individual EMI payments
CREATE TABLE emi_schedules (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    loan_id VARCHAR(36) NOT NULL,
    installment_number INT NOT NULL,
    due_date DATE NOT NULL,
    principal_amount DECIMAL(10,2) NOT NULL,
    interest_amount DECIMAL(10,2) NOT NULL,
    total_emi DECIMAL(10,2) NOT NULL,
    outstanding_balance DECIMAL(12,2) NOT NULL,
    paid_amount DECIMAL(10,2) DEFAULT 0,
    paid_date DATE,
    status ENUM('Pending', 'Paid', 'Partial', 'Overdue') DEFAULT 'Pending',
    transaction_id VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (loan_id) REFERENCES emi_loans(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    UNIQUE KEY unique_loan_installment (loan_id, installment_number),
    INDEX idx_loan_id (loan_id),
    INDEX idx_due_date (due_date),
    INDEX idx_status (status)
);

-- Notifications table
CREATE TABLE notifications (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id VARCHAR(36),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
    entity_type VARCHAR(50),
    entity_id VARCHAR(36),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at)
);

-- Create indexes for better performance
CREATE INDEX idx_members_search ON members(customer_name, account_number, phone);
CREATE INDEX idx_transactions_date_type ON transactions(transaction_date, reference_type);
CREATE INDEX idx_dues_month_year_status ON monthly_dues(due_month, due_year, status);

-- Create views for commonly used data
CREATE VIEW member_summary AS
SELECT 
    m.id,
    m.account_number,
    m.customer_name,
    m.phone,
    m.status as member_status,
    r.balance as rd_balance,
    r.monthly_installment,
    COALESCE(emi_total.total_outstanding, 0) as emi_outstanding,
    COALESCE(post_total.total_outstanding, 0) as postpaid_outstanding,
    m.opened_date
FROM members m
LEFT JOIN rd_accounts r ON m.id = r.member_id
LEFT JOIN (
    SELECT member_id, SUM(outstanding_balance) as total_outstanding
    FROM emi_loans 
    WHERE status = 'Active'
    GROUP BY member_id
) emi_total ON m.id = emi_total.member_id
LEFT JOIN (
    SELECT member_id, SUM(outstanding_balance) as total_outstanding
    FROM postpaid_loans 
    WHERE status = 'Active'
    GROUP BY member_id
) post_total ON m.id = post_total.member_id;

CREATE VIEW dashboard_stats AS
SELECT 
    (SELECT COUNT(*) FROM members WHERE status = 'Active') as total_accounts,
    (SELECT COALESCE(SUM(balance), 0) FROM rd_accounts WHERE status = 'Active') as total_rd_balance,
    (SELECT COALESCE(SUM(outstanding_balance), 0) FROM emi_loans WHERE status = 'Active') as emi_loans_outstanding,
    (SELECT COALESCE(SUM(outstanding_balance), 0) FROM postpaid_loans WHERE status = 'Active') as postpaid_loans_outstanding,
    (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE reference_type = 'LOAN_DISBURSEMENT' AND YEAR(transaction_date) = YEAR(CURDATE())) as total_loans_disbursed,
    (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE reference_type = 'INTEREST' AND YEAR(transaction_date) = YEAR(CURDATE())) as interest_collected,
    (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE YEAR(date) = YEAR(CURDATE())) as total_expenses,
    (SELECT COUNT(*) FROM loan_applications WHERE status = 'Pending') as pending_loan_applications,
    (SELECT COUNT(*) FROM payment_submissions WHERE status = 'Submitted') as pending_payment_verifications;

SET foreign_key_checks = 1;
