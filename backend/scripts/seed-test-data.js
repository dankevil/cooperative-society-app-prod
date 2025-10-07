const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Member = require('../models/Member');
const RdAccount = require('../models/RdAccount');
const LoanApplication = require('../models/LoanApplication');
const EmiLoan = require('../models/EmiLoan');
const PostpaidLoan = require('../models/PostpaidLoan');
const Transaction = require('../models/Transaction');
const PaymentSubmission = require('../models/PaymentSubmission');
const MonthlyDues = require('../models/MonthlyDues');
const Expense = require('../models/Expense');
const Invoice = require('../models/Invoice');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 27017,
  database: process.env.DB_NAME || 'cooperative_society',
  username: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  options: {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  }
};

// Build MongoDB connection string
const buildConnectionString = () => {
  if (dbConfig.username && dbConfig.password) {
    return `mongodb://${dbConfig.username}:${dbConfig.password}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`;
  }
  return `mongodb://${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`;
};

const connectionString = buildConnectionString();

async function seedTestData() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(connectionString, dbConfig.options);
    console.log('Connected to MongoDB successfully');

    // Get existing users
    const adminUser = await User.findOne({ role: 'admin' });
    const managerUser = await User.findOne({ role: 'manager' });

    if (!adminUser || !managerUser) {
      console.log('❌ Admin or Manager user not found. Please run setup first.');
      process.exit(1);
    }

    console.log('Clearing existing test data...');
    // Clear existing data
    await Member.deleteMany({ account_number: { $regex: /^RD\/2024\// } });
    await RdAccount.deleteMany({});
    await LoanApplication.deleteMany({});
    await EmiLoan.deleteMany({});
    await PostpaidLoan.deleteMany({});
    await Transaction.deleteMany({});
    await PaymentSubmission.deleteMany({});
    await MonthlyDues.deleteMany({});
    await Expense.deleteMany({});
    await Invoice.deleteMany({});
    console.log('Existing test data cleared');

    console.log('Adding test data...');

    // 1. Add more members
    const newMembers = await Member.insertMany([
      {
        account_number: 'RD/2024/1001',
        customer_id: 'CUST003',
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
        created_by: adminUser._id
      },
      {
        account_number: 'RD/2024/1002',
        customer_id: 'CUST004',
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
        created_by: managerUser._id
      }
    ]);
    console.log(`✅ Created ${newMembers.length} new members`);

    // 2. Add RD accounts for new members
    const rdAccounts = await RdAccount.insertMany([
      {
        member_id: newMembers[0]._id,
        monthly_installment: 5000,
        balance: 150000,
        total_deposited: 150000,
        maturity_date: '2027-01-15',
        maturity_amount: 180000,
        interest_rate: 8.5,
        status: 'Active'
      },
      {
        member_id: newMembers[1]._id,
        monthly_installment: 3000,
        balance: 90000,
        total_deposited: 90000,
        maturity_date: '2027-02-10',
        maturity_amount: 108000,
        interest_rate: 8.5,
        status: 'Active'
      }
    ]);
    console.log(`✅ Created ${rdAccounts.length} RD accounts`);

    // 3. Add loan applications
    const loanApplications = await LoanApplication.insertMany([
      {
        application_number: 'LA/2024/001',
        member_id: newMembers[0]._id,
        loan_type: 'EMI',
        amount: 200000,
        term_months: 24,
        purpose: 'Home Renovation',
        interest_rate: 12,
        monthly_emi: 9400,
        total_amount: 225600,
        application_date: '2024-06-01',
        status: 'Approved',
        approved_by: managerUser._id,
        approved_at: new Date(),
        disbursed_at: new Date()
      },
      {
        application_number: 'LA/2024/002',
        member_id: newMembers[1]._id,
        loan_type: 'Postpaid',
        amount: 100000,
        term_months: 12,
        purpose: 'Business Expansion',
        interest_rate: 2.5,
        monthly_emi: 2500,
        total_amount: 130000,
        application_date: '2024-06-15',
        status: 'Pending'
      }
    ]);
    console.log(`✅ Created ${loanApplications.length} loan applications`);

    // 4. Add EMI loans
    const emiLoans = await EmiLoan.insertMany([
      {
        loan_number: 'EMI/2024/001',
        application_id: loanApplications[0]._id,
        member_id: newMembers[0]._id,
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
      }
    ]);
    console.log(`✅ Created ${emiLoans.length} EMI loans`);

    // 5. Add postpaid loans
    const postpaidLoans = await PostpaidLoan.insertMany([
      {
        loan_number: 'POST/2024/001',
        application_id: loanApplications[1]._id,
        member_id: newMembers[1]._id,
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
      }
    ]);
    console.log(`✅ Created ${postpaidLoans.length} postpaid loans`);

    // 6. Add transactions
    const transactions = await Transaction.insertMany([
      {
        transaction_number: 'TXN/2024/001',
        member_id: newMembers[0]._id,
        reference_type: 'RD_DEPOSIT',
        reference_id: rdAccounts[0]._id,
        transaction_type: 'CREDIT',
        amount: 5000,
        description: 'Monthly RD Installment',
        payment_method: 'Cash',
        transaction_date: '2024-11-01',
        verified_by: managerUser._id,
        verified_at: new Date(),
        status: 'Completed'
      },
      {
        transaction_number: 'TXN/2024/002',
        member_id: newMembers[1]._id,
        reference_type: 'RD_DEPOSIT',
        reference_id: rdAccounts[1]._id,
        transaction_type: 'CREDIT',
        amount: 3000,
        description: 'Monthly RD Installment',
        payment_method: 'Bank Transfer',
        transaction_date: '2024-11-01',
        verified_by: managerUser._id,
        verified_at: new Date(),
        status: 'Completed'
      },
      {
        transaction_number: 'TXN/2024/003',
        member_id: newMembers[0]._id,
        reference_type: 'EMI_PAYMENT',
        reference_id: emiLoans[0]._id,
        transaction_type: 'DEBIT',
        amount: 9400,
        description: 'EMI Payment',
        payment_method: 'UPI',
        transaction_date: '2024-11-01',
        verified_by: managerUser._id,
        verified_at: new Date(),
        status: 'Completed'
      },
      {
        transaction_number: 'TXN/2024/004',
        member_id: newMembers[1]._id,
        reference_type: 'POSTPAID_PAYMENT',
        reference_id: postpaidLoans[0]._id,
        transaction_type: 'DEBIT',
        amount: 2500,
        description: 'Postpaid Interest Payment',
        payment_method: 'Online',
        transaction_date: '2024-11-01',
        verified_by: managerUser._id,
        verified_at: new Date(),
        status: 'Completed'
      }
    ]);
    console.log(`✅ Created ${transactions.length} transactions`);

    // 7. Add payment submissions
    const paymentSubmissions = await PaymentSubmission.insertMany([
      {
        member_id: newMembers[0]._id,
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
        verified_by: managerUser._id,
        verified_at: new Date(),
        transaction_id: transactions[0]._id,
        notes: 'Payment verified successfully'
      },
      {
        member_id: newMembers[1]._id,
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
      }
    ]);
    console.log(`✅ Created ${paymentSubmissions.length} payment submissions`);

    // 8. Add monthly dues
    const monthlyDues = await MonthlyDues.insertMany([
      {
        member_id: newMembers[0]._id,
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
        member_id: newMembers[1]._id,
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
      }
    ]);
    console.log(`✅ Created ${monthlyDues.length} monthly dues`);

    // 9. Add expenses
    const expenses = await Expense.insertMany([
      {
        expense_number: 'EXP/2024/001',
        date: '2024-11-01',
        description: 'Office Rent Payment',
        category: 'Rent',
        amount: 25000,
        payment_method: 'Bank Transfer',
        recorded_by: managerUser._id,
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
        recorded_by: managerUser._id,
        status: 'Approved',
        remarks: 'Monthly staff salary'
      },
      {
        expense_number: 'EXP/2024/003',
        date: '2024-11-03',
        description: 'Electricity Bill',
        category: 'Utilities',
        amount: 8500,
        payment_method: 'Bank Transfer',
        recorded_by: managerUser._id,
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
        recorded_by: managerUser._id,
        status: 'Pending',
        remarks: 'Stationery and supplies'
      }
    ]);
    console.log(`✅ Created ${expenses.length} expenses`);

    // 10. Add invoices
    const invoices = await Invoice.insertMany([
      {
        invoice_number: 'INV/2024/001',
        member_id: newMembers[0]._id,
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
        generated_by: managerUser._id,
        generated_date: '2024-11-01',
        due_date: '2024-11-05',
        paid_date: '2024-11-01',
        notes: 'Monthly dues invoice'
      },
      {
        invoice_number: 'INV/2024/002',
        member_id: newMembers[1]._id,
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
        generated_by: managerUser._id,
        generated_date: '2024-11-01',
        due_date: '2024-11-05',
        notes: 'Monthly dues invoice'
      }
    ]);
    console.log(`✅ Created ${invoices.length} invoices`);

    console.log('\n🎉 Test data seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- New Members: ${newMembers.length}`);
    console.log(`- RD Accounts: ${rdAccounts.length}`);
    console.log(`- Loan Applications: ${loanApplications.length}`);
    console.log(`- EMI Loans: ${emiLoans.length}`);
    console.log(`- Postpaid Loans: ${postpaidLoans.length}`);
    console.log(`- Transactions: ${transactions.length}`);
    console.log(`- Payment Submissions: ${paymentSubmissions.length}`);
    console.log(`- Monthly Dues: ${monthlyDues.length}`);
    console.log(`- Expenses: ${expenses.length}`);
    console.log(`- Invoices: ${invoices.length}`);

    console.log('\n🔑 Test Credentials:');
    console.log('Admin: admin / admin123');
    console.log('Manager: manager / manager123');

    console.log('\n👥 Test Members:');
    console.log('Rajesh Patel (RD/2024/1001) - Has EMI loan');
    console.log('Priya Sharma (RD/2024/1002) - Has Postpaid loan');

  } catch (error) {
    console.error('❌ Test data seeding failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run seeding if this script is executed directly
if (require.main === module) {
  seedTestData();
}

module.exports = seedTestData;
