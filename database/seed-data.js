// MongoDB Seed Data Script
// Run with: node database/seed-data.js

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

// Import models
import User from '../backend/models/User.js';
import Member from '../backend/models/Member.js';
import RdAccount from '../backend/models/RdAccount.js';
import LoanApplication from '../backend/models/LoanApplication.js';
import EmiLoan from '../backend/models/EmiLoan.js';
import PostpaidLoan from '../backend/models/PostpaidLoan.js';
import Transaction from '../backend/models/Transaction.js';
import PaymentSubmission from '../backend/models/PaymentSubmission.js';
import MonthlyDues from '../backend/models/MonthlyDues.js';
import Expense from '../backend/models/Expense.js';
import Invoice from '../backend/models/Invoice.js';
import SocietySettings from '../backend/models/SocietySettings.js';

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cooperative_society');
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Clear existing data
const clearData = async () => {
  console.log('Clearing existing data...');
  await User.deleteMany({});
  await Member.deleteMany({});
  await RdAccount.deleteMany({});
  await LoanApplication.deleteMany({});
  await EmiLoan.deleteMany({});
  await PostpaidLoan.deleteMany({});
  await Transaction.deleteMany({});
  await PaymentSubmission.deleteMany({});
  await MonthlyDues.deleteMany({});
  await Expense.deleteMany({});
  await Invoice.deleteMany({});
  await SocietySettings.deleteMany({});
  console.log('Existing data cleared');
};

// Seed data
const seedData = async () => {
  try {
    console.log('Starting data seeding...');

    // 1. Users (Admin, Manager, Members)
    const users = await User.insertMany([
      {
        username: 'admin',
        email: 'admin@society.com',
        password_hash: '$2b$10$rOlGSZhRZ6.xVK8Z1nGlnOgHc4Wn1xEpbPXzN.K1J.7CXKx8vGZ3W', // admin123
        role: 'admin',
        full_name: 'System Administrator',
        is_active: true
      },
      {
        username: 'manager1',
        email: 'manager@society.com',
        password_hash: '$2b$10$rOlGSZhRZ6.xVK8Z1nGlnOgHc4Wn1xEpbPXzN.K1J.7CXKx8vGZ3W', // admin123
        role: 'manager',
        full_name: 'Rajesh Kumar',
        is_active: true
      },
      {
        username: 'member1',
        email: 'rajesh.patel@society.com',
        password_hash: '$2b$10$rOlGSZhRZ6.xVK8Z1nGlnOgHc4Wn1xEpbPXzN.K1J.7CXKx8vGZ3W', // admin123
        role: 'member',
        full_name: 'Rajesh Patel',
        is_active: true
      },
      {
        username: 'member2',
        email: 'priya.sharma@society.com',
        password_hash: '$2b$10$rOlGSZhRZ6.xVK8Z1nGlnOgHc4Wn1xEpbPXzN.K1J.7CXKx8vGZ3W', // admin123
        role: 'member',
        full_name: 'Priya Sharma',
        is_active: true
      }
    ]);
    console.log('Users created:', users.length);

    // 2. Members
    const members = await Member.insertMany([
      {
        account_number: 'RD/2024/1001',
        customer_id: 'CUST001',
        customer_name: 'Rajesh Patel',
        phone: '+91 98765 43210',
        email: 'rajesh.patel@society.com',
        address: '123, Main Street, Jamnagar, Gujarat',
        date_of_birth: '1985-05-15',
        aadhar_number: '123456789012',
        pan_number: 'ABCDE1234F',
        nominee_name: 'Sita Patel',
        nominee_relation: 'Wife',
        nominee_phone: '+91 98765 43211',
        status: 'Active',
        opened_date: '2024-01-15',
        created_by: users[0]._id
      },
      {
        account_number: 'RD/2024/1002',
        customer_id: 'CUST002',
        customer_name: 'Priya Sharma',
        phone: '+91 98765 43212',
        email: 'priya.sharma@society.com',
        address: '456, Park Avenue, Jamnagar, Gujarat',
        date_of_birth: '1990-08-22',
        aadhar_number: '123456789013',
        pan_number: 'ABCDE1235G',
        nominee_name: 'Ravi Sharma',
        nominee_relation: 'Husband',
        nominee_phone: '+91 98765 43213',
        status: 'Active',
        opened_date: '2024-02-10',
        created_by: users[0]._id
      },
      {
        account_number: 'RD/2024/1003',
        customer_id: 'CUST003',
        customer_name: 'Amit Kumar',
        phone: '+91 98765 43214',
        email: 'amit.kumar@society.com',
        address: '789, Gandhi Road, Jamnagar, Gujarat',
        date_of_birth: '1988-12-03',
        aadhar_number: '123456789014',
        pan_number: 'ABCDE1236H',
        nominee_name: 'Sunita Kumar',
        nominee_relation: 'Sister',
        nominee_phone: '+91 98765 43215',
        status: 'Active',
        opened_date: '2024-03-05',
        created_by: users[1]._id
      },
      {
        account_number: 'RD/2024/1004',
        customer_id: 'CUST004',
        customer_name: 'Neha Gupta',
        phone: '+91 98765 43216',
        email: 'neha.gupta@society.com',
        address: '321, Station Road, Jamnagar, Gujarat',
        date_of_birth: '1992-03-18',
        aadhar_number: '123456789015',
        pan_number: 'ABCDE1237I',
        nominee_name: 'Vikram Gupta',
        nominee_relation: 'Brother',
        nominee_phone: '+91 98765 43217',
        status: 'Active',
        opened_date: '2024-04-20',
        created_by: users[1]._id
      }
    ]);
    console.log('Members created:', members.length);

    // 3. RD Accounts
    const rdAccounts = await RdAccount.insertMany([
      {
        member_id: members[0]._id,
        monthly_installment: 5000,
        balance: 150000,
        total_deposited: 150000,
        maturity_date: '2027-01-15',
        maturity_amount: 180000,
        interest_rate: 8.5,
        status: 'Active'
      },
      {
        member_id: members[1]._id,
        monthly_installment: 3000,
        balance: 90000,
        total_deposited: 90000,
        maturity_date: '2027-02-10',
        maturity_amount: 108000,
        interest_rate: 8.5,
        status: 'Active'
      },
      {
        member_id: members[2]._id,
        monthly_installment: 7000,
        balance: 210000,
        total_deposited: 210000,
        maturity_date: '2027-03-05',
        maturity_amount: 252000,
        interest_rate: 8.5,
        status: 'Active'
      },
      {
        member_id: members[3]._id,
        monthly_installment: 4000,
        balance: 120000,
        total_deposited: 120000,
        maturity_date: '2027-04-20',
        maturity_amount: 144000,
        interest_rate: 8.5,
        status: 'Active'
      }
    ]);
    console.log('RD Accounts created:', rdAccounts.length);

    // 4. Loan Applications
    const loanApplications = await LoanApplication.insertMany([
      {
        application_number: 'LA/2024/001',
        member_id: members[0]._id,
        loan_type: 'EMI',
        amount: 200000,
        term_months: 24,
        purpose: 'Home Renovation',
        interest_rate: 12,
        monthly_emi: 9400,
        total_amount: 225600,
        application_date: '2024-06-01',
        status: 'Approved',
        approved_by: users[1]._id,
        approved_at: new Date(),
        disbursed_at: new Date()
      },
      {
        application_number: 'LA/2024/002',
        member_id: members[1]._id,
        loan_type: 'Postpaid',
        amount: 100000,
        term_months: 12,
        purpose: 'Business Expansion',
        interest_rate: 2.5,
        monthly_emi: 2500,
        total_amount: 130000,
        application_date: '2024-06-15',
        status: 'Pending'
      },
      {
        application_number: 'LA/2024/003',
        member_id: members[2]._id,
        loan_type: 'EMI',
        amount: 500000,
        term_months: 36,
        purpose: 'Vehicle Purchase',
        interest_rate: 12,
        monthly_emi: 16600,
        total_amount: 597600,
        application_date: '2024-07-01',
        status: 'Approved',
        approved_by: users[1]._id,
        approved_at: new Date(),
        disbursed_at: new Date()
      },
      {
        application_number: 'LA/2024/004',
        member_id: members[3]._id,
        loan_type: 'Postpaid',
        amount: 75000,
        term_months: 6,
        purpose: 'Medical Emergency',
        interest_rate: 2.5,
        monthly_emi: 1875,
        total_amount: 86250,
        application_date: '2024-07-10',
        status: 'Rejected',
        rejection_reason: 'Insufficient credit history'
      }
    ]);
    console.log('Loan Applications created:', loanApplications.length);

    // 5. EMI Loans
    const emiLoans = await EmiLoan.insertMany([
      {
        loan_number: 'EMI/2024/001',
        application_id: loanApplications[0]._id,
        member_id: members[0]._id,
        principal_amount: 200000,
        interest_rate: 12,
        term_months: 24,
        monthly_emi: 9400,
        total_amount: 225600,
        disbursed_amount: 200000,
        outstanding_balance: 180000,
        total_paid: 20000,
        next_due_date: '2024-12-01',
        disbursed_date: '2024-06-01',
        status: 'Active',
        purpose: 'Home Renovation'
      },
      {
        loan_number: 'EMI/2024/002',
        application_id: loanApplications[2]._id,
        member_id: members[2]._id,
        principal_amount: 500000,
        interest_rate: 12,
        term_months: 36,
        monthly_emi: 16600,
        total_amount: 597600,
        disbursed_amount: 500000,
        outstanding_balance: 480000,
        total_paid: 20000,
        next_due_date: '2024-12-01',
        disbursed_date: '2024-07-01',
        status: 'Active',
        purpose: 'Vehicle Purchase'
      }
    ]);
    console.log('EMI Loans created:', emiLoans.length);

    // 6. Postpaid Loans
    const postpaidLoans = await PostpaidLoan.insertMany([
      {
        loan_number: 'POST/2024/001',
        application_id: loanApplications[1]._id,
        member_id: members[1]._id,
        principal_amount: 100000,
        interest_rate: 2.5,
        term_months: 12,
        total_amount: 130000,
        outstanding_balance: 100000,
        interest_paid: 0,
        disbursed_date: '2024-06-15',
        due_date: '2025-06-15',
        status: 'Active',
        purpose: 'Business Expansion'
      },
      {
        loan_number: 'POST/2024/002',
        application_id: loanApplications[3]._id,
        member_id: members[3]._id,
        principal_amount: 75000,
        interest_rate: 2.5,
        term_months: 6,
        total_amount: 86250,
        outstanding_balance: 75000,
        interest_paid: 0,
        disbursed_date: '2024-07-10',
        due_date: '2025-01-10',
        status: 'Active',
        purpose: 'Medical Emergency'
      }
    ]);
    console.log('Postpaid Loans created:', postpaidLoans.length);

    // 7. Transactions
    const transactions = await Transaction.insertMany([
      {
        transaction_number: 'TXN/2024/001',
        member_id: members[0]._id,
        reference_type: 'RD_DEPOSIT',
        reference_id: rdAccounts[0]._id,
        transaction_type: 'CREDIT',
        amount: 5000,
        description: 'Monthly RD Installment',
        payment_method: 'Cash',
        transaction_date: '2024-11-01',
        verified_by: users[1]._id,
        verified_at: new Date(),
        status: 'Completed'
      },
      {
        transaction_number: 'TXN/2024/002',
        member_id: members[1]._id,
        reference_type: 'RD_DEPOSIT',
        reference_id: rdAccounts[1]._id,
        transaction_type: 'CREDIT',
        amount: 3000,
        description: 'Monthly RD Installment',
        payment_method: 'Bank Transfer',
        transaction_date: '2024-11-01',
        verified_by: users[1]._id,
        verified_at: new Date(),
        status: 'Completed'
      },
      {
        transaction_number: 'TXN/2024/003',
        member_id: members[0]._id,
        reference_type: 'EMI_PAYMENT',
        reference_id: emiLoans[0]._id,
        transaction_type: 'DEBIT',
        amount: 9400,
        description: 'EMI Payment',
        payment_method: 'UPI',
        transaction_date: '2024-11-01',
        verified_by: users[1]._id,
        verified_at: new Date(),
        status: 'Completed'
      },
      {
        transaction_number: 'TXN/2024/004',
        member_id: members[1]._id,
        reference_type: 'POSTPAID_PAYMENT',
        reference_id: postpaidLoans[0]._id,
        transaction_type: 'DEBIT',
        amount: 2500,
        description: 'Postpaid Interest Payment',
        payment_method: 'Online',
        transaction_date: '2024-11-01',
        verified_by: users[1]._id,
        verified_at: new Date(),
        status: 'Completed'
      }
    ]);
    console.log('Transactions created:', transactions.length);

    // 8. Payment Submissions
    const paymentSubmissions = await PaymentSubmission.insertMany([
      {
        member_id: members[0]._id,
        payment_type: 'RD Installment',
        amount: 5000,
        payment_proof_urls: ['proof1.jpg'],
        bank_details: {
          bank_name: 'State Bank of India',
          account_number: '1234567890',
          transaction_id: 'TXN123456'
        },
        submitted_date: '2024-11-01',
        status: 'Verified',
        verified_by: users[1]._id,
        verified_at: new Date(),
        transaction_id: transactions[0]._id,
        notes: 'Payment verified successfully'
      },
      {
        member_id: members[1]._id,
        payment_type: 'Loan EMI',
        amount: 3000,
        payment_proof_urls: ['proof2.jpg'],
        bank_details: {
          bank_name: 'HDFC Bank',
          account_number: '0987654321',
          transaction_id: 'TXN123457'
        },
        submitted_date: '2024-11-02',
        status: 'Submitted',
        notes: 'Pending verification'
      },
      {
        member_id: members[2]._id,
        payment_type: 'RD Installment',
        amount: 7000,
        payment_proof_urls: ['proof3.jpg'],
        bank_details: {
          bank_name: 'ICICI Bank',
          account_number: '1122334455',
          transaction_id: 'TXN123458'
        },
        submitted_date: '2024-11-03',
        status: 'Rejected',
        rejection_reason: 'Insufficient funds',
        notes: 'Payment rejected due to insufficient funds'
      },
      {
        member_id: members[3]._id,
        payment_type: 'Penalty',
        amount: 500,
        payment_proof_urls: ['proof4.jpg'],
        bank_details: {
          bank_name: 'Axis Bank',
          account_number: '5566778899',
          transaction_id: 'TXN123459'
        },
        submitted_date: '2024-11-04',
        status: 'Submitted',
        notes: 'Late payment penalty'
      }
    ]);
    console.log('Payment Submissions created:', paymentSubmissions.length);

    // 9. Monthly Dues
    const monthlyDues = await MonthlyDues.insertMany([
      {
        member_id: members[0]._id,
        due_month: 11,
        due_year: 2024,
        rd_due_amount: 5000,
        emi_due_amount: 9400,
        postpaid_due_amount: 0,
        penalty_amount: 0,
        total_due: 14400,
        amount_collected: 14400,
        net_due: 0,
        status: 'Paid',
        due_date: '2024-11-05'
      },
      {
        member_id: members[1]._id,
        due_month: 11,
        due_year: 2024,
        rd_due_amount: 3000,
        emi_due_amount: 0,
        postpaid_due_amount: 2500,
        penalty_amount: 0,
        total_due: 5500,
        amount_collected: 3000,
        net_due: 2500,
        status: 'Partially Paid',
        due_date: '2024-11-05'
      },
      {
        member_id: members[2]._id,
        due_month: 11,
        due_year: 2024,
        rd_due_amount: 7000,
        emi_due_amount: 16600,
        postpaid_due_amount: 0,
        penalty_amount: 500,
        total_due: 24100,
        amount_collected: 0,
        net_due: 24100,
        status: 'Pending',
        due_date: '2024-11-05'
      },
      {
        member_id: members[3]._id,
        due_month: 11,
        due_year: 2024,
        rd_due_amount: 4000,
        emi_due_amount: 0,
        postpaid_due_amount: 1875,
        penalty_amount: 0,
        total_due: 5875,
        amount_collected: 0,
        net_due: 5875,
        status: 'Pending',
        due_date: '2024-11-05'
      }
    ]);
    console.log('Monthly Dues created:', monthlyDues.length);

    // 10. Expenses
    const expenses = await Expense.insertMany([
      {
        expense_number: 'EXP/2024/001',
        date: '2024-11-01',
        description: 'Office Rent Payment',
        category: 'Rent',
        amount: 25000,
        payment_method: 'Bank Transfer',
        recorded_by: users[1]._id,
        status: 'Approved',
        remarks: 'Monthly office rent'
      },
      {
        expense_number: 'EXP/2024/002',
        date: '2024-11-02',
        description: 'Staff Salary',
        category: 'Salary',
        amount: 150000,
        payment_method: 'Bank Transfer',
        recorded_by: users[1]._id,
        status: 'Approved',
        remarks: 'Monthly staff salary'
      },
      {
        expense_number: 'EXP/2024/003',
        date: '2024-11-03',
        description: 'Electricity Bill',
        category: 'Utilities',
        amount: 8500,
        payment_method: 'Online',
        recorded_by: users[1]._id,
        status: 'Approved',
        remarks: 'Monthly electricity bill'
      },
      {
        expense_number: 'EXP/2024/004',
        date: '2024-11-04',
        description: 'Office Supplies',
        category: 'Office Supplies',
        amount: 3500,
        payment_method: 'Cash',
        recorded_by: users[1]._id,
        status: 'Pending',
        remarks: 'Stationery and supplies'
      }
    ]);
    console.log('Expenses created:', expenses.length);

    // 11. Invoices
    const invoices = await Invoice.insertMany([
      {
        invoice_number: 'INV/2024/001',
        member_id: members[0]._id,
        invoice_month: 11,
        invoice_year: 2024,
        line_items: [
          { description: 'RD Installment', amount: 5000 },
          { description: 'EMI Payment', amount: 9400 }
        ],
        subtotal: 14400,
        tax_amount: 0,
        total_amount: 14400,
        status: 'Paid',
        generated_by: users[1]._id,
        generated_date: '2024-11-01',
        due_date: '2024-11-05',
        paid_date: '2024-11-01',
        notes: 'Monthly dues invoice'
      },
      {
        invoice_number: 'INV/2024/002',
        member_id: members[1]._id,
        invoice_month: 11,
        invoice_year: 2024,
        line_items: [
          { description: 'RD Installment', amount: 3000 },
          { description: 'Postpaid Interest', amount: 2500 }
        ],
        subtotal: 5500,
        tax_amount: 0,
        total_amount: 5500,
        status: 'Sent',
        generated_by: users[1]._id,
        generated_date: '2024-11-01',
        due_date: '2024-11-05',
        notes: 'Monthly dues invoice'
      },
      {
        invoice_number: 'INV/2024/003',
        member_id: members[2]._id,
        invoice_month: 11,
        invoice_year: 2024,
        line_items: [
          { description: 'RD Installment', amount: 7000 },
          { description: 'EMI Payment', amount: 16600 },
          { description: 'Late Payment Penalty', amount: 500 }
        ],
        subtotal: 24100,
        tax_amount: 0,
        total_amount: 24100,
        status: 'Draft',
        generated_by: users[1]._id,
        generated_date: '2024-11-01',
        due_date: '2024-11-05',
        notes: 'Monthly dues invoice with penalty'
      },
      {
        invoice_number: 'INV/2024/004',
        member_id: members[3]._id,
        invoice_month: 11,
        invoice_year: 2024,
        line_items: [
          { description: 'RD Installment', amount: 4000 },
          { description: 'Postpaid Interest', amount: 1875 }
        ],
        subtotal: 5875,
        tax_amount: 0,
        total_amount: 5875,
        status: 'Sent',
        generated_by: users[1]._id,
        generated_date: '2024-11-01',
        due_date: '2024-11-05',
        notes: 'Monthly dues invoice'
      }
    ]);
    console.log('Invoices created:', invoices.length);

    // 12. Society Settings
    const societySettings = await SocietySettings.insertMany([
      {
        setting_key: 'penalty_amount',
        setting_value: '500',
        data_type: 'number',
        description: 'Default penalty amount for late payments',
        updated_by: users[0]._id
      },
      {
        setting_key: 'rd_interest_rate',
        setting_value: '8.5',
        data_type: 'number',
        description: 'RD interest rate percentage',
        updated_by: users[0]._id
      },
      {
        setting_key: 'emi_interest_rate',
        setting_value: '12',
        data_type: 'number',
        description: 'EMI loan interest rate percentage',
        updated_by: users[0]._id
      },
      {
        setting_key: 'society_name',
        setting_value: 'Jamnagar Jilla Sahakari Sangha',
        data_type: 'string',
        description: 'Society name',
        updated_by: users[0]._id
      }
    ]);
    console.log('Society Settings created:', societySettings.length);

    console.log('✅ Data seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Users: ${users.length}`);
    console.log(`- Members: ${members.length}`);
    console.log(`- RD Accounts: ${rdAccounts.length}`);
    console.log(`- Loan Applications: ${loanApplications.length}`);
    console.log(`- EMI Loans: ${emiLoans.length}`);
    console.log(`- Postpaid Loans: ${postpaidLoans.length}`);
    console.log(`- Transactions: ${transactions.length}`);
    console.log(`- Payment Submissions: ${paymentSubmissions.length}`);
    console.log(`- Monthly Dues: ${monthlyDues.length}`);
    console.log(`- Expenses: ${expenses.length}`);
    console.log(`- Invoices: ${invoices.length}`);
    console.log(`- Society Settings: ${societySettings.length}`);

    console.log('\n🔑 Test Credentials:');
    console.log('Admin: admin / admin123');
    console.log('Manager: manager1 / admin123');
    console.log('Member: member1 / admin123');

  } catch (error) {
    console.error('Error seeding data:', error);
  }
};

// Main execution
const main = async () => {
  await connectDB();
  await clearData();
  await seedData();
  await mongoose.connection.close();
  console.log('Database connection closed');
  process.exit(0);
};

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
